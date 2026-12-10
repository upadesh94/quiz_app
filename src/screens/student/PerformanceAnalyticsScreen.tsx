import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PerformanceLineChart } from '../../components/charts/PerformanceLineChart';
import { SubjectBarChart } from '../../components/charts/SubjectBarChart';
import { CategoryBarChart } from '../../components/charts/CategoryBarChart';
import { TeacherPieChart } from '../../components/charts/TeacherPieChart';
import { AppIcon } from '../../components/common/AppIcon';
import { CalendarDatePicker } from '../../components/common/CalendarDatePicker';
import { CustomInput } from '../../components/common/CustomInput';
import { FadeInView } from '../../components/common/Motion';
import { RecentActivityList, StrengthsAndWeaknesses } from '../../components/student/DashboardComponents';
import { useAppSelector } from '../../hooks/useAppSelector';
import { PerformanceService } from '../../services/analytics/PerformanceService';
import { getSubjectsForClass } from '../../services/utils/Constants';
import { StudentPerformanceAnalytics } from '../../types/models';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';

type DatePreset = 'all' | '7d' | '30d' | 'custom';

function toIsoDateOnly(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function PerformanceAnalyticsScreen() {
  const { fontSize, spacing, containerPadding, isTablet, isDesktop } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const user = useAppSelector((state) => state.auth.user);

  const [analytics, setAnalytics] = useState<StudentPerformanceAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedQuizId, setSelectedQuizId] = useState('all');
  const [resultFilter, setResultFilter] = useState<'all' | 'passed' | 'failed'>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const studentClassLevel = user?.classLevel ?? 8;
  const subjectOptions = useMemo(() => getSubjectsForClass(studentClassLevel), [studentClassLevel]);

  const applyDatePreset = (preset: DatePreset) => {
    setDatePreset(preset);
    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
      return;
    }
    if (preset === 'custom') return;

    const now = new Date();
    const start = new Date();
    start.setDate(now.getDate() - (preset === '7d' ? 7 : 30));
    setStartDate(toIsoDateOnly(start));
    setEndDate(toIsoDateOnly(now));
  };

  useEffect(() => {
    const loadAnalytics = async () => {
      setIsLoading(true);
      if (!user?.id) {
        setAnalytics(null);
        setIsLoading(false);
        return;
      }

      try {
        const response = await PerformanceService.getStudentPerformance(user.id, {
          classLevel: studentClassLevel,
          subject: selectedSubject === 'all' ? undefined : selectedSubject,
          quizId: selectedQuizId === 'all' ? undefined : selectedQuizId,
          resultType: resultFilter,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        });
        setAnalytics(response);
      } finally {
        setIsLoading(false);
      }
    };

    loadAnalytics();
  }, [user?.id, studentClassLevel, selectedSubject, selectedQuizId, resultFilter, startDate, endDate]);

  useEffect(() => {
    const isValidSubject = selectedSubject === 'all' || subjectOptions.some((subject) => subject === selectedSubject);
    if (!isValidSubject) setSelectedSubject('all');
  }, [selectedSubject, subjectOptions]);

  const hasActiveFilters =
    selectedSubject !== 'all' ||
    selectedQuizId !== 'all' ||
    resultFilter !== 'all' ||
    startDate !== '' ||
    endDate !== '';

  const resetFilters = () => {
    setSelectedSubject('all');
    setSelectedQuizId('all');
    setResultFilter('all');
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
  };

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;
  const maxContainerWidth = isDesktop ? 1140 : isTablet ? 860 : '100%';

  const answerPieData = useMemo(() => {
    if (!analytics) return [];
    return [
      { label: 'Correct', value: analytics.answerDistribution.correct, color: colors.success },
      { label: 'Incorrect', value: analytics.answerDistribution.incorrect, color: colors.error },
      { label: 'Skipped', value: analytics.answerDistribution.skipped, color: colors.warning },
    ].filter((d) => d.value > 0);
  }, [analytics, colors]);

  const quizBreakdownBars = useMemo(() => {
    if (!analytics?.recentActivity) return [];
    return analytics.recentActivity.slice(0, 6).map((item) => ({
      label: item.quizTitle.length > 14 ? `${item.quizTitle.slice(0, 12)}..` : item.quizTitle,
      value: Math.round(item.percentage),
    }));
  }, [analytics]);

  const quizSelectOptions = useMemo(
    () => [
      { label: 'All Quizzes', value: 'all' },
      ...(analytics?.quizOptions ?? []).map((q) => ({ label: q.title, value: q.id })),
    ],
    [analytics?.quizOptions]
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: isDark ? '#160629' : colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={{
          paddingHorizontal: containerPadding,
          paddingVertical: 18,
          maxWidth: maxContainerWidth,
          alignSelf: 'center',
          width: '100%',
          gap: 16,
        }}
      >
        {/* Modern Header Banner */}
        <View style={[styles.headerCard, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.headerRow}>
            <View style={[styles.headerIconBox, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.16)' : colors.primaryLight }]}>
              <AppIcon name="chart" size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.textPrimary, fontSize: fontSize['2xl'] }]}>
                Performance Analytics
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
                Class {studentClassLevel} • Filter by subject, quiz, outcome, or date range
              </Text>
            </View>
          </View>
        </View>

        {/* Responsive Filter Panel */}
        <View style={[styles.filterCard, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.filterHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AppIcon name="filter" size={16} color={colors.primary} />
              <Text style={{ color: colors.textPrimary, fontSize: fontSize.base, fontWeight: '700' }}>
                Analytics Filters
              </Text>
            </View>
            {hasActiveFilters ? (
              <Pressable
                onPress={resetFilters}
                style={[styles.clearBtn, { backgroundColor: colors.errorBg, borderColor: colors.error }]}
              >
                <AppIcon name="x" size={12} color={colors.errorText} />
                <Text style={{ color: colors.errorText, fontSize: 12, fontWeight: '700' }}>Reset</Text>
              </Pressable>
            ) : null}
          </View>

          {/* Subject Pills */}
          <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Subject</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {['all', ...subjectOptions].map((subject) => {
              const active = selectedSubject === subject;
              return (
                <Pressable
                  key={subject}
                  onPress={() => setSelectedSubject(subject)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primary : isDark ? '#0f172a' : '#F8FAFC',
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontSize: 12, fontWeight: active ? '700' : '600' }}>
                    {subject === 'all' ? 'All Subjects' : subject}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Outcome + Date Presets Row */}
          <View style={{ flexDirection: isTablet || isDesktop ? 'row' : 'column', gap: 14, marginTop: 14 }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Result Outcome</Text>
              <View style={styles.chipRow}>
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'passed', label: 'Passed' },
                    { key: 'failed', label: 'Needs Review' },
                  ] as const
                ).map((opt) => {
                  const active = resultFilter === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setResultFilter(opt.key)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.secondary : isDark ? '#0f172a' : '#F8FAFC',
                          borderColor: active ? colors.secondary : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontSize: 12, fontWeight: active ? '700' : '600' }}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Time Period</Text>
              <View style={styles.chipRow}>
                {(
                  [
                    { key: 'all', label: 'All Time' },
                    { key: '7d', label: '7 Days' },
                    { key: '30d', label: '30 Days' },
                    { key: 'custom', label: 'Custom' },
                  ] as const
                ).map((opt) => {
                  const active = datePreset === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => applyDatePreset(opt.key)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primary : isDark ? '#0f172a' : '#F8FAFC',
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontSize: 12, fontWeight: active ? '700' : '600' }}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* Quiz Select + Calendar Date Pickers */}
          <View style={{ flexDirection: isTablet || isDesktop ? 'row' : 'column', gap: 12, marginTop: 14 }}>
            <View style={{ flex: 1 }}>
              <CustomInput
                label="Filter by Quiz"
                type="select"
                value={selectedQuizId}
                onChangeText={setSelectedQuizId}
                placeholder="All Quizzes"
                options={quizSelectOptions}
                style={{ marginBottom: 0 }}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Start Date</Text>
              <CalendarDatePicker
                value={startDate}
                onChange={(d) => {
                  setDatePreset('custom');
                  setStartDate(d);
                }}
                placeholder="From date"
                maxDate={new Date()}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>End Date</Text>
              <CalendarDatePicker
                value={endDate}
                onChange={(d) => {
                  setDatePreset('custom');
                  setEndDate(d);
                }}
                placeholder="To date"
                maxDate={new Date()}
              />
            </View>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{ color: colors.textSecondary, marginTop: 10, fontSize: fontSize.sm }}>
              Calculating performance metrics...
            </Text>
          </View>
        ) : analytics ? (
          <FadeInView duration={220} slideY={8} style={{ gap: 16 }}>
            {/* Responsive KPI Summary Cards */}
            <View style={styles.kpiGrid}>
              {[
                { label: 'Average Score', value: `${analytics.averageScore}%`, accent: colors.primary },
                { label: 'Attempts', value: `${analytics.attemptsCount}`, accent: colors.secondary },
                { label: 'Pass Rate', value: `${analytics.passRate}%`, accent: colors.success },
                {
                  label: 'Trend Delta',
                  value: `${analytics.improvementDelta >= 0 ? '+' : ''}${analytics.improvementDelta}%`,
                  accent: analytics.improvementDelta >= 0 ? colors.success : colors.error,
                },
                { label: 'Best Subject', value: analytics.strongestSubject || '-', accent: colors.primary },
                { label: 'Avg Time', value: `${analytics.averageTimeSeconds}s`, accent: colors.warning },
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
                  <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '600' }}>{kpi.label}</Text>
                  <Text style={{ color: kpi.accent, fontSize: 20, fontWeight: '800', marginTop: 6 }} numberOfLines={1}>
                    {kpi.value}
                  </Text>
                </View>
              ))}
            </View>

            {/* Charts Row 1: Trend + Answer Donut */}
            <View style={{ flexDirection: isTablet || isDesktop ? 'row' : 'column', gap: 16 }}>
              <View style={{ flex: isTablet || isDesktop ? 1.7 : undefined }}>
                <PerformanceLineChart data={analytics.trend} isDark={isDark} />
              </View>
              <View style={{ flex: isTablet || isDesktop ? 1 : undefined }}>
                <TeacherPieChart
                  title="Answer Distribution"
                  subtitle="Overall response accuracy"
                  data={answerPieData}
                  centerLabel="Marks"
                  isDark={isDark}
                />
              </View>
            </View>

            {/* Charts Row 2: Subject Mastery + Quiz Scores Comparison */}
            <View style={{ flexDirection: isTablet || isDesktop ? 'row' : 'column', gap: 16 }}>
              <View style={{ flex: 1 }}>
                <SubjectBarChart data={analytics.subjectAnalytics} isDark={isDark} />
              </View>
              <View style={{ flex: 1 }}>
                <CategoryBarChart
                  title="Recent Quiz Scores"
                  subtitle="Latest attempt scores side-by-side"
                  data={quizBreakdownBars}
                  isDark={isDark}
                />
              </View>
            </View>

            {/* Strengths & Recent Activity */}
            <View style={{ flexDirection: isTablet || isDesktop ? 'row' : 'column', gap: 16 }}>
              <View style={{ flex: 1 }}>
                <StrengthsAndWeaknesses
                  strength={analytics.strongestSubject}
                  strScore={analytics.subjectAnalytics.find((s) => s.subject === analytics.strongestSubject)?.averagePercentage}
                  weakness={analytics.weakestSubject}
                  weakScore={analytics.subjectAnalytics.find((s) => s.subject === analytics.weakestSubject)?.averagePercentage}
                />
              </View>
              <View style={{ flex: 1.5 }}>
                <RecentActivityList activity={analytics.recentActivity} />
              </View>
            </View>
          </FadeInView>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { flexGrow: 1, paddingBottom: 32 },
  headerCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontWeight: '800' },
  filterCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
  },
  loaderBox: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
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
