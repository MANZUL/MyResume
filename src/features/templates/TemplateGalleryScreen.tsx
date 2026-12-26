import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { colors, styles } from '../../ui/components';
import { TEMPLATE_CATEGORIES, TEMPLATES, type TemplateCategory } from '../../domain/templates/templates';
import { Masthead } from '../../ui/Masthead';
import { TemplateCard } from './TemplateCard';
import { categoryName } from '../../i18n/templates';
import { useT } from '../../services/i18n/localization';
import { useCreateFromTemplate } from './use-create-from-template';

type Filter = 'all' | TemplateCategory;
const FILTERS: readonly Filter[] = ['all', ...TEMPLATE_CATEGORIES];

export default function TemplateGalleryScreen() {
  const t = useT();
  const [filter, setFilter] = useState<Filter>('all');
  const startFromTemplate = useCreateFromTemplate();
  const templates = useMemo(() => (filter === 'all' ? TEMPLATES : TEMPLATES.filter((t) => t.category === filter)), [filter]);

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      data={templates}
      keyExtractor={(t) => t.id}
      numColumns={2}
      columnWrapperStyle={{ gap: 18 }}
      contentContainerStyle={{ padding: 16, gap: 28, paddingBottom: 48 }}
      ListHeaderComponent={
        <Masthead style={{ gap: 16, marginBottom: 0, paddingBottom: 20 }}>
          <Text style={[styles.muted, { color: colors.onNavy }]}>{t('gallery.intro')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {FILTERS.map((f) => {
              const selected = f === filter;
              return (
                <Pressable
                  key={f}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setFilter(f)}
                  style={[styles.chip, styles.chipOnNavy, selected && styles.chipOnNavySelected]}
                >
                  <Text style={[styles.chipText, { color: selected ? colors.primary : colors.primaryText }]}>
                    {f === 'all' ? t('gallery.all') : categoryName(t, f)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Masthead>
      }
      renderItem={({ item, index }) => (
        <>
          <TemplateCard template={item} onUse={startFromTemplate} />
          {/* Keep a lone last card at half width. */}
          {index === templates.length - 1 && templates.length % 2 === 1 ? <View style={{ flex: 1 }} /> : null}
        </>
      )}
    />
  );
}
