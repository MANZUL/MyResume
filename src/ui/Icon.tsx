import Svg, { Path } from 'react-native-svg';
import { colors } from './colors';

// The app's icons: 24 x 24 line drawings, so they stay sharp at any size. They are decoration:
// the button around an icon carries the label for screen readers.
const PATHS = {
  plus: 'M12 5v14M5 12h14',
  clipboard: 'M9 4h6v3H9zM9 5.5H6.5A1.5 1.5 0 0 0 5 7v12a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V7a1.5 1.5 0 0 0-1.5-1.5H15M8.5 12h7M8.5 16h4.5',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  archive: 'M3.5 5h17v4h-17zM5 9v10.5h14V9M10 13h4',
  shield: 'M12 3l7.5 2.8v5.7c0 4.6-3.1 7.9-7.5 9.5-4.4-1.6-7.5-4.9-7.5-9.5V5.8zM9 12l2.2 2.2L15.2 10',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.500 5.600 12 3z',
  download: 'M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14',
  chevronDown: 'M6 9.500l6 6 6-6',
  chevronUp: 'M6 14.500l6-6 6 6',
  more: 'M5.500 12h.01M12 12h.01M18.500 12h.01',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  alert: 'M12 4L2.800 19.500h18.400zM12 10v4.200M12 17h.01',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, color = colors.text, weight = 1.8 }: { name: IconName; size?: number; color?: string; weight?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={PATHS[name]} stroke={color} strokeWidth={name === 'more' ? 2.8 : weight} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
