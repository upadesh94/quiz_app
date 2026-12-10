import React, { useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StudentPerformanceAnalytics, StudentRecord } from '../../types/models';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';
import { AppIcon } from '../common/AppIcon';
import { FadeInView } from '../common/Motion';
import { PerformanceLineChart } from '../charts/PerformanceLineChart';
import { SubjectBarChart } from '../charts/SubjectBarChart';
import { CategoryBarChart } from '../charts/CategoryBarChart';
import { TeacherPieChart } from '../charts/TeacherPieChart';
import { RecentActivityList, StrengthsAndWeaknesses } from '../student/DashboardComponents';

type Props = {
  student: StudentRecord;
  analytics: StudentPerformanceAnalytics | null;
  isLoading: boolean;
  subjectFilter: string;
  onChangeSubjectFilter: (subject: string) => void;
  subjectOptions: string[];
  onEditStudent?: (student: StudentRecord) => void;
  onClose: () => void;
};

export function StudentDetailAnalyticsPanel({
  student,
  analytics,
  isLoading,
  subjectFilter,
  onChangeSubjectFilter,
  subjectOptions,
  onEditStudent,
  onClose,
}: Props) {
  const { fontSize, isTablet, isDesktop } = useResponsive();
  const { colors, isDark } = useAppTheme();

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.94)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.22)' : colors.border;
  const isWide = isTablet || isDesktop;

  const initials = (student.fullName || student.username || 'S')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const infoItems = useMemo(
    () => [
      { label: 'Username', value: `@${student.username}` },
      { label: 'Class & Section', value: `Class ${student.classLevel}${student.section ? ` (${student.section})` : ''}` },
      { label: 'Roll Number', value: student.rollNumber || '-' },
      { label: 'Admission No.', value: student.admissionNumber || '-' },
      { label: 'Mobile Number', value: student.mobileNumber || '-' },
      { label: 'Date of Birth', value: student.dateOfBirth || '-' },
      { label: 'Gender', value: student.gender ? student.gender.charAt(0).toUpperCase() + student.gender.slice(1) : '-' },
      { label: 'Email', value: student.email || '-' },
      { label: 'Parent / Guardian', value: student.parentName || '-' },
      { label: 'Parent Mobile', value: student.parentMobileNumber || '-' },
      { label: 'Address', value: student.address || '-' },
    ],
    [student]
  );

  const monthlyLinePoints = useMemo(
    () =>
      (analytics?.monthlyPerformance ?? []).map((m) => ({
        label: m.label,
        percentage: m.averagePercentage,
      })),
    [analytics?.monthlyPerformance]
  );

  const monthlyBarPoints = useMemo(
    () =>
      (analytics?.monthlyPerformance ?? []).map((m) => ({
        label: `${m.label} (${m.attempts})`,
        value: m.averagePercentage,
      })),
    [analytics?.monthlyPerformance]
  );

  const improvementDelta = analytics?.improvementDelta ?? 0;

  return (
    <FadeInView duration={220} slideY={8} style={{ gap: 16, marginBottom: 20 }}>
      {/* Complete Student Profile & Contact Info Card */}
      <View style={[styles.panelCard, { backgroundColor: cardBg, borderColor: colors.primary, borderWidth: 1.5 }]}>
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <View style={[styles.avatar, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.22)' : colors.primaryLight }]}>
              <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 16 }}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <Text style={{ color: colors.textPrimary, fontSize: fontSize.xl, fontWeight: '800' }}>
                  {student.fullName}
                </Text>
                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: student.isActive ? colors.successBg : colors.errorBg },
                  ]}
                >
                  <Text
                    style={{
                      color: student.isActive ? colors.successText : colors.errorText,
                      fontSize: 11,
                      fontWeight: '700',
                    }}
                  >
                    {student.isActive ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }}>
                @{student.username} • Class {student.classLevel}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {onEditStudent ? (
              <Pressable
                onPress={() => onEditStudent(student)}
                style={[styles.iconActionBtn, { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.16)' : colors.secondaryLight, borderColor: colors.secondary }]}
              >
                <AppIcon name="edit" size={14} color={colors.secondary} />
                <Text style={{ color: colors.secondary, fontWeight: '700', fontSize: 12 }}>Edit</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1E293B' : '#F1F5F9', borderColor }]}
              accessibilityLabel="Close student analysis"
            >
              <AppIcon name="x" size={16} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Full Info Grid */}
        <View style={[styles.infoGrid, { borderTopColor: borderColor }]}>
          {infoItems.map((item) => (
            <View
              key={item.label}
              style={[
                styles.infoCell,
                {
                  backgroundColor: isDark ? 'rgba(15, 23, 42, 0.55)' : '#F8FAFC',
                  borderColor,
                  minWidth: isDesktop ? '23%' : isTablet ? '30%' : '46%',
                },
              ]}
            >
              <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '600' }}>{item.label}</Text>
              <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '700', marginTop: 3 }} numberOfLines={2}>
                {item.value}
              </Text>
            </View>
          ))}
        </View>

        {/* Subject Filter inside Student Detail */}
        <View style={{ marginTop: 14 }}>
          <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>
            Filter Charts by Subject
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {['all', ...subjectOptions].map((subj) => {
              const active = subjectFilter === subj;
              return (
                <Pressable
                  key={subj}
                  onPress={() => onChangeSubjectFilter(subj)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primary : isDark ? '#0F172A' : '#F8FAFC',
                      borderColor: active ? colors.primary : borderColor,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontSize: 12, fontWeight: active ? '700' : '600' }}>
                    {subj === 'all' ? 'All Subjects' : subj}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>

      {isLoading ? (
        <View style={[styles.panelCard, { backgroundColor: cardBg, borderColor, alignItems: 'center', paddingVertical: 36 }]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ color: colors.textSecondary, marginTop: 10, fontSize: 13 }}>
            Loading charts & performance history for {student.fullName}...
          </Text>
        </View>
      ) : analytics ? (
        <View style={{ gap: 16 }}>
          {/* KPI Summary Cards */}
          <View style={styles.kpiGrid}>
            {[
              { label: 'Average Score', value: `${analytics.averageScore}%`, color: colors.primary },
              { label: 'Total Attempts', value: `${analytics.attemptsCount}`, color: colors.secondary },
              { label: 'Pass Rate', value: `${analytics.passRate}%`, color: colors.success },
              {
                label: 'Improvement',
                value: `${improvementDelta >= 0 ? '+' : ''}${improvementDelta}%`,
                color: improvementDelta >= 0 ? colors.success : colors.error,
              },
              { label: 'Avg Time', value: `${analytics.averageTimeSeconds}s`, color: colors.info },
              { label: 'Active Streak', value: `${analytics.currentStreak}d`, color: colors.warning },
            ].map((kpi) => (
              <View
                key={kpi.label}
                style={[
                  styles.kpiCard,
                  {
                    backgroundColor: cardBg,
                    borderColor,
                    minWidth: isDesktop ? '15%' : isTablet ? '30%' : '46%',
                  },
                ]}
              >
                <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '600' }}>{kpi.label}</Text>
                <Text style={{ color: kpi.color, fontSize: 20, fontWeight: '800', marginTop: 4 }}>{kpi.value}</Text>
              </View>
            ))}
          </View>

          {/* Row 1: Improvement Chart + Monthly Trend Chart */}
          <View style={{ flexDirection: isWide ? 'row' : 'column', gap: 16 }}>
            <View style={{ flex: 1 }}>
              <PerformanceLineChart
                data={analytics.trend}
                title="Improvement Chart"
                subtitle={`Score progression across attempts (${improvementDelta >= 0 ? '+' : ''}${improvementDelta}% overall change)`}
                isDark={isDark}
              />
            </View>
            <View style={{ flex: 1 }}>
              <PerformanceLineChart
                data={monthlyLinePoints}
                title="Monthly Progress Trend"
                subtitle="Average monthly score across quiz months"
                isDark={isDark}
              />
            </View>
          </View>

          {/* Row 2: Subject Distribution Pie + Pass/Fail Pie + Monthly Comparison Bars */}
          <View style={{ flexDirection: isDesktop ? 'row' : 'column', gap: 16 }}>
            <View style={{ flex: 1 }}>
              <TeacherPieChart
                title="Subject Distribution"
                subtitle="Attempts distributed by subject"
                data={analytics.subjectDistribution ?? []}
                centerLabel="Quizzes"
                isDark={isDark}
              />
            </View>
            <View style={{ flex: 1 }}>
              <TeacherPieChart
                title="Pass vs Fail Ratio"
                subtitle="Outcome across attempted quizzes"
                data={analytics.passFailPie ?? []}
                centerLabel="Results"
                isDark={isDark}
              />
            </View>
            <View style={{ flex: 1.2 }}>
              <CategoryBarChart
                title="Month-wise Average Score"
                subtitle="Average % and attempt count per month"
                data={monthlyBarPoints}
                isDark={isDark}
              />
            </View>
          </View>

          {/* Row 3: Subject-wise Mastery + Strengths & Weaknesses */}
          <View style={{ flexDirection: isWide ? 'row' : 'column', gap: 16 }}>
            <View style={{ flex: 1.2 }}>
              <SubjectBarChart
                data={analytics.subjectAnalytics}
                title="Subject-wise Performance"
                subtitle="Mastery level across attempted subjects"
                isDark={isDark}
              />
            </View>
            <View style={{ flex: 1 }}>
              <StrengthsAndWeaknesses
                strength={analytics.strongestSubject}
                strScore={analytics.subjectAnalytics.find((s) => s.subject === analytics.strongestSubject)?.averagePercentage}
                weakness={analytics.weakestSubject}
                weakScore={analytics.subjectAnalytics.find((s) => s.subject === analytics.weakestSubject)?.averagePercentage}
              />
            </View>
          </View>

          {/* Row 4: Recent Quiz Attempts */}
          <RecentActivityList activity={analytics.recentActivity} />
        </View>
      ) : null}
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  panelCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  iconActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  infoCell: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 10,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 14,
    ...shadows.card,
  },
});
