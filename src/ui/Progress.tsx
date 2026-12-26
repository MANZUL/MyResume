import { View } from 'react-native';
import { colors } from './colors';

/** A thin bar. It is decoration: the text beside it says the same. */
export function Progress({ done, total }: { done: number; total: number }) {
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.soft, overflow: 'hidden' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ width: `${(done / total) * 100}%`, height: 6, borderRadius: 3, backgroundColor: done === total ? colors.success : colors.primary }} />
    </View>
  );
}
