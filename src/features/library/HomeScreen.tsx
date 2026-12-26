import { router, Stack } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Card, Muted, SectionTitle, colors, styles } from '../../ui/components';
import { Icon, type IconName } from '../../ui/Icon';
import { LoadFailedCard } from '../../ui/StorageStatus';
import { TemplateThumbnail } from '../templates/TemplateCard';
import { THUMBNAIL_ASPECT, thumbnailFor } from '../templates/thumbnails';
import { templateHref } from '../templates/use-create-from-template';
import { SAMPLE_RESUME, SAMPLE_RESUME_LANGUAGE } from '../../domain/resume/sample-data';
import { LANGUAGE_NAMES, type Language } from '../../domain/i18n/languages';
import { useResumeStore } from '../../services/storage/resume-store';
import { TEMPLATES } from '../../domain/templates/templates';
import { templateText } from '../../i18n/templates';
import { useLocalization } from '../../services/i18n/localization';
import type { ResumeData } from '../../domain/resume/types';

export default function Home() {
  const { ready, resumes, create, remove, duplicate, status } = useResumeStore();
  const { t, appLanguage, formatDate } = useLocalization();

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
              accessibilityLabel={t('home.languageA11y', { language: LANGUAGE_NAMES[appLanguage] })}
              hitSlop={10}
              onPress={() => router.push('/settings')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Icon name="globe" size={20} />
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{LANGUAGE_NAMES[appLanguage]}</Text>
            </Pressable>
          ),
        }}
      />
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}
        data={resumes}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 8 }}>
            <Hero withPicture={resumes.length === 0} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <ActionTile icon="clipboard" label={t('home.importText')} onPress={() => router.push('/import')} />
              <ActionTile
                icon="eye"
                label={t('home.trySample')}
                // The sample is written in English, so its resume language is English.
                onPress={() => open(JSON.parse(JSON.stringify(SAMPLE_RESUME)) as ResumeData, t('resume.sample'), SAMPLE_RESUME_LANGUAGE)}
              />
              <ActionTile icon="archive" label={t('nav.backup')} onPress={() => router.push('/backup')} />
              <ActionTile icon="shield" label={t('nav.privacy')} onPress={() => router.push('/privacy')} />
            </View>

            <SectionTitle style={{ marginTop: 12 }}>{t('home.yourResumes')}</SectionTitle>
            {/* A failed load must not look like an empty library. */}
            {status.loadFailed ? <LoadFailedCard /> : null}
          </View>
        }
        ListFooterComponent={
          <View style={{ gap: 12, marginTop: 8 }}>
            <View style={[styles.sectionHeader, { marginTop: 4 }]}>
              <SectionTitle>{t('home.exploreTemplates')}</SectionTitle>
              <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.push('/templates')}>
                <Text style={{ color: colors.accent, fontWeight: '600' }}>{t('home.seeAll')}</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }} style={{ marginHorizontal: -16 }}>
              <View style={{ width: 4 }} />
              {TEMPLATES.map((template) => {
                const text = templateText(t, template.id);
                return (
                  <Pressable
                    key={template.id}
                    accessibilityRole="button"
                    accessibilityLabel={t('home.templateA11y', { name: text.name, category: text.category })}
                    onPress={() => router.push(templateHref(template.id))}
                    style={({ pressed }) => [{ width: 112, gap: 6 }, pressed && { opacity: 0.8 }]}
                  >
                    <TemplateThumbnail template={template} />
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }} numberOfLines={1}>
                      {text.shortName}
                    </Text>
                    <Text style={{ fontSize: 11, color: colors.muted }}>{text.category}</Text>
                  </Pressable>
                );
              })}
              <View style={{ width: 4 }} />
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          status.loadFailed ? null : (
            <Card>
              <Muted>{t('home.empty')}</Muted>
            </Card>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityHint={t('home.openHint')}
            onPress={() => router.push({ pathname: '/resume/[id]', params: { id: item.id } })}
            onLongPress={() => showActions(item.id, item.title)}
            style={({ pressed }) => [pressed && { opacity: 0.8 }]}
          >
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, paddingEnd: 16 }}>
              <ResumeThumb templateId={item.templateId} accent={item.accent} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '600', color: colors.text }} numberOfLines={1}>
                  {item.title}
                </Text>
                <Muted>
                  {t('home.templateAndDate', { template: templateText(t, item.templateId).name, date: formatDate(item.updatedAt) })}
                </Muted>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.moreActions', { title: item.title })}
                hitSlop={10}
                onPress={() => showActions(item.id, item.title)}
              >
                <Icon name="more" color={colors.muted} />
              </Pressable>
            </Card>
          </Pressable>
        )}
      />
    </>
  );
}

const HERO_TEMPLATES = ['tech-builder', 'corporate-boardroom', 'creative-studio'];

/** The dark panel in the app icon's colors. The picture shows on first use, before there is a resume. */
function Hero({ withPicture }: { withPicture: boolean }) {
  const { t } = useLocalization();
  return (
    <View style={{ backgroundColor: colors.primary, borderRadius: 24, padding: 20, paddingBottom: withPicture ? 0 : 20, gap: 14, overflow: 'hidden' }}>
      <Text accessibilityRole="header" style={{ fontSize: 30, lineHeight: 36, fontWeight: '800', color: colors.primaryText }}>{t('home.headline')}</Text>
      <Text style={{ fontSize: 15, lineHeight: 22, color: colors.primaryMuted }}>{t('home.subtitle')}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('home.create')}
        accessibilityHint={t('home.createHint')}
        onPress={() => router.push('/templates')}
        style={({ pressed }) => [styles.button, { flexDirection: 'row', gap: 8, backgroundColor: '#FFFFFF' }, pressed && { opacity: 0.8 }]}
      >
        <Icon name="plus" size={20} weight={2.6} color={colors.accent} />
        <Text style={[styles.buttonText, { color: colors.text }]}>{t('home.create')}</Text>
      </Pressable>
      {withPicture ? (
        <View style={{ height: 136, marginTop: 10, flexDirection: 'row', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {HERO_TEMPLATES.map((id, index) => (
            <Image
              key={id}
              source={thumbnailFor(id)}
              accessibilityIgnoresInvertColors
              style={{
                width: 128,
                height: 128 / THUMBNAIL_ASPECT,
                borderRadius: 6,
                marginHorizontal: -14,
                marginTop: index === 1 ? 0 : 22,
                zIndex: index === 1 ? 1 : 0,
                transform: [{ rotate: `${(index - 1) * 7}deg` }],
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** One of four equal tiles. Long labels wrap to a second line, then shrink. */
function ActionTile({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        { flex: 1, minHeight: 84, alignItems: 'center', gap: 8, paddingHorizontal: 4, paddingVertical: 12, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
        pressed && { opacity: 0.7 },
      ]}
    >
      <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentSoft }}>
        <Icon name={icon} size={24} color={colors.accent} />
      </View>
      {/* Full width: some phone fonts draw wider than Android measures, which cut off the last word. */}
      <Text style={{ alignSelf: 'stretch', fontSize: 12, lineHeight: 16, fontWeight: '600', color: colors.text, textAlign: 'center' }} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>
        {label}
      </Text>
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
