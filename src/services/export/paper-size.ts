import { defaultPaperSize } from '../../domain/export/paper-default';
import type { PaperSize } from '../../domain/render/render-html';
import { deviceLocaleTags } from '../i18n/device-language';

// Screens take the type from here: they never import the renderer module directly.
export type { PaperSize };

// The selected paper size for exports, held in memory for the running app. use-paper-size.ts
// saves the choice and brings it back after a restart. One value serves PDF, Word and image
// export, so a single export never mixes sizes.

let chosen: PaperSize | null = null;

/** True once the user's choice (made now, or saved earlier) is known. */
export function hasPaperChoice(): boolean {
  return chosen !== null;
}

/** The user's choice, else the default for the device's region. */
export function getPaperSize(): PaperSize {
  return chosen ?? defaultPaperSize(deviceLocaleTags());
}

export function setPaperSize(size: PaperSize): void {
  chosen = size;
}
