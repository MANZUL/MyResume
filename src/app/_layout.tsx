import { Stack } from 'expo-router';
import { View } from 'react-native';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '../ui/components';
import { RestartNotice } from '../ui/RestartNotice';
import { RootErrorBoundary } from '../ui/RootErrorBoundary';
import { BusyOverlay, StorageBanner } from '../ui/StorageStatus';
import { purgeBackupFiles } from '../services/backup/expo-backup-files';
import { purgeExportArtifacts } from '../services/export/expo-export-platform';
import { RasterizerHost } from '../services/export/rasterizer/RasterizerHost';
import { LocalizationProvider, useT } from '../services/i18n/localization';
import { DatabaseProvider } from '../services/storage/database-context';
import { ResumeStoreProvider } from '../services/storage/resume-store';

export default function RootLayout() {
  // Export files are transient: clear any left from the previous session.
  useEffect(() => {
    purgeExportArtifacts();
    purgeBackupFiles(); // temporary backup files from earlier runs
  }, []);

  return (
    // Outermost: the recovery screen does not depend on any provider below it.
    <RootErrorBoundary>
      <SafeAreaProvider>
        <DatabaseProvider>
          <LocalizationProvider>
            <ResumeStoreProvider>
              <StatusBar style="light" />
              <View style={{ flex: 1 }}>
                <View style={{ flex: 1 }}>
                  <AppStack />
                </View>
                {/* Failed saves and deletes stay visible on every screen until storage confirms. */}
                <StorageBanner />
                {/* Layout direction changes (first launch in Arabic) need the app to be reopened. */}
                <RestartNotice />
                {/* While a backup or restore runs, nothing underneath can be touched. */}
                <BusyOverlay />
              </View>
              {/* Hidden, offline pdf.js page for image export; renders nothing until an image export runs. */}
              <RasterizerHost />
            </ResumeStoreProvider>
          </LocalizationProvider>
        </DatabaseProvider>
      </SafeAreaProvider>
    </RootErrorBoundary>
  );
}

/** Screen titles come from the app language. */
function AppStack() {
  const t = useT();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerShadowVisible: false,
        headerTintColor: colors.primaryText,
        headerTitleStyle: { fontWeight: '600' },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="index" options={{ title: t('nav.home') }} />
      <Stack.Screen name="templates/index" options={{ title: t('nav.templates') }} />
      <Stack.Screen name="templates/[templateId]" options={{ title: t('nav.template') }} />
      <Stack.Screen name="examples/[exampleId]" options={{ title: t('examples.title') }} />
      <Stack.Screen name="import" options={{ title: t('nav.import'), presentation: 'modal' }} />
      <Stack.Screen name="settings" options={{ title: t('nav.settings') }} />
      <Stack.Screen name="backup" options={{ title: t('nav.backup') }} />
      <Stack.Screen name="privacy" options={{ title: t('nav.privacy') }} />
      <Stack.Screen name="resume/[id]/index" options={{ title: t('nav.edit') }} />
      <Stack.Screen name="resume/[id]/preview" options={{ title: t('nav.preview') }} />
      <Stack.Screen name="resume/[id]/tools" options={{ title: t('nav.tools') }} />
    </Stack>
  );
}
