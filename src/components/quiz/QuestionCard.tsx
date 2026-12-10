import React from 'react';
import { Text, View } from 'react-native';
import { CustomCard } from '../common/CustomCard';
import { OptionSelector } from './OptionSelector';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme } from '../../utils/theme';

type QuestionCardProps = {
  question: string;
  options: string[];
  selectedOption?: string;
  onSelect: (option: string) => void;
};

export function QuestionCard({ question, options, selectedOption, onSelect }: QuestionCardProps) {
  const { fontSize, spacing } = useResponsive();
  const { colors, isDark } = useAppTheme();

  return (
    <CustomCard>
      <View
        style={{
          alignSelf: 'flex-start',
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xs,
          borderRadius: 999,
          backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#DBEAFE',
          marginBottom: spacing.md,
        }}
      >
        <Text style={{ color: isDark ? '#a5b4fc' : colors.primary, fontWeight: '700', fontSize: fontSize.sm }}>Question</Text>
      </View>
      <Text
        selectable={false}
        style={{
          fontWeight: '700',
          marginBottom: spacing.lg,
          fontSize: fontSize.lg,
          color: colors.textPrimary,
          lineHeight: fontSize.lg * 1.4,
          userSelect: 'none',
        } as any}
      >
        {question}
      </Text>
      <OptionSelector options={options} selectedOption={selectedOption} onSelect={onSelect} />
    </CustomCard>
  );
}