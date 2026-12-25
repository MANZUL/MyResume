import { useCallback } from 'react';
import { purgeBackupFiles } from '../backup/expo-backup-files';
import { purgeExportArtifacts } from '../export/expo-export-platform';
import { useDatabase } from '../storage/database-context';
import { useResumeStore } from '../storage/resume-store';

/**
 * Deletes everything the user entered, plus temporary export and backup files. Uses the library's
 * edit lock, and rejects (deleting nothing) if the database refuses.
 */
export function useEraseAll(): () => Promise<void> {
  const { backup } = useDatabase();
  const { runExclusive } = useResumeStore();
  return useCallback(async () => {
    await runExclusive(() => backup.eraseAll(), { reload: true });
    purgeExportArtifacts();
    purgeBackupFiles();
  }, [backup, runExclusive]);
}
