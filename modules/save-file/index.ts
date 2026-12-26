import { requireOptionalNativeModule } from 'expo';

interface SaveFileModule {
  /** Opens Android's "save as" window for a file in the app's cache. False when the user cancels. */
  saveAs(sourceUri: string, name: string, mimeType: string): Promise<boolean>;
}

/** Android only: null on iOS, whose share sheet has "Save to Files", and in Expo Go. */
export const saveFile = requireOptionalNativeModule<SaveFileModule>('SaveFile');
