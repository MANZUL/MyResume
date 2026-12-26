import { router, Stack } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, SectionTitle, colors, styles } from '../../ui/components';
import { Icon } from '../../ui/Icon';
import { forwardIconStyle } from '../../ui/direction';
import { Masthead, paperShadow } from '../../ui/Masthead';
import { Progress } from '../../ui/Progress';
import { LoadFailedCard } from '../../ui/StorageStatus';
import { TemplateThumbnail } from '../templates/TemplateCard';
import { THUMBNAIL_ASPECT, thumbnailFor } from '../templates/thumbnails';
import { templateHref } from '../templates/use-create-from-template';
import { ROLE_EXAMPLES } from '../../domain/resume/role-examples';
import { SAMPLE_RESUME, SAMPLE_RESUME_LANGUAGE } from '../../domain/resume/sample-data';
import { completeness } from '../../domain/check/completeness';
import type { Language } from '../../domain/i18n/languages';
import { useResumeStore } from '../../services/storage/resume-store';
import { TEMPLATES } from '../../domain/templates/templates';
import { templateText } from '../../i18n/templates';
import { useLocalization } from '../../services/i18n/localization';
import type { ResumeData, StoredResume } from '../../domain/resume/types';

const WELCOME_TEMPLATE = 'corporate-boardroom';
const headline = { fontSize: 34, lineHeight: 41, fontWeight: '700', color: colors.primaryText } as const;

export default function Home() {
  const { ready, resumes, create, remove, duplicate, status } = useResumeStore();
  const { t, formatDate } = useLocalization();
  const insets = useSafeAreaInsets();

  const open = (data: ResumeData, title?: string, language?: Language) => {
    const resume = create(data, title, undefined, language);
    router.push({ pathname: '/resume/[id]', params: { id: resume.id } });
  };

  const confirmDelete = (id: string, title: string) => {
    Alert.alert(t('home.deleteTitle'), t('home.deleteBody', { title }), [
      { text: t('home.cancel'), style: 'cancel' },
      { text: t('home.delete'), style: 'destructive', onPress: () => remove(id) },
    ]);
  };

  const showActions = (id: string, title: string) => {
    Alert.alert(title, undefined, [
      {
        text: t('home.duplicate'),
        onPress: () => {
          duplicate(id);
        },
      },
      { text: t('home.delete'), style: 'destructive', onPress: () => confirmDelete(id, title) },
      { text: t('home.cancel'), style: 'cancel' },
    ]);
  };

  const latest = resumes[0];

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('nav.settings')}
              onPress={() => router.push('/settings')}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name="settings" size={24} color={colors.primaryText} />
            </Pressable>
          ),
        }}
      />
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}
        data={resumes.slice(1)}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <Masthead style={{ gap: 20, marginBottom: resumes.length > 1 ? 8 : -8 }}>
            {/* A failed load must not look like an empty library. */}
            {status.loadFailed ? <LoadFailedCard /> : null}
            {latest ? (
              <>
                <Text accessibilityRole="header" style={headline}>{t('home.yourResumes')}</Text>
                <Latest
                  resume={latest}
                  details={[templateText(t, latest.templateId).name, formatDate(latest.updatedAt)]}
                  onActions={() => showActions(latest.id, latest.title)}
                />
              </>
            ) : status.loadFailed ? null : (
              // The sample is written in English, so its resume language is English.
              <Welcome onTrySample={() => open(JSON.parse(JSON.stringify(SAMPLE_RESUME)) as ResumeData, t('resume.sample'), SAMPLE_RESUME_LANGUAGE)} />
            )}
          </Masthead>
        }
        ListFooterComponent={
          <View style={{ gap: 4 }}>
            <View style={styles.sectionHeader}>
              <SectionTitle>{t('home.exploreTemplates')}</SectionTitle>
              <LinkText label={t('home.seeAll')} onPress={() => router.push('/templates')} />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingTop: 6, paddingBottom: 18 }} style={{ marginHorizontal: -16 }}>
              <View />
              {TEMPLATES.map((template) => {
                const text = templateText(t, template.id);
                return (
                  <Pressable
                    key={template.id}
                    accessibilityRole="button"
                    accessibilityLabel={t('home.templateA11y', { name: text.name, category: text.category })}
                    onPress={() => router.push(templateHref(template.id))}
                    style={({ pressed }) => [{ width: 136, gap: 10 }, pressed && { opacity: 0.8 }]}
                  >
                    <TemplateThumbnail template={template} />
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }} numberOfLines={1}>
                      {text.shortName}
                    </Text>
                  </Pressable>
                );
              })}
              <View />
            </ScrollView>
            <View style={styles.sectionHeader}>
              <SectionTitle>{t('examples.title')}</SectionTitle>
            </View>
            <Card style={{ padding: 0 }}>
              {ROLE_EXAMPLES.map((example, index) => (
                <Pressable
                  key={example.id}
                  accessibilityRole="button"
                  accessibilityLabel={example.title}
                  onPress={() => router.push({ pathname: '/examples/[exampleId]', params: { exampleId: example.id } })}
                  style={({ pressed }) => [
                    { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: index ? 1 : 0, borderTopColor: colors.border },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 17, fontWeight: '600', color: colors.text }}>{example.title}</Text>
                    <Text style={styles.caption} numberOfLines={1}>{example.data.summary.skills.slice(0, 3).join(' · ')}</Text>
                  </View>
                  <View style={forwardIconStyle()}>
                    <Icon name="chevronEnd" size={18} color={colors.muted} />
                  </View>
                </Pressable>
              ))}
            </Card>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityHint={t('home.openHint')}
            onPress={() => router.push({ pathname: '/resume/[id]', params: { id: item.id } })}
            onLongPress={() => showActions(item.id, item.title)}
            style={({ pressed }) => [pressed && { opacity: 0.8 }]}
          >
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, paddingEnd: 6 }}>
              <ResumeThumb templateId={item.templateId} accent={item.accent} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '600', color: colors.text }} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.caption}>
                  {t('home.templateAndDate', { template: templateText(t, item.templateId).name, date: formatDate(item.updatedAt) })}
                </Text>
                <Unfinished data={item.data} />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.moreActions', { title: item.title })}
                onPress={() => showActions(item.id, item.title)}
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name="more" color={colors.muted} />
              </Pressable>
            </Card>
          </Pressable>
        )}
      />
      {/* The main action stays under the thumb, whatever the list holds. */}
      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12), gap: 4, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border }}>
        <Button
          title={t('home.create')}
          fit
          accessibilityHint={t('home.createHint')}
          leading={<Icon name="plus" size={20} weight={2.4} color={colors.primaryText} />}
          onPress={() => router.push('/templates')}
        />
        <Button title={t('home.importText')} variant="ghost" fit onPress={() => router.push('/import')} />
      </View>
    </>
  );
}

/** What is left to do on a resume; nothing once its main parts are filled in. */
function Unfinished({ data }: { data: ResumeData }) {
  const { t } = useLocalization();
  const { done, total, next } = completeness(data);
  if (!next) return null;
  return (
    <View style={{ gap: 6, marginTop: 8 }}>
      <Progress done={done} total={total} />
      <Text style={styles.caption}>{t('editor.progress', { done, total })}</Text>
    </View>
  );
}

/** The resume last worked on, as a sheet of paper on the desk. */
function Latest({ resume, details, onActions }: { resume: StoredResume; details: string[]; onActions: () => void }) {
  const { t } = useLocalization();
  const { done, total, next } = completeness(resume.data);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={t('home.openHint')}
        onPress={() => router.push({ pathname: '/resume/[id]', params: { id: resume.id } })}
        onLongPress={onActions}
        style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16 }, pressed && { opacity: 0.8 }]}
      >
        <Page templateId={resume.templateId} width={104} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: 20, lineHeight: 26, fontWeight: '700', color: colors.primaryText }} numberOfLines={2}>{resume.title}</Text>
          {details.map((line) => <Text key={line} style={[styles.caption, { color: colors.onNavy }]}>{line}</Text>)}
          {next ? (
            <View style={{ gap: 8, marginTop: 12 }}>
              <Progress onNavy done={done} total={total} />
              <Text style={[styles.caption, { color: colors.onNavy }]}>{t('editor.progress', { done, total })}</Text>
            </View>
          ) : null}
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('home.moreActions', { title: resume.title })}
        onPress={onActions}
        style={{ width: 44, height: 44, marginEnd: -8, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="more" color={colors.primaryText} />
      </Pressable>
    </View>
  );
}

/** A template's page, lying on the navy desk. */
function Page({ templateId, width }: { templateId: string; width: number }) {
  return (
    <View style={{ width, height: width / THUMBNAIL_ASPECT, borderRadius: 3, backgroundColor: colors.card, ...paperShadow }}>
      <Image source={thumbnailFor(templateId)} accessibilityIgnoresInvertColors style={{ width, height: width / THUMBNAIL_ASPECT, borderRadius: 3 }} />
    </View>
  );
}

/** First use: what the app does, and a real page from it. The buttons are in the bar below. */
function Welcome({ onTrySample }: { onTrySample: () => void }) {
  const { t } = useLocalization();
  return (
    <View style={{ gap: 12, marginBottom: -24 }}>
      <Text accessibilityRole="header" style={headline}>{t('home.headline')}</Text>
      <Text style={[styles.muted, { color: colors.onNavy }]}>{t('home.subtitle')}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onTrySample}
        style={({ pressed }) => [styles.chip, styles.chipOnNavy, { alignSelf: 'flex-start', marginTop: 4 }, pressed && { opacity: 0.7 }]}
      >
        <Text style={[styles.chipText, { color: colors.primaryText }]}>{t('home.trySample')}</Text>
      </Pressable>
      {/* The page runs off the end of the desk. */}
      <View style={{ height: 252, marginTop: 4, marginHorizontal: -16, overflow: 'hidden', alignItems: 'center', paddingTop: 16 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Page templateId={WELCOME_TEMPLATE} width={290} />
      </View>
    </View>
  );
}

/** A quiet action next to the main button. */
function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center' }, pressed && { opacity: 0.6 }]}>
      <Text style={{ color: colors.primary, fontSize: 16, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

/** The resume's template in small, over its accent color. */
function ResumeThumb({ templateId, accent }: { templateId: string; accent: string }) {
  const source = thumbnailFor(templateId);
  return (
    <View style={{ width: 48, borderRadius: 6, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', backgroundColor: colors.card }}>
      {source ? <Image source={source} style={{ width: 46, height: 46 / THUMBNAIL_ASPECT }} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      <View style={{ height: 5, backgroundColor: accent }} />
    </View>
  );
}
