import { useHeaderHeight } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

/**
 * Keeps the focused field above the keyboard, on both platforms.
 * - Android: Expo apps are edge-to-edge, so the window no longer resizes for the keyboard. Without
 *   a behavior the field stays underneath it.
 * - The view starts below the navigation header, so the header height must be added.
 * - An iOS modal sheet does not start at the top of the screen, so this measurement would be wrong
 *   there: pass `modal` and set `automaticallyAdjustKeyboardInsets` on the screen's ScrollView.
 */
export function KeyboardScreen({ children, modal = false }: { children: ReactNode; modal?: boolean }) {
  const headerHeight = useHeaderHeight();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={headerHeight} enabled={!(modal && Platform.OS === 'ios')}>
      {children}
    </KeyboardAvoidingView>
  );
}
