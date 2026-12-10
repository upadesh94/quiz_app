import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';
import { StudentPerformanceAnalytics, TrendPoint } from '../../types/models';
import { AppIcon } from '../common/AppIcon';
import { PerformanceLineChart } from '../charts/PerformanceLineChart';
import { TeacherPieChart } from '../charts/TeacherPieChart';

export const DashboardHeader = ({
  name,
  subtitle = "Track your quiz progress and subject mastery",
  unreadCount = 0,
  onPressNotifications,
  onPressAnalytics,
}: {
  name: string;
  subtitle?: string;
  unreadCount?: number;
  onPressNotifications?: () => void;
  onPressAnalytics?: () => void;
}) => {
  const { fontSize, spacing, isTablet } = useResponsive();
  const { colors, isDark } = useAppTheme();

  return (
    <View style={styles.header}>
      <View style={{ flex: 1, marginRight: 12 }}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary, fontSize: fontSize['2xl'] }]}>
          Welcome back, {name}
        </Text>
        <Text style={[styles.headerSub, { color: colors.textSecondary, fontSize: fontSize.sm, marginTop: spacing.xs }]}>
          {subtitle}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {onPressAnalytics && isTablet ? (
          <Pressable
            onPress={onPressAnalytics}
            style={({ pressed }) => [
              styles.headerActionBtn,
              {
                backgroundColor: isDark ? 'rgba(59, 130, 246, 0.16)' : colors.primaryLight,
                borderColor: colors.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <AppIcon name="chart" size={15} color={colors.primary} />
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>Analytics</Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={onPressNotifications}
          accessibilityLabel="Notifications"
          style={({ pressed }) => [
            styles.bellIcon,
            {
              backgroundColor: isDark ? '#1e1b4b' : colors.card,
              borderColor: colors.border,
              borderWidth: 1,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <AppIcon name="bell" size={20} color={colors.textPrimary} />
          {unreadCount > 0 ? (
            <View style={[styles.notificationDot, { backgroundColor: colors.error }]} />
          ) : null}
        </Pressable>
      </View>
    </View>
  );
};

export const OverallPerformanceCard = ({
  score,
  attemptsCount,
  passRate,
}: {
  score: number;
  attemptsCount?: number;
  passRate?: number;
}) => {
  const { fontSize, spacing } = useResponsive();
  const { colors } = useAppTheme();
  const clamped = Math.min(Math.max(Math.round(score), 0), 100);

  return (
    <View style={[styles.heroCard, { backgroundColor: colors.primary }]}>
      <View style={styles.heroTop}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#DBEAFE', fontSize: fontSize.xs, fontWeight: '700', letterSpacing: 0.6 }}>
            OVERALL PERFORMANCE
          </Text>
          <Text style={{ color: '#FFFFFF', fontSize: 38, fontWeight: '800', marginTop: spacing.xs }}>
            {score}%
          </Text>
          <Text style={{ color: '#E0E7FF', fontSize: fontSize.xs, marginTop: 4 }}>
            {clamped >= 75
              ? 'Strong mastery across completed assessments'
              : clamped >= 40
              ? 'Steady progress — focus on weaker topics to boost score'
              : 'Complete more practice quizzes to build momentum'}
          </Text>
        </View>
        <View style={styles.heroIconBadge}>
          <AppIcon name="award" size={28} color="#FFFFFF" />
        </View>
      </View>

      <View style={styles.progressBarBg}>
        <View style={[styles.progressBarFill, { width: `${Math.max(clamped, 2)}%` }]} />
      </View>

      {(attemptsCount !== undefined || passRate !== undefined) && (
        <View style={styles.heroMetaRow}>
          {attemptsCount !== undefined && (
            <Text style={styles.heroMetaText}>{attemptsCount} Quizzes Completed</Text>
          )}
          {passRate !== undefined && (
            <Text style={styles.heroMetaText}>{passRate}% Pass Rate</Text>
          )}
        </View>
      )}
    </View>
  );
};

export const StatsGrid = ({ analytics }: { analytics: StudentPerformanceAnalytics }) => {
  const { isDark, colors } = useAppTheme();
  const { isTablet, isDesktop } = useResponsive();
  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;
  const minW = isDesktop ? '22%' : isTablet ? '22%' : '46%';

  const items = [
    {
      label: 'Accuracy',
      value: `${analytics.averageScore}%`,
      sub: analytics.averageScore >= 75 ? 'Strong' : analytics.averageScore >= 40 ? 'On track' : 'Needs focus',
      subColor: analytics.averageScore >= 40 ? colors.success : colors.error,
      icon: 'target' as const,
      iconBg: isDark ? 'rgba(34, 197, 94, 0.16)' : '#DCFCE7',
      iconColor: colors.success,
    },
    {
      label: 'Quizzes',
      value: `${analytics.attemptsCount}`,
      sub: 'Completed',
      subColor: colors.secondary,
      icon: 'book' as const,
      iconBg: isDark ? 'rgba(99, 102, 241, 0.16)' : '#EEF2FF',
      iconColor: colors.secondary,
    },
    {
      label: 'Active Streak',
      value: `${analytics.currentStreak}`,
      sub: analytics.currentStreak === 1 ? 'Day' : 'Days',
      subColor: colors.warning,
      icon: 'flame' as const,
      iconBg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FEF3C7',
      iconColor: colors.warning,
    },
    {
      label: 'Avg. Time',
      value: `${analytics.averageTimeSeconds}s`,
      sub: 'Per quiz',
      subColor: colors.primary,
      icon: 'clock' as const,
      iconBg: isDark ? 'rgba(59, 130, 246, 0.16)' : '#DBEAFE',
      iconColor: colors.primary,
    },
  ];

  return (
    <View style={styles.statsGrid}>
      {items.map((item) => (
        <View
          key={item.label}
          style={[styles.statBox, { backgroundColor: cardBg, borderColor, borderWidth: 1, minWidth: minW }]}
        >
          <View style={[styles.statIconBg, { backgroundColor: item.iconBg }]}>
            <AppIcon name={item.icon} size={18} color={item.iconColor} />
          </View>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{item.label}</Text>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>{item.value}</Text>
          <Text style={[styles.statSub, { color: item.subColor }]}>{item.sub}</Text>
        </View>
      ))}
    </View>
  );
};

export const PerformanceTrendChart = ({
  data,
}: {
  data: number[] | TrendPoint[];
  width?: number;
}) => {
  const { isDark } = useAppTheme();
  const points: TrendPoint[] =
    data.length > 0 && typeof data[0] === 'number'
      ? (data as number[]).map((val, i) => ({ label: `Q${i + 1}`, percentage: val }))
      : (data as TrendPoint[]);

  return (
    <View style={{ marginBottom: 16 }}>
      <PerformanceLineChart
        data={points}
        title="Performance Trend"
        subtitle="Score progression across your recent quizzes"
        isDark={isDark}
      />
    </View>
  );
};

export const SubjectPerformanceList = ({ subjects }: { subjects: any[] }) => {
  const { colors, isDark } = useAppTheme();
  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;

  return (
    <View style={[styles.chartCard, { backgroundColor: cardBg, borderColor, borderWidth: 1 }]}>
      <View style={styles.chartHeader}>
        <View>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Subject Performance</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
            Average mastery by subject
          </Text>
        </View>
        <View style={[styles.headerPill, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.16)' : colors.primaryLight }]}>
          <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '700' }}>
            {subjects.length} {subjects.length === 1 ? 'Subject' : 'Subjects'}
          </Text>
        </View>
      </View>

      <View style={{ marginTop: 14, gap: 12 }}>
        {subjects.map((sub, i) => {
          const pct = Math.min(Math.max(Math.round(sub.averagePercentage ?? 0), 0), 100);
          const barColor = pct >= 75 ? colors.success : pct >= 40 ? colors.primary : colors.error;
          return (
            <View key={sub.subject || i} style={styles.subjectRow}>
              <View style={[styles.subjectIcon, { backgroundColor: isDark ? '#1e1b4b' : '#F1F5F9' }]}>
                <AppIcon name="book" size={16} color={barColor} />
              </View>
              <View style={styles.subjectInfo}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={[styles.subjectName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {sub.subject}
                  </Text>
                  <Text style={[styles.subjectScore, { color: barColor }]}>{sub.averagePercentage}%</Text>
                </View>
                <View style={[styles.subjectBarBg, { backgroundColor: isDark ? '#334155' : '#E2E8F0' }]}>
                  <View style={[styles.subjectBarFill, { width: `${Math.max(pct, 3)}%`, backgroundColor: barColor }]} />
                </View>
              </View>
            </View>
          );
        })}
        {subjects.length === 0 && (
          <Text style={{ color: colors.textMuted, textAlign: 'center', paddingVertical: 16, fontSize: 13 }}>
            No subject data available yet
          </Text>
        )}
      </View>
    </View>
  );
};

export const StrengthsAndWeaknesses = ({ strength, weakness, strScore, weakScore }: any) => {
  const { colors, isDark } = useAppTheme();
  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;

  return (
    <View style={[styles.chartCard, { backgroundColor: cardBg, borderColor, borderWidth: 1, flex: 1 }]}>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Strengths & Focus Areas</Text>
      <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
        Highest and lowest performing subjects
      </Text>

      <View
        style={[
          styles.focusTile,
          {
            marginTop: 14,
            backgroundColor: isDark ? 'rgba(22, 163, 74, 0.1)' : '#F0FDF4',
            borderColor: isDark ? 'rgba(34, 197, 94, 0.3)' : '#BBF7D0',
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <AppIcon name="trendingUp" size={14} color={colors.success} />
          <Text style={{ fontSize: 11, color: colors.success, fontWeight: '700', letterSpacing: 0.4 }}>
            TOP STRENGTH
          </Text>
        </View>
        <View style={styles.swRow}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>{strength || 'N/A'}</Text>
          <View style={[styles.badge, { backgroundColor: colors.successBg }]}>
            <Text style={{ color: colors.successText, fontSize: 12, fontWeight: '700' }}>{strScore || 0}%</Text>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.focusTile,
          {
            marginTop: 10,
            backgroundColor: isDark ? 'rgba(239, 68, 68, 0.1)' : '#FEF2F2',
            borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#FECACA',
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <AppIcon name="alert" size={14} color={colors.error} />
          <Text style={{ fontSize: 11, color: colors.error, fontWeight: '700', letterSpacing: 0.4 }}>
            NEEDS IMPROVEMENT
          </Text>
        </View>
        <View style={styles.swRow}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>{weakness || 'N/A'}</Text>
          <View style={[styles.badge, { backgroundColor: colors.errorBg }]}>
            <Text style={{ color: colors.errorText, fontSize: 12, fontWeight: '700' }}>{weakScore || 0}%</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

export const AnswerDistribution = ({ dist }: any) => {
  const { colors, isDark } = useAppTheme();
  const data = [
    { label: 'Correct', value: dist?.correct || 0, color: colors.success },
    { label: 'Incorrect', value: dist?.incorrect || 0, color: colors.error },
    { label: 'Skipped', value: dist?.skipped || 0, color: colors.warning },
  ].filter((d) => d.value > 0);

  return (
    <View style={{ flex: 1, marginBottom: 16 }}>
      <TeacherPieChart
        title="Answer Breakdown"
        subtitle="Correct vs incorrect responses"
        data={data}
        centerLabel="Marks"
        isDark={isDark}
      />
    </View>
  );
};

export const RecentActivityList = ({ activity }: { activity: any[] }) => {
  const { colors, isDark } = useAppTheme();
  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;

  return (
    <View style={[styles.chartCard, { backgroundColor: cardBg, borderColor, borderWidth: 1, marginBottom: 24 }]}>
      <View style={styles.chartHeader}>
        <View>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Recent Quiz Attempts</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
            Latest submissions and accuracy
          </Text>
        </View>
        <View style={[styles.headerPill, { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.16)' : colors.secondaryLight }]}>
          <Text style={{ color: colors.secondary, fontSize: 11, fontWeight: '700' }}>
            {activity.length} Shown
          </Text>
        </View>
      </View>

      <View style={{ marginTop: 12 }}>
        {activity.map((item, i) => {
          const pct = Math.round(item.percentage ?? 0);
          const passed = pct >= 40;
          return (
            <View
              key={item.id || i}
              style={[
                styles.activityRow,
                {
                  borderBottomColor: borderColor,
                  borderBottomWidth: i === activity.length - 1 ? 0 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.activityIconBg,
                  { backgroundColor: passed ? (isDark ? 'rgba(34, 197, 94, 0.15)' : '#DCFCE7') : (isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEE2E2') },
                ]}
              >
                <AppIcon name={passed ? 'check' : 'alert'} size={16} color={passed ? colors.success : colors.error} />
              </View>

              <View style={styles.activityInfo}>
                <Text style={[styles.activityTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.studentName ? `${item.studentName} • ${item.quizTitle}` : item.quizTitle}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  {new Date(item.completedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  {item.timeSeconds ? ` • ${Math.round(item.timeSeconds)}s` : ''}
                </Text>
              </View>

              <View style={[styles.badge, { backgroundColor: passed ? colors.successBg : colors.errorBg }]}>
                <Text style={{ color: passed ? colors.successText : colors.errorText, fontSize: 12, fontWeight: '700' }}>
                  {pct}%
                </Text>
              </View>
            </View>
          );
        })}
        {activity.length === 0 && (
          <Text style={{ color: colors.textMuted, textAlign: 'center', paddingVertical: 16, fontSize: 13 }}>
            No recent activity for the selected filters
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 12 },
  headerTitle: { fontWeight: '800' },
  headerSub: { fontWeight: '500' },
  headerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  bellIcon: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
  notificationDot: { position: 'absolute', top: 9, right: 10, width: 7, height: 7, borderRadius: 4 },
  heroCard: { borderRadius: radii.xl, padding: 22, ...shadows.card, marginBottom: 16, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  heroIconBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressBarBg: { height: 7, backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 4, marginTop: 18, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#4ADE80', borderRadius: 4 },
  heroMetaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  heroMetaText: { color: '#DBEAFE', fontSize: 12, fontWeight: '600' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  statBox: { flex: 1, borderRadius: radii.lg, padding: 16, ...shadows.card },
  statIconBg: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  statLabel: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  statValue: { fontSize: 22, fontWeight: '800', marginBottom: 2 },
  statSub: { fontSize: 11, fontWeight: '700' },
  chartCard: { borderRadius: radii.lg, padding: 18, ...shadows.card, marginBottom: 16 },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  headerPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  subjectRow: { flexDirection: 'row', alignItems: 'center' },
  subjectIcon: { width: 38, height: 38, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  subjectInfo: { flex: 1 },
  subjectName: { fontSize: 13, fontWeight: '600', flex: 1, marginRight: 8 },
  subjectBarBg: { height: 7, borderRadius: 4, overflow: 'hidden' },
  subjectBarFill: { height: '100%', borderRadius: 4 },
  subjectScore: { fontSize: 13, fontWeight: '700' },
  focusTile: { padding: 12, borderRadius: radii.md, borderWidth: 1 },
  swRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  activityRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 12 },
  activityIconBg: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  activityInfo: { flex: 1 },
  activityTitle: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
});
