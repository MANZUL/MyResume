import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { findRoleExample, ROLE_EXAMPLE_LANGUAGE } from '../../domain/resume/role-examples';
import type { ResumeData } from '../../domain/resume/types';
import { roleExampleHtml } from '../../domain/templates/sample-preview';
import { useT } from '../../services/i18n/localization';
import { useResumeStore } from '../../services/storage/resume-store';
import { Button, colors, Muted } from '../../ui/components';
import { PageView } from '../../ui/PageView';

/** A finished resume for one kind of job. Using it makes a copy that the user rewrites. */
export default function RoleExampleScreen() {
  const { exampleId } = useLocalSearchParams<{ exampleId: string }>();
  const example = findRoleExample(String(exampleId ?? ''));
  const { create } = useResumeStore();
  const insets = useSafeAreaInsets();
  const t = useT();
  const html = useMemo(() => (example ? roleExampleHtml(example) : ''), [example]);

  if (!example) {
    return (
      <View style={{ flex: 1, padding: 24, gap: 16, justifyContent: 'center' }}>
        <Button title={t('editor.back')} onPress={() => router.replace('/')} />
      </View>
    );
  }

  const start = () => {
    const copy = JSON.parse(JSON.stringify(example.data)) as ResumeData;
    const resume = create(copy, example.title, example.templateId, ROLE_EXAMPLE_LANGUAGE);
    router.dismissAll();
    router.push({ pathname: '/resume/[id]', params: { id: resume.id } });
  };

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: t('examples.title') }} />
      <PageView html={html} accessibilityLabel={t('preview.a11y')} />
      <View
        style={{
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingHorizontal: 16,
          paddingTop: 14,
          paddingBottom: Math.max(insets.bottom, 14),
          gap: 8,
        }}
      >
        <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '600', color: colors.text }}>{example.title}</Text>
        <Muted>{t('examples.note')}</Muted>
        <Button title={t('examples.use')} onPress={start} style={{ marginTop: 4 }} />
      </View>
    </View>
  );
}
