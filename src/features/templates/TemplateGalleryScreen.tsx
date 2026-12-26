import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { Muted, styles } from '../../ui/components';
import { TEMPLATE_CATEGORIES, TEMPLATES, type TemplateCategory } from '../../domain/templates/templates';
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
      columnWrapperStyle={{ gap: 14 }}
      contentContainerStyle={{ padding: 16, gap: 22, paddingBottom: 48 }}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Muted>{t('gallery.intro')}</Muted>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {FILTERS.map((f) => {
              const selected = f === filter;
              return (
                <Pressable
                  key={f}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setFilter(f)}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {f === 'all' ? t('gallery.all') : categoryName(t, f)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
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
