import React, { PropsWithChildren, useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
} from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

type FadeInViewProps = PropsWithChildren<{
  delay?: number;
  duration?: number;
  slideY?: number;
  slideX?: number;
  style?: StyleProp<ViewStyle>;
}>;

/**
 * Lightweight entrance animation (opacity + subtle translate) that runs once on mount
 * and works smoothly across web, low-end phones, iOS, and Android.
 */
export function FadeInView({
  children,
  delay = 0,
  duration = 240,
  slideY = 10,
  slideX = 0,
  style,
}: FadeInViewProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(slideY)).current;
  const translateX = useRef(new Animated.Value(slideX)).current;

  useEffect(() => {
    let active = true;

    const runAnimation = async () => {
      let reduceMotion = false;
      try {
        reduceMotion = await AccessibilityInfo.isReduceMotionEnabled();
      } catch {
        reduceMotion = false;
      }

      if (!active) return;

      if (reduceMotion) {
        opacity.setValue(1);
        translateY.setValue(0);
        translateX.setValue(0);
        return;
      }

      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration,
          delay,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration,
          delay,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(translateX, {
          toValue: 0,
          duration,
          delay,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
    };

    runAnimation();

    return () => {
      active = false;
    };
  }, [delay, duration, opacity, translateX, translateY]);

  return (
    <Animated.View
      style={[
        {
          opacity,
          transform: [{ translateY }, { translateX }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

type AnimatedModalContentProps = PropsWithChildren<{
  visible: boolean;
  style?: StyleProp<ViewStyle>;
}>;

/**
 * Minimal scale + fade entrance for dialogs and pickers.
 */
export function AnimatedModalContent({ visible, children, style }: AnimatedModalContentProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.96)).current;

  useEffect(() => {
    if (!visible) return;
    opacity.setValue(0);
    scale.setValue(0.96);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [visible, opacity, scale]);

  return (
    <Animated.View style={[{ opacity, transform: [{ scale }] }, style]}>
      {children}
    </Animated.View>
  );
}

type ScalePressableProps = PressableProps & {
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  wrapperStyle?: StyleProp<ViewStyle>;
};

/**
 * Minimal tactile press feedback without heavy spring loops.
 */
export function ScalePressable({
  children,
  scaleTo = 0.98,
  style,
  wrapperStyle,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: ScalePressableProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (target: number) => {
    Animated.timing(scale, {
      toValue: target,
      duration: 90,
      easing: Easing.out(Easing.quad),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  return (
    <Animated.View style={[wrapperStyle, { transform: [{ scale }] }]}>
      <Pressable
        {...rest}
        disabled={disabled}
        onPressIn={(e) => {
          if (!disabled) animateTo(scaleTo);
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          animateTo(1);
          onPressOut?.(e);
        }}
        style={[Platform.OS === 'web' ? ({ cursor: disabled ? 'not-allowed' : 'pointer' } as any) : null, style]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
