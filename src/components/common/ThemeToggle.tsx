import React from 'react';
import { StyleSheet } from 'react-native';
import { useDispatch } from 'react-redux';
import { toggleTheme } from '../../store/slices/themeSlice';
import { useAppTheme, shadows } from '../../utils/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScalePressable } from './Motion';
import { AppIcon } from './AppIcon';

export function ThemeToggle() {
  const dispatch = useDispatch();
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScalePressable
      scaleTo={0.92}
      onPress={() => dispatch(toggleTheme())}
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      wrapperStyle={[styles.wrapper, { top: Math.max(insets.top + 12, 24) }]}
      style={[
        styles.container,
        { backgroundColor: isDark ? 'rgba(15, 10, 44, 0.88)' : colors.card, borderColor: isDark ? 'rgba(168, 85, 247, 0.35)' : colors.border },
      ]}
    >
      <AppIcon name={isDark ? 'sun' : 'moon'} size={20} color={isDark ? '#FBBF24' : colors.textPrimary} />
    </ScalePressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    right: 24,
    zIndex: 9999,
  },
  container: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    ...shadows.card,
  },
});
