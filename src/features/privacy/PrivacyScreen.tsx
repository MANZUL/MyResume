import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useEraseAll } from '../../services/erase/use-erase-all';
import { useT } from '../../services/i18n/localization';
import { Button, Card, colors, Muted } from '../../ui/components';

const TOPICS = ['stored', 'collected', 'shared', 'phoneBackup'] as const;

/** What the app does with the user's data, in plain words, and the way to delete all of it. */
export default function PrivacyScreen() {
  const t = useT();
  const eraseAll = useEraseAll();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  const erase = async () => {
    setBusy(true);
    try {
      await eraseAll();
      setMessage({ error: false, text: t('privacy.erase.done') });
    } catch {
      setMessage({ error: true, text: t('privacy.erase.failed') });
    } finally {
      setBusy(false);
    }
  };

  const confirmErase = () => {
    setMessage(null);
    Alert.alert(t('privacy.erase.confirmTitle'), t('privacy.erase.confirmBody'), [
      { text: t('home.cancel'), style: 'cancel' },
      { text: t('privacy.erase.button'), style: 'destructive', onPress: () => void erase() },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}>
      {TOPICS.map((topic) => (
        <Card key={topic} style={{ gap: 4 }}>
          <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>
            {t(`privacy.${topic}.title`)}
          </Text>
          <Muted>{t(`privacy.${topic}.body`)}</Muted>
        </Card>
      ))}
      <Card style={{ gap: 10 }}>
        <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>
          {t('privacy.erase.title')}
        </Text>
        <Muted>{t('privacy.erase.body')}</Muted>
        <Button title={t('privacy.erase.button')} variant="danger" loading={busy} onPress={confirmErase} />
        {message ? (
          <View accessibilityRole="alert">
            <Text style={{ color: message.error ? colors.danger : colors.text, fontSize: 16, lineHeight: 23, fontWeight: '600' }}>{message.text}</Text>
          </View>
        ) : null}
      </Card>
    </ScrollView>
  );
}
