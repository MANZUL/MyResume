import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LANGUAGE_NAMES, LANGUAGES, type Language } from '../../domain/i18n/languages';
import { useLocalization } from '../../services/i18n/localization';
import { Card, Muted, SectionTitle, colors } from '../../ui/components';
import { forwardIconStyle } from '../../ui/direction';
import { Icon } from '../../ui/Icon';

const row = { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 12 } as const;
const line = { borderTopWidth: 1, borderTopColor: colors.border };

/** The app's settings: its language (each resume's language is set in its editor), and the user's data. */
export default function LanguageSettingsScreen() {
  const { t, appLanguage, setAppLanguage, restartPending } = useLocalization();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}>
      <SectionTitle>{t('settings.appLanguage')}</SectionTitle>
      <Card style={{ padding: 0 }}>
        {LANGUAGES.map((language: Language, index) => {
          const selected = language === appLanguage;
          return (
            <Pressable
              key={language}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => void setAppLanguage(language)}
              style={({ pressed }) => [row, index > 0 && line, pressed && { opacity: 0.7 }]}
            >
              <Text style={{ fontSize: 17, color: colors.text }}>{LANGUAGE_NAMES[language]}</Text>
              {selected ? <Icon name="check" size={20} weight={2.4} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </Card>
      <Muted>{t('settings.appLanguageHint')}</Muted>
      {restartPending ? <Muted>{t('settings.restart')}</Muted> : null}

      <SectionTitle style={{ marginTop: 20 }}>{t('settings.yourData')}</SectionTitle>
      <Card style={{ padding: 0 }}>
        <LinkRow icon="archive" label={t('nav.backup')} onPress={() => router.push('/backup')} />
        <View style={line}>
          <LinkRow icon="shield" label={t('nav.privacy')} onPress={() => router.push('/privacy')} />
        </View>
      </Card>
    </ScrollView>
  );
}

function LinkRow({ icon, label, onPress }: { icon: 'archive' | 'shield'; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [row, pressed && { opacity: 0.7 }]}>
      <Icon name={icon} />
      <Text style={{ flex: 1, fontSize: 17, color: colors.text }}>{label}</Text>
      <View style={forwardIconStyle()}>
        <Icon name="chevronEnd" size={18} color={colors.muted} />
      </View>
    </Pressable>
  );
}
