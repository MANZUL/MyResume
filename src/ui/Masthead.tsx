import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import { colors } from './colors';

/**
 * The navy top of a screen, continuing the header: it says where you are, and the work is below.
 * Goes first in scrolling content that has a padding of 16, and fills it to the edges. The part
 * above keeps the color when the list is pulled down. `joined`: a second part directly below the first.
 */
export function Masthead({ children, style, joined }: { children: ReactNode; style?: ViewStyle; joined?: boolean }) {
  return (
    <View style={[{ marginHorizontal: -16, marginTop: -16, marginBottom: 8, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, backgroundColor: colors.primary }, style]}>
      {joined ? null : <View style={{ position: 'absolute', left: 0, right: 0, top: -800, height: 800, backgroundColor: colors.primary }} />}
      {children}
    </View>
  );
}

/** The bar below a resume page: it rises over the navy desk. */
export const sheetStyle = { backgroundColor: colors.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingTop: 18 } as const;

/** Paper lies on the desk: the only shadow in the app belongs to resume pages. */
export const paperShadow = { boxShadow: [{ offsetX: 0, offsetY: 10, blurRadius: 24, color: '#060E2252' }] } satisfies ViewStyle;
export const paperShadowSoft = { boxShadow: [{ offsetX: 0, offsetY: 4, blurRadius: 14, color: '#14274E24' }] } satisfies ViewStyle;
