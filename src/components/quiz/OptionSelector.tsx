import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';

type OptionSelectorProps = {
  options: string[];
  selectedOption?: string;
  onSelect: (option: string) => void;
};

export function OptionSelector({ options, selectedOption, onSelect }: OptionSelectorProps) {
  const { fontSize, spacing } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const optionLabels = ['A', 'B', 'C', 'D', 'E', 'F'];

  return (
    <View>
      {options.map((option, index) => {
        const selected = selectedOption === option;
        return (
          <Pressable
            key={option}
            onPress={() => onSelect(option)}
            style={({ pressed }) => [
              styles.option,
              {
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected
                  ? (isDark ? 'rgba(59, 130, 246, 0.18)' : '#EFF6FF')
                  : colors.card,
                padding: spacing.md,
                marginBottom: spacing.md,
                transform: [{ scale: pressed ? 0.99 : 1 }],
              },
              Platform.OS === 'web'
                ? ({ cursor: 'pointer', transition: 'transform 100ms ease, border-color 140ms ease, background-color 140ms ease' } as any)
                : null,
            ]}
          >
            <View style={styles.row}>
              <View
                style={[
                  styles.optionBadge,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected
                      ? (isDark ? 'rgba(59, 130, 246, 0.28)' : '#DBEAFE')
                      : (isDark ? '#0F172A' : '#F1F5F9'),
                  },
                ]}
              >
                <Text style={{ color: selected ? colors.primary : colors.textSecondary, fontWeight: '700' }}>
                  {optionLabels[index] ?? `${index + 1}`}
                </Text>
              </View>
              <Text
                selectable={false}
                style={[
                  styles.text,
                  {
                    color: colors.textPrimary,
                    fontSize: fontSize.base,
                    fontWeight: selected ? '700' : '500',
                    userSelect: 'none',
                  } as any,
                ]}
              >
                {option}
              </Text>
              {selected ? <Text style={[styles.check, { color: colors.primary }]}>✓</Text> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  option: {
    borderWidth: 2,
    borderRadius: radii.md,
    ...shadows.soft,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionBadge: {
    width: 30,
    height: 30,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  text: {
    flex: 1,
  },
  check: {
    fontWeight: '800',
    fontSize: 16,
  },
});
