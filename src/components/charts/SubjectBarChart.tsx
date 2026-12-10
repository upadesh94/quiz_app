import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SubjectAnalytics } from '../../types/models';
import { useAppTheme, radii, shadows } from '../../utils/theme';

type Props = {
  data: SubjectAnalytics[];
  title?: string;
  subtitle?: string;
  isDark?: boolean;
};

export function SubjectBarChart({
  data,
  title = 'Subject-wise Performance',
  subtitle = 'Average score and attempt volume by subject',
  isDark: isDarkProp,
}: Props) {
  const { colors, isDark: isDarkTheme } = useAppTheme();
  const isDark = isDarkProp ?? isDarkTheme;

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;

  const getScoreColor = (pct: number) => {
    if (pct >= 75) return colors.success;
    if (pct >= 40) return colors.primary;
    return colors.error;
  };

  if (data.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>No subject analytics available for this filter.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary, marginBottom: 14 }]}>{subtitle}</Text>

      <View style={styles.list}>
        {data.map((item) => {
          const pct = Math.min(Math.max(Math.round(item.averagePercentage), 0), 100);
          const barColor = getScoreColor(pct);
          return (
            <View key={item.subject} style={styles.rowWrap}>
              <View style={styles.rowHeader}>
                <Text style={[styles.subjectLabel, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.subject}
                </Text>
                <View style={styles.metaGroup}>
                  <Text style={[styles.attemptsText, { color: colors.textMuted }]}>
                    {item.attempts} {item.attempts === 1 ? 'attempt' : 'attempts'}
                  </Text>
                  <Text style={[styles.valueLabel, { color: barColor }]}>{item.averagePercentage}%</Text>
                </View>
              </View>
              <View style={[styles.track, { backgroundColor: isDark ? 'rgba(148, 163, 184, 0.14)' : '#E2E8F0' }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.max(pct, 3)}%`,
                      backgroundColor: barColor,
                    },
                  ]}
                />
              </View>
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
  list: {
    gap: 12,
  },
  rowWrap: {
    gap: 6,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  subjectLabel: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  metaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  attemptsText: {
    fontSize: 11,
    fontWeight: '500',
  },
  valueLabel: {
    fontSize: 13,
    fontWeight: '700',
    minWidth: 44,
    textAlign: 'right',
  },
  track: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  emptyText: {
    fontSize: 13,
    paddingVertical: 20,
    textAlign: 'center',
  },
});
