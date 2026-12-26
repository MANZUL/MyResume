import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

// The app's only two animations (see DESIGN.md): a number that rolls when it changes, and an
// icon that answers when a file was saved. Both are skipped when the phone reduces motion.

const ROLL_MS = 450;

/** Moves from the last shown value to `value`. The first value is shown at once. */
export function useRollingNumber(value: number, from: number = value): number {
  const [shown, setShown] = useState(from);
  useEffect(() => {
    if (from === value) return undefined;
    let frame = 0;
    let stopped = false;
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => true)
      .then((reduced) => {
        if (stopped) return;
        if (reduced) return setShown(value);
        const start = Date.now();
        const step = () => {
          const part = Math.min(1, (Date.now() - start) / ROLL_MS);
          setShown(Math.round(from + (value - from) * (1 - (1 - part) ** 3)));
          if (part < 1) frame = requestAnimationFrame(step);
        };
        step();
      });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [value, from]);
  return from === value ? value : shown;
}

/** One quick bounce when it appears. */
export function PopIn({ children }: { children: ReactNode }) {
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let stopped = false;
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => true)
      .then((reduced) => {
        if (stopped || reduced) return;
        scale.setValue(0.4);
        Animated.spring(scale, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
      });
    return () => {
      stopped = true;
      scale.stopAnimation();
    };
  }, [scale]);
  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}
