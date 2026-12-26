import { router } from 'expo-router';
import { Image, Pressable, Text, View, type ViewStyle } from 'react-native';
import { Button, colors, styles } from '../../ui/components';
import { paperShadowSoft } from '../../ui/Masthead';
import { Icon } from '../../ui/Icon';
import { templateText } from '../../i18n/templates';
import { useT } from '../../services/i18n/localization';
import type { TemplateConfig } from '../../domain/templates/templates';
import { THUMBNAIL_ASPECT, thumbnailFor } from './thumbnails';
import { templateHref } from './use-create-from-template';

export function TemplateThumbnail({ template, style }: { template: TemplateConfig; style?: ViewStyle }) {
  const source = thumbnailFor(template.id);
  return (
    <View
      style={[
        {
          aspectRatio: THUMBNAIL_ASPECT,
          backgroundColor: '#fff',
          borderRadius: 4,
          ...paperShadowSoft,
        },
        style,
      ]}
    >
      {source ? <Image source={source} style={{ width: '100%', height: '100%', borderRadius: 4 }} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
    </View>
  );
}

/** Every template's text layer is machine-readable (checked by the ATS Readability tests), so this is said once, not on every card. */
export function AtsReadyNote() {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Icon name="check" size={16} weight={2.4} color={colors.success} />
      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.success }}>{t('gallery.atsReady')}</Text>
    </View>
  );
}

/**
 * Gallery card: tap to see the large preview; "Use template" creates the resume.
 * Layout: content on top, button pinned to the bottom with a fixed gap. No text has a
 * fixed height (Android font scaling would push it under the button), and cards in a
 * row stretch to the same height, so their buttons line up.
 */
export function TemplateCard({ template, onUse }: { template: TemplateConfig; onUse: (templateId: string) => void }) {
  const t = useT();
  const text = templateText(t, template.id);
  return (
    <View style={{ flex: 1, gap: 12, justifyContent: 'space-between' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('gallery.cardA11y', { name: text.name, category: text.category })}
        onPress={() => router.push(templateHref(template.id))}
        style={({ pressed }) => [{ gap: 12 }, pressed && { opacity: 0.8 }]}
      >
        <TemplateThumbnail template={template} />
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }} numberOfLines={1}>
            {text.name}
          </Text>
          <Text style={styles.caption}>{text.category}</Text>
        </View>
      </Pressable>
      <Button
        title={t('gallery.useTemplate')}
        variant="secondary"
        fit
        style={{ minHeight: 44, paddingHorizontal: 12 }}
        accessibilityHint={t('gallery.useTemplateHint', { name: text.name })}
        onPress={() => onUse(template.id)}
      />
    </View>
  );
}
