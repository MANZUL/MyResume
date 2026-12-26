import { useCallback, useEffect, useState } from 'react';
import { useDatabase } from '../storage/database-context';
import { getPaperSize, hasPaperChoice, setPaperSize, type PaperSize } from './paper-size';

/**
 * The paper size for the preview and every export: the user's last choice (saved on the device),
 * else the default for the device's region.
 */
export function usePaperSize(): readonly [PaperSize, (size: PaperSize) => void] {
  const { settings } = useDatabase();
  const [paper, setPaper] = useState<PaperSize>(getPaperSize);

  useEffect(() => {
    if (hasPaperChoice()) return undefined;
    let active = true;
    settings.getPaperSize().then(
      (saved) => {
        // A choice made while this was loading wins.
        if (!saved || hasPaperChoice()) return;
        setPaperSize(saved);
        if (active) setPaper(saved);
      },
      () => undefined, // the region default stays
    );
    return () => {
      active = false;
    };
  }, [settings]);

  const choose = useCallback(
    (size: PaperSize) => {
      setPaperSize(size);
      setPaper(size);
      // If this fails the choice still holds until the app closes.
      settings.setPaperSize(size).catch(() => undefined);
    },
    [settings],
  );
  return [paper, choose];
}
