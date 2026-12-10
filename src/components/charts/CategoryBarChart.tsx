import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ClassBarPoint } from '../../types/models';
import { useAppTheme, radii, shadows } from '../../utils/theme';

type Props = {
  title: string;
  subtitle?: string;
  data: ClassBarPoint[];
  suffix?: string;
  isDark?: boolean;
};

export function CategoryBarChart({ title, subtitle, data, suffix = '%', isDark: isDarkProp }: Props) {
  const { colors, isDark: isDarkTheme } = useAppTheme();
  const isDark = isDarkProp ?? isDarkTheme;

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;

  if (data.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text> : null}
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>No data available for this filter.</Text>
      </View>
    );
  }

  const maxValue = Math.max(...data.map((item) => item.value), 100);

  return (
    <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text> : null}

      <View style={styles.list}>
        {data.map((item) => (
          <View key={item.label} style={styles.row}>
            <Text style={[styles.label, { color: colors.textPrimary }]} numberOfLines={1}>
              {item.label}
            </Text>
            <View style={[styles.track, { backgroundColor: isDark ? 'rgba(34, 197, 94, 0.16)' : '#DCFCE7' }]}>
              <View
                style={[
                  styles.fill,
                  {
                    backgroundColor: colors.success,
                    width: `${Math.max((item.value / maxValue) * 100, 4)}%`,
                  },
                ]}
              />
            </View>
            <Text style={[styles.value, { color: colors.textPrimary }]}>
              {item.value}
              {suffix}
            </Text>
          </View>
        ))}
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
  list: {
    gap: 12,
    marginTop: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  label: {
    width: 82,
    fontSize: 13,
    fontWeight: '600',
  },
  track: {
    flex: 1,
    height: 9,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  value: {
    width: 56,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 13,
    paddingVertical: 20,
    textAlign: 'center',
  },
});
