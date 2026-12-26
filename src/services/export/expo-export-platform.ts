import { Directory, File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { ExportPlatform } from './export-service';
import { createFileExportPlatform, type ExportFileSystem, type FileRef, type SaveAdapter } from './file-export-platform';
import { getRasterizerBridge } from './rasterizer/rasterizer-bridge';
import { getAppLanguage } from '../i18n/app-language';

// Device adapters for the export platform: expo-file-system, expo-print,
// expo-sharing and the hidden pdf.js WebView (image export, see RasterizerHost).
// Only ExportService (via use-export-service.ts) uses this.

const exportsDir = () => new Directory(Paths.cache, 'exports');

const expoFs: ExportFileSystem = {
  prepareFile(artifactId, name) {
    const dir = new Directory(exportsDir(), artifactId);
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    return new File(dir, name);
  },
  writeBase64(file, base64) {
    const target = file as File;
    target.create({ overwrite: true });
    target.write(base64, { encoding: 'base64' });
  },
  readBase64(uri) {
    return new File(uri).base64();
  },
  async moveInto(sourceUri, target) {
    await new File(sourceUri).move(target as File);
  },
  deleteUri(uri) {
    const file = new File(uri);
    if (file.exists) file.delete();
  },
  deleteArtifactDir(artifactId) {
    const dir = new Directory(exportsDir(), artifactId);
    if (dir.exists) dir.delete();
  },
  exists(file: FileRef) {
    return (file as File).exists;
  },
  purge() {
    const dir = exportsDir();
    if (dir.exists) dir.delete();
  },
};

// Android's "save as" window (Downloads by default, any folder or cloud drive). It needs no storage
// permission. The iOS share sheet has "Save to Files", so iOS has no adapter.
const androidSave: SaveAdapter = {
  async save(file, { name, mimeType }) {
    const answer = await IntentLauncher.startActivityAsync('android.intent.action.CREATE_DOCUMENT', {
      category: 'android.intent.category.OPENABLE',
      type: mimeType,
      extra: { 'android.intent.extra.TITLE': name },
    });
    if (answer.resultCode !== IntentLauncher.ResultCode.Success || !answer.data) return 'dismissed';
    const target = new File(answer.data);
    try {
      target.write(await (file as File).bytes());
    } catch (error) {
      try {
        target.delete(); // no empty or partial file is left in the user's folder
      } catch {
        // Best effort: the error below is what the user needs to see.
      }
      throw error;
    }
    return 'completed';
  },
};

let platform: (ExportPlatform & { purgeAll(): void }) | null = null;

/** One platform instance per app process. */
export function getExpoExportPlatform(): ExportPlatform {
  platform ??= createFileExportPlatform({
    fs: expoFs,
    save: Platform.OS === 'android' ? androidSave : undefined,
    rasterizer: getRasterizerBridge(),
    uiLanguage: getAppLanguage,
    print: {
      printToFile: ({ html, width, height, marginPt }) =>
        Print.printToFileAsync({ html, width, height, margins: { top: marginPt, bottom: marginPt, left: marginPt, right: marginPt } }),
    },
    share: {
      isAvailable: () => Sharing.isAvailableAsync(),
      // expo-sharing cannot tell whether the user completed or dismissed the sheet.
      share: async (uri, { mimeType, dialogTitle, uti }) => {
        await Sharing.shareAsync(uri, { mimeType, dialogTitle, UTI: uti });
        return 'unknown';
      },
    },
  });
  return platform;
}

/** Deletes every export artifact from previous sessions. Call once at app start. */
export function purgeExportArtifacts(): void {
  try {
    expoFs.purge();
  } catch {
    // Best effort: the OS may also clear the cache directory.
  }
}
