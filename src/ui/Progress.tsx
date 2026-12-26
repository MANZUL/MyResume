import { View } from 'react-native';
import { colors } from './colors';

/** A thin bar. It is decoration: the text beside it says the same. */
export function Progress({ done, total, onNavy }: { done: number; total: number; onNavy?: boolean }) {
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: onNavy ? colors.navyLine : colors.soft, overflow: 'hidden' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ width: `${(done / total) * 100}%`, height: 6, borderRadius: 3, backgroundColor: onNavy ? (done === total ? colors.goodOnNavy : colors.primaryText) : done === total ? colors.success : colors.primary }} />
    </View>
  );
}
