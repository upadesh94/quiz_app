import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';
import { StudentLeaderboardEntry, SubjectAnalytics, TeacherAdvancedAnalytics, TrendPoint } from '../../types/models';
import { AppIcon } from '../common/AppIcon';
import { PerformanceLineChart } from '../charts/PerformanceLineChart';
import { TeacherPieChart } from '../charts/TeacherPieChart';

export const TeacherStatsGrid = ({ analytics }: { analytics: TeacherAdvancedAnalytics }) => {
  const { colors, isDark } = useAppTheme();
  const { isTablet, isDesktop } = useResponsive();
  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;
  const minW = isDesktop ? '15%' : isTablet ? '30%' : '46%';

  const topSubjectPct = analytics.subjectAnalytics[0]?.averagePercentage ?? 0;

  const items = [
    {
      label: 'Overall Avg',
      value: `${analytics.averageScore}%`,
      sub: 'Across filtered quizzes',
      tag: analytics.averageScore >= 70 ? 'Strong' : 'Active',
      tagColor: analytics.averageScore >= 40 ? colors.success : colors.error,
      icon: 'award' as const,
      iconBg: isDark ? 'rgba(99, 102, 241, 0.16)' : '#EEF2FF',
      iconColor: colors.secondary,
    },
    {
      label: 'Pass Rate',
      value: `${analytics.passRate}%`,
      sub: `${analytics.passCount} passed • ${analytics.failCount} failed`,
      tag: `${analytics.passCount}/${analytics.totalAttempts}`,
      tagColor: colors.success,
      icon: 'target' as const,
      iconBg: isDark ? 'rgba(34, 197, 94, 0.16)' : '#DCFCE7',
      iconColor: colors.success,
    },
    {
      label: 'Total Attempts',
      value: `${analytics.totalAttempts}`,
      sub: 'Quiz submissions',
      tag: 'Recorded',
      tagColor: colors.primary,
      icon: 'book' as const,
      iconBg: isDark ? 'rgba(59, 130, 246, 0.16)' : '#DBEAFE',
      iconColor: colors.primary,
    },
    {
      label: 'Active Students',
      value: `${analytics.totalStudents}`,
      sub: `${analytics.weakStudentsCount} need support`,
      tag: analytics.weakStudentsCount > 0 ? 'Review' : 'Healthy',
      tagColor: analytics.weakStudentsCount > 0 ? colors.warning : colors.success,
      icon: 'users' as const,
      iconBg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FEF3C7',
      iconColor: colors.warning,
    },
    {
      label: 'Avg. Time',
      value: `${analytics.averageTimeSeconds}s`,
      sub: 'Per submission',
      tag: 'Pace',
      tagColor: colors.info,
      icon: 'clock' as const,
      iconBg: isDark ? 'rgba(56, 189, 248, 0.16)' : '#E0F2FE',
      iconColor: colors.info,
    },
    {
      label: 'Top Subject',
      value: `${topSubjectPct}%`,
      sub: analytics.strongestSubject || 'N/A',
      tag: 'Highest',
      tagColor: colors.success,
      icon: 'trendingUp' as const,
      iconBg: isDark ? 'rgba(34, 197, 94, 0.16)' : '#ECFDF5',
      iconColor: colors.success,
    },
  ];

  return (
    <View style={styles.statsGrid}>
      {items.map((item) => (
        <View key={item.label} style={[styles.statBox, { backgroundColor: cardBg, borderColor, minWidth: minW }]}>
          <View style={styles.statTopRow}>
            <View style={[styles.statIconBg, { backgroundColor: item.iconBg }]}>
              <AppIcon name={item.icon} size={16} color={item.iconColor} />
            </View>
            <Text style={{ color: item.tagColor, fontSize: 11, fontWeight: '700' }}>{item.tag}</Text>
          </View>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>{item.value}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{item.label}</Text>
          <Text style={[styles.statSub, { color: colors.textMuted }]} numberOfLines={1}>
            {item.sub}
          </Text>
        </View>
      ))}
    </View>
  );
};

export const PerformanceTrendCard = ({
  data,
}: {
  data: number[] | TrendPoint[];
  width?: number;
}) => {
  const { isDark } = useAppTheme();
  const points: TrendPoint[] =
    data.length > 0 && typeof data[0] === 'number'
      ? (data as number[]).map((val, i) => ({ label: `A${i + 1}`, percentage: val }))
      : (data as TrendPoint[]);

  return (
    <PerformanceLineChart
      data={points}
      title="Class Performance Trend"
      subtitle="Score progression across recent filtered submissions"
      isDark={isDark}
    />
  );
};

export const AnswerDistributionDonut = ({ dist }: any) => {
  const { colors, isDark } = useAppTheme();

  const data = [
    { label: 'Correct', value: dist?.correct || 0, color: colors.success },
    { label: 'Incorrect', value: dist?.incorrect || 0, color: colors.error },
    { label: 'Skipped', value: dist?.skipped || 0, color: colors.warning },
  ].filter((d) => d.value > 0);

  return (
    <TeacherPieChart
      title="Answer Distribution"
      subtitle="Correct vs incorrect marks across attempts"
      data={data}
      centerLabel="Marks"
      isDark={isDark}
    />
  );
};

export const WeakAreasList = ({ weakSubjects }: { weakSubjects: SubjectAnalytics[] }) => {
  const { colors, isDark } = useAppTheme();
  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;

  const sortedAscending = [...weakSubjects].sort((a, b) => a.averagePercentage - b.averagePercentage).slice(0, 5);

  return (
    <View style={[styles.chartCard, { backgroundColor: cardBg, borderColor }]}>
      <View style={styles.sectionHeaderRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Focus Subjects</Text>
          <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
            Subjects ranked from lowest to highest average score
          </Text>
        </View>
        <View style={[styles.pillBadge, { backgroundColor: colors.warningBg }]}>
          <Text style={{ color: colors.warningText, fontSize: 11, fontWeight: '700' }}>Priority</Text>
        </View>
      </View>

      <View style={{ marginTop: 12 }}>
        {sortedAscending.length > 0 ? (
          sortedAscending.map((sub, i) => {
            const pct = Math.round(sub.averagePercentage ?? 0);
            const isCritical = pct < 50;
            return (
              <View
                key={sub.subject || i}
                style={[
                  styles.weakRow,
                  {
                    borderBottomColor: borderColor,
                    borderBottomWidth: i === sortedAscending.length - 1 ? 0 : 1,
                  },
                ]}
              >
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={[styles.subjectName, { color: colors.textPrimary }]}>{sub.subject}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {sub.attempts} {sub.attempts === 1 ? 'attempt' : 'attempts'} recorded
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View
                    style={[
                      styles.scoreChip,
                      { backgroundColor: isCritical ? colors.errorBg : colors.warningBg },
                    ]}
                  >
                    <AppIcon
                      name={isCritical ? 'alert' : 'target'}
                      size={12}
                      color={isCritical ? colors.errorText : colors.warningText}
                    />
                    <Text
                      style={{
                        color: isCritical ? colors.errorText : colors.warningText,
                        fontWeight: '700',
                        fontSize: 12,
                      }}
                    >
                      {pct}%
                    </Text>
                  </View>
                </View>
              </View>
            );
          })
        ) : (
          <Text style={{ color: colors.textMuted, textAlign: 'center', paddingVertical: 20, fontSize: 13 }}>
            No subject performance gaps identified
          </Text>
        )}
      </View>
    </View>
  );
};

export const StudentLeaderboardCard = ({
  topPerformers,
  weakStudents,
}: {
  topPerformers: StudentLeaderboardEntry[];
  weakStudents: StudentLeaderboardEntry[];
}) => {
  const { colors, isDark } = useAppTheme();
  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;

  return (
    <View style={[styles.chartCard, { backgroundColor: cardBg, borderColor }]}>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Student Performance Breakdown</Text>
      <Text style={[styles.sectionSub, { color: colors.textSecondary, marginBottom: 14 }]}>
        Top scorers and students who may need extra support
      </Text>

      <Text style={{ fontSize: 11, fontWeight: '800', color: colors.success, letterSpacing: 0.5, marginBottom: 8 }}>
        TOP PERFORMERS
      </Text>
      {topPerformers.length > 0 ? (
        topPerformers.map((stu, idx) => (
          <View
            key={`top-${stu.studentId}`}
            style={[styles.leaderRow, { borderBottomColor: borderColor, borderBottomWidth: idx === topPerformers.length - 1 ? 0 : 1 }]}
          >
            <View style={[styles.rankBadge, { backgroundColor: isDark ? 'rgba(34, 197, 94, 0.16)' : colors.successBg }]}>
              <Text style={{ color: colors.successText, fontWeight: '800', fontSize: 12 }}>#{idx + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 13 }} numberOfLines={1}>
                {stu.studentName}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                Class {stu.classLevel} • {stu.attempts} {stu.attempts === 1 ? 'attempt' : 'attempts'}
              </Text>
            </View>
            <View style={[styles.pillBadge, { backgroundColor: colors.successBg }]}>
              <Text style={{ color: colors.successText, fontWeight: '800', fontSize: 12 }}>{stu.averageScore}%</Text>
            </View>
          </View>
        ))
      ) : (
        <Text style={{ color: colors.textMuted, fontSize: 12, marginBottom: 10 }}>No student attempts yet</Text>
      )}

      {weakStudents.length > 0 && (
        <View style={{ marginTop: 14 }}>
          <Text style={{ fontSize: 11, fontWeight: '800', color: colors.error, letterSpacing: 0.5, marginBottom: 8 }}>
            NEEDS ATTENTION (&lt; 40%)
          </Text>
          {weakStudents.slice(0, 4).map((stu, idx) => (
            <View
              key={`weak-${stu.studentId}`}
              style={[styles.leaderRow, { borderBottomColor: borderColor, borderBottomWidth: idx === Math.min(weakStudents.length, 4) - 1 ? 0 : 1 }]}
            >
              <View style={[styles.rankBadge, { backgroundColor: colors.errorBg }]}>
                <AppIcon name="alert" size={13} color={colors.errorText} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 13 }} numberOfLines={1}>
                  {stu.studentName}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  Class {stu.classLevel}{stu.weakestSubject ? ` • Weakest: ${stu.weakestSubject}` : ''}
                </Text>
              </View>
              <View style={[styles.pillBadge, { backgroundColor: colors.errorBg }]}>
                <Text style={{ color: colors.errorText, fontWeight: '800', fontSize: 12 }}>{stu.averageScore}%</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

export const InsightsPlaceholder = ({ analytics }: { analytics?: TeacherAdvancedAnalytics }) => {
  const { colors, isDark } = useAppTheme();
  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;

  const passRate = analytics?.passRate ?? 0;
  const weakCount = analytics?.weakStudentsCount ?? 0;
  const strongest = analytics?.strongestSubject;
  const weakest = analytics?.weakestSubject;

  return (
    <View style={[styles.chartCard, { backgroundColor: cardBg, borderColor }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <AppIcon name="sparkles" size={18} color={colors.primary} />
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Key Performance Insights</Text>
      </View>
      <Text style={[styles.sectionSub, { color: colors.textSecondary, marginBottom: 14 }]}>
        Summary takeaways derived from current filtered attempts
      </Text>

      <View
        style={[
          styles.insightCard,
          {
            backgroundColor: isDark ? 'rgba(22, 163, 74, 0.1)' : '#ECFDF5',
            borderColor: isDark ? 'rgba(34, 197, 94, 0.3)' : '#A7F3D0',
          },
        ]}
      >
        <Text style={{ fontWeight: '700', color: colors.successText, marginBottom: 4, fontSize: 13 }}>
          {passRate >= 70 ? 'Strong Class Mastery' : 'Steady Assessment Participation'}
        </Text>
        <Text style={{ color: isDark ? '#A7F3D0' : '#064E3B', fontSize: 13, lineHeight: 18 }}>
          {strongest
            ? `${strongest} leads class performance right now. Overall pass rate stands at ${passRate}%.`
            : `Overall pass rate is currently ${passRate}% across filtered attempts.`}
        </Text>
      </View>

      <View
        style={[
          styles.insightCard,
          {
            backgroundColor: isDark ? 'rgba(245, 158, 11, 0.1)' : '#FFFBEB',
            borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : '#FDE68A',
            marginBottom: 0,
          },
        ]}
      >
        <Text style={{ fontWeight: '700', color: colors.warningText, marginBottom: 4, fontSize: 13 }}>
          Targeted Support Opportunities
        </Text>
        <Text style={{ color: isDark ? '#FDE68A' : '#78350F', fontSize: 13, lineHeight: 18 }}>
          {weakCount > 0
            ? `${weakCount} ${weakCount === 1 ? 'student is' : 'students are'} scoring below 40%.${weakest ? ` Consider extra revision sessions in ${weakest}.` : ''}`
            : weakest
            ? `Review ${weakest} for additional score gains across upcoming quizzes.`
            : 'All active students are currently maintaining passing averages.'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  statBox: { flex: 1, borderRadius: radii.lg, borderWidth: 1, padding: 15, ...shadows.card },
  statTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  statIconBg: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '800', marginBottom: 2 },
  statLabel: { fontSize: 12, fontWeight: '600', marginBottom: 2 },
  statSub: { fontSize: 11 },
  chartCard: { borderRadius: radii.lg, borderWidth: 1, padding: 18, ...shadows.card },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  sectionSub: { fontSize: 12 },
  pillBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill },
  weakRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11 },
  subjectName: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
  scoreChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.pill },
  leaderRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, gap: 10 },
  rankBadge: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  insightCard: { padding: 14, borderRadius: radii.md, borderWidth: 1, marginBottom: 10 },
});
