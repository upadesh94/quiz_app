import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { PieSlice } from '../../types/models';
import { useAppTheme, radii, shadows } from '../../utils/theme';

type Props = {
  title: string;
  subtitle?: string;
  data: PieSlice[];
  centerLabel?: string;
  isDark?: boolean;
};

export function TeacherPieChart({ title, subtitle, data, centerLabel = 'Total', isDark: isDarkProp }: Props) {
  const { colors, isDark: isDarkTheme } = useAppTheme();
  const isDark = isDarkProp ?? isDarkTheme;

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;

  const total = data.reduce((sum, item) => sum + item.value, 0);
  const size = 148;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  if (total === 0) {
    return (
      <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text> : null}
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>No data available for this filter.</Text>
      </View>
    );
  }

  let cumulativePercent = 0;

  return (
    <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text> : null}

      <View style={styles.chartWrap}>
        <Svg width={size} height={size}>
          {data.map((slice, index) => {
            if (slice.value <= 0) return null;
            const percent = slice.value / total;
            const dashLength = percent * circumference;
            const dashGap = circumference - dashLength;
            const rotation = cumulativePercent * 360 - 90;
            cumulativePercent += percent;

            return (
              <Circle
                key={`${slice.label}-${index}`}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={slice.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dashLength} ${dashGap}`}
                strokeLinecap="butt"
                originX={size / 2}
                originY={size / 2}
                rotation={rotation}
              />
            );
          })}
        </Svg>
        <View style={styles.centerLabel}>
          <Text style={[styles.centerValue, { color: colors.textPrimary }]}>{total}</Text>
          <Text style={[styles.centerText, { color: colors.textSecondary }]}>{centerLabel}</Text>
        </View>
      </View>

      <View style={styles.legendWrap}>
        {data.map((slice) => {
          const pct = Math.round((slice.value / total) * 100);
          return (
            <View key={slice.label} style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: slice.color }]} />
              <Text style={[styles.legendLabel, { color: colors.textSecondary }]} numberOfLines={1}>
                {slice.label}
              </Text>
              <Text style={[styles.legendValue, { color: colors.textPrimary }]}>
                {slice.value} ({pct}%)
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  chartWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  centerLabel: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  centerText: {
    fontSize: 11,
    fontWeight: '600',
  },
  legendWrap: {
    marginTop: 14,
    gap: 8,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  legendLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  legendValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 13,
    paddingVertical: 24,
    textAlign: 'center',
  },
});
