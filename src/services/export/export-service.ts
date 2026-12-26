import { summarizeExportError, type ExportType } from '../../domain/export/export-record';
import type { ExportRecordRepository } from '../../domain/ports/repositories';
import type { PaperSize } from '../../domain/render/render-html';
import type { StoredResume } from '../../domain/resume/types';
import { newId } from '../../domain/shared/id';

// The only export/share boundary (plan §11).
//
//   prepare(resume, options)  generate → register an opaque handle
//   share(handle)             validate handle (known, unexpired, foreground) → share → handle consumed
//   discard(handle)           delete the artifact; the handle becomes invalid
//
// exportPdf / exportDocx / exportImage run prepare + share in one call (what screens use).
// Image export (PNG, one per page) is rasterized from the same PDF as exportPdf.
//
// Rules:
// - Every export is free: there is no entitlement or purchase check anywhere.
// - Handles are opaque, frozen objects issued by this service instance. They carry
//   no file path, work once, expire after a short lifetime, and cannot be forged
//   (validity is tracked by object identity, not by the id string).
// - Any failed export deletes its artifact immediately. A shared artifact
//   stays in the private exports folder only until the purge on the next launch.
// - Export records are appended as metadata and never read here.

export interface ExportArtifact {
  readonly id: string;
}

export type ShareResult = 'completed' | 'dismissed' | 'unknown';

/** Platform side effects (rendering to files, file system, share sheet). Only this service calls it. */
export interface ExportPlatform {
  generatePdf(resume: StoredResume, paper?: PaperSize): Promise<ExportArtifact>;
  /** Word document; `paper` is the same size the PDF and image exports use. */
  generateDocx(resume: StoredResume, paper?: PaperSize): Promise<ExportArtifact>;
  /** One PNG per page, rasterized from the export PDF. */
  generatePng(resume: StoredResume, paper?: PaperSize): Promise<ExportArtifact>;
  share(artifact: ExportArtifact): Promise<ShareResult | void>;
  /** Saves the files where the user chooses. Absent where the share sheet already offers that (iOS). */
  save?(artifact: ExportArtifact): Promise<ShareResult>;
  discard(artifact: ExportArtifact): Promise<void>;
}

export type ExportFormat = ExportType;

/** What happens to a finished export: the share sheet, or a file saved where the user chooses. */
export type Delivery = 'share' | 'save';

export interface ExportOptions {
  format: ExportFormat;
  paper?: PaperSize;
}

/** Opaque, single-use reference to a prepared export. Contains no path. */
export interface ExportHandle {
  readonly id: string;
  readonly format: ExportFormat;
}

export class ExportHandleInvalidError extends Error {
  constructor(reason: string) {
    super(`This export is no longer available (${reason}). Please export again.`);
    this.name = 'ExportHandleInvalidError';
  }
}

export class ExportInProgressError extends Error {
  constructor() {
    super('An export is already in progress.');
    this.name = 'ExportInProgressError';
  }
}

export class ExportInterruptedError extends Error {
  constructor() {
    super('The export was interrupted because the app left the foreground.');
    this.name = 'ExportInterruptedError';
  }
}

export class ExportCancelledError extends Error {
  constructor() {
    super('Sharing was cancelled.');
    this.name = 'ExportCancelledError';
  }
}

interface HandleEntry {
  artifact: ExportArtifact;
  resume: StoredResume;
  format: ExportFormat;
  createdAt: number;
}

export interface ExportServiceOptions {
  records?: ExportRecordRepository;
  /** True while the app is in the foreground; sharing is refused otherwise. */
  isForeground?: () => boolean;
  now?: () => number;
  /** How long a prepared export may wait before sharing. */
  handleLifetimeMs?: number;
}

/**
 * The access reason recorded for every export. The column predates the free
 * product (it held the entitlement reason); older rows keep their historical values.
 */
export const FREE_ACCESS_REASON = 'free';
const DEFAULT_HANDLE_LIFETIME_MS = 5 * 60 * 1000;

export class ExportService {
  private readonly handles = new WeakMap<ExportHandle, HandleEntry>();
  private readonly live = new Set<ExportHandle>();
  private busy = false;
  private readonly records?: ExportRecordRepository;
  private readonly isForeground: () => boolean;
  private readonly now: () => number;
  private readonly lifetime: number;

  constructor(
    private readonly platform: ExportPlatform,
    options: ExportServiceOptions | ExportRecordRepository = {},
  ) {
    // Also accepts a records repository directly (the step 3 constructor form).
    const opts: ExportServiceOptions = 'add' in options ? { records: options } : options;
    this.records = opts.records;
    this.isForeground = opts.isForeground ?? (() => true);
    this.now = opts.now ?? Date.now;
    this.lifetime = opts.handleLifetimeMs ?? DEFAULT_HANDLE_LIFETIME_MS;
  }

  /** True when exports can be saved directly to the device (Android). */
  get canSave(): boolean {
    return this.platform.save !== undefined;
  }

  // --- one-call exports used by screens ---

  exportPdf(resume: StoredResume, paper: PaperSize = 'letter', delivery: Delivery = 'share'): Promise<void> {
    return this.exportOnce(resume, { format: 'pdf', paper }, delivery);
  }

  exportDocx(resume: StoredResume, paper: PaperSize = 'letter', delivery: Delivery = 'share'): Promise<void> {
    return this.exportOnce(resume, { format: 'docx', paper }, delivery);
  }

  /** PNG image(s) of the resume, one per page, identical to the PDF pages. */
  exportImage(resume: StoredResume, paper: PaperSize = 'letter', delivery: Delivery = 'share'): Promise<void> {
    return this.exportOnce(resume, { format: 'png', paper }, delivery);
  }

  private async exportOnce(resume: StoredResume, options: ExportOptions, delivery: Delivery): Promise<void> {
    if (this.busy) throw new ExportInProgressError();
    this.busy = true;
    try {
      const handle = await this.prepareUnlocked(resume, options);
      await this.deliverUnlocked(handle, delivery);
    } finally {
      this.busy = false;
    }
  }

  // --- explicit lifecycle ---

  async prepare(resume: StoredResume, options: ExportOptions): Promise<ExportHandle> {
    if (this.busy) throw new ExportInProgressError();
    this.busy = true;
    try {
      return await this.prepareUnlocked(resume, options);
    } finally {
      this.busy = false;
    }
  }

  async share(handle: ExportHandle): Promise<void> {
    if (this.busy) throw new ExportInProgressError();
    this.busy = true;
    try {
      await this.deliverUnlocked(handle, 'share');
    } finally {
      this.busy = false;
    }
  }

  async discard(handle: ExportHandle): Promise<void> {
    const entry = this.handles.get(handle);
    if (!entry) return;
    await this.retire(handle, entry);
  }

  /** Deletes every artifact this service still holds (e.g. when the screen goes away). */
  async discardAll(): Promise<void> {
    for (const handle of [...this.live]) await this.discard(handle);
  }

  // --- internals ---

  private async prepareUnlocked(resume: StoredResume, options: ExportOptions): Promise<ExportHandle> {
    const format = options.format;
    let artifact: ExportArtifact;
    try {
      artifact =
        format === 'pdf'
          ? await this.platform.generatePdf(resume, options.paper ?? 'letter')
          : format === 'png'
            ? await this.platform.generatePng(resume, options.paper ?? 'letter')
            : await this.platform.generateDocx(resume, options.paper ?? 'letter');
    } catch (error) {
      await this.record(resume, format, 'failed', error);
      throw error;
    }
    const handle: ExportHandle = Object.freeze({ id: newId(), format });
    this.handles.set(handle, { artifact, resume, format, createdAt: this.now() });
    this.live.add(handle);
    return handle;
  }

  private async deliverUnlocked(handle: ExportHandle, delivery: Delivery): Promise<void> {
    const entry = this.handles.get(handle);
    if (!entry) throw new ExportHandleInvalidError('unknown or already used');
    const { resume, format } = entry;

    if (this.now() - entry.createdAt > this.lifetime) {
      await this.retire(handle, entry);
      await this.record(resume, format, 'failed', new ExportHandleInvalidError('expired'));
      throw new ExportHandleInvalidError('expired');
    }
    if (!this.isForeground()) {
      await this.retire(handle, entry);
      await this.record(resume, format, 'failed', new ExportInterruptedError());
      throw new ExportInterruptedError();
    }

    // The handle is single use from here on, whatever the share outcome.
    this.handles.delete(handle);
    this.live.delete(handle);
    let result: ShareResult | void;
    try {
      if (delivery === 'save') {
        if (!this.platform.save) throw new Error('Saving is not available on this device.');
        result = await this.platform.save(entry.artifact);
      } else result = await this.platform.share(entry.artifact);
    } catch (error) {
      await this.platform.discard(entry.artifact).catch(() => undefined);
      await this.record(resume, format, 'failed', error);
      throw error;
    }
    if (result === 'dismissed') {
      await this.platform.discard(entry.artifact).catch(() => undefined);
      await this.record(resume, format, 'failed', new ExportCancelledError());
      throw new ExportCancelledError();
    }
    // Saved: the user has their own copy. Shared: the receiving app may still read the file; the launch purge removes it.
    if (delivery === 'save') await this.platform.discard(entry.artifact).catch(() => undefined);
    await this.record(resume, format, 'succeeded');
  }

  private async retire(handle: ExportHandle, entry: HandleEntry): Promise<void> {
    this.handles.delete(handle);
    this.live.delete(handle);
    await this.platform.discard(entry.artifact).catch(() => undefined);
  }

  private async record(
    resume: StoredResume,
    exportType: ExportType,
    outcome: 'succeeded' | 'failed',
    error?: unknown,
  ): Promise<void> {
    if (!this.records) return;
    try {
      await this.records.add({
        resumeId: resume.id,
        templateId: resume.templateId,
        exportType,
        outcome,
        accessReason: FREE_ACCESS_REASON,
        errorMessage: error === undefined ? null : summarizeExportError(error),
      });
    } catch {
      // Export history is diagnostics only.
    }
  }
}
