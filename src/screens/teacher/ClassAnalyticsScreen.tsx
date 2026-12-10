import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppSelector } from '../../hooks/useAppSelector';
import { PerformanceService } from '../../services/analytics/PerformanceService';
import { StudentService } from '../../services/teacher/StudentService';
import { getSubjectsForClass } from '../../services/utils/Constants';
import { StudentPerformanceAnalytics, StudentRecord, TeacherAdvancedAnalytics } from '../../types/models';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, shadows, radii } from '../../utils/theme';
import {
  TeacherStatsGrid,
  PerformanceTrendCard,
  AnswerDistributionDonut,
  WeakAreasList,
  StudentLeaderboardCard,
  InsightsPlaceholder,
} from '../../components/teacher/TeacherDashboardComponents';
import { SubjectPerformanceList, RecentActivityList } from '../../components/student/DashboardComponents';
import { CategoryBarChart } from '../../components/charts/CategoryBarChart';
import { TeacherPieChart } from '../../components/charts/TeacherPieChart';
import { CustomInput } from '../../components/common/CustomInput';
import { CalendarDatePicker } from '../../components/common/CalendarDatePicker';
import { AppIcon } from '../../components/common/AppIcon';
import { FadeInView } from '../../components/common/Motion';
import { StudentDetailAnalyticsPanel } from '../../components/teacher/StudentDetailAnalyticsPanel';

type DatePreset = 'all' | '7d' | '30d' | 'custom';

function toIsoDateOnly(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ClassAnalyticsScreen() {
  const user = useAppSelector((state) => state.auth.user);
  const { fontSize, containerPadding, isTablet, isDesktop } = useResponsive();
  const { colors, isDark } = useAppTheme();

  const [analytics, setAnalytics] = useState<TeacherAdvancedAnalytics | null>(null);
  const [allStudents, setAllStudents] = useState<StudentRecord[]>([]);
  const [selectedStudentAnalytics, setSelectedStudentAnalytics] = useState<StudentPerformanceAnalytics | null>(null);
  const [isStudentDetailLoading, setIsStudentDetailLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState<'all' | '8' | '9' | '10'>('all');
  const [selectedStudent, setSelectedStudent] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedQuizId, setSelectedQuizId] = useState('all');
  const [resultFilter, setResultFilter] = useState<'all' | 'passed' | 'failed'>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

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
      if (!user?.id) {
        setAnalytics(null);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const response = await PerformanceService.getTeacherAdvancedAnalytics(user.id, {
          classLevel: selectedClass === 'all' ? undefined : (Number(selectedClass) as 8 | 9 | 10),
          studentId: selectedStudent === 'all' ? undefined : selectedStudent,
          subject: selectedSubject === 'all' ? undefined : selectedSubject,
          quizId: selectedQuizId === 'all' ? undefined : selectedQuizId,
          resultType: resultFilter,
          searchQuery: searchQuery.trim() || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        });
        setAnalytics(response);
      } finally {
        setIsLoading(false);
      }
    };

    loadAnalytics();
  }, [user?.id, selectedClass, selectedStudent, selectedSubject, selectedQuizId, resultFilter, searchQuery, startDate, endDate]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedClass !== 'all' ||
    selectedStudent !== 'all' ||
    selectedSubject !== 'all' ||
    selectedQuizId !== 'all' ||
    resultFilter !== 'all' ||
    startDate !== '' ||
    endDate !== '';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedClass('all');
    setSelectedStudent('all');
    setSelectedSubject('all');
    setSelectedQuizId('all');
    setResultFilter('all');
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
  };

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;
  const maxContainerWidth = isDesktop ? 1180 : isTablet ? 880 : '100%';

  useEffect(() => {
    StudentService.getStudentsByClass().then(setAllStudents).catch(() => {});
  }, []);

  useEffect(() => {
    const loadSelectedStudentDetail = async () => {
      if (selectedStudent === 'all') {
        setSelectedStudentAnalytics(null);
        return;
      }
      setIsStudentDetailLoading(true);
      try {
        const res = await PerformanceService.getStudentPerformance(selectedStudent, {
          subject: selectedSubject === 'all' ? undefined : selectedSubject,
          quizId: selectedQuizId === 'all' ? undefined : selectedQuizId,
          resultType: resultFilter,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        });
        setSelectedStudentAnalytics(res);
      } finally {
        setIsStudentDetailLoading(false);
      }
    };

    loadSelectedStudentDetail();
  }, [selectedStudent, selectedSubject, selectedQuizId, resultFilter, startDate, endDate]);

  const matchedStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allStudents
      .filter((stu) => {
        if (selectedClass !== 'all' && String(stu.classLevel) !== selectedClass) return false;
        return (
          stu.fullName.toLowerCase().includes(q) ||
          stu.username.toLowerCase().includes(q) ||
          (stu.rollNumber ?? '').toLowerCase().includes(q) ||
          (stu.mobileNumber ?? '').toLowerCase().includes(q)
        );
      })
      .slice(0, 8);
  }, [allStudents, searchQuery, selectedClass]);

  const focusedStudentRecord = useMemo(() => {
    if (selectedStudent === 'all') return null;
    const found = allStudents.find((s) => s.id === selectedStudent);
    if (found) return found;
    const opt = analytics?.studentOptions?.find((s) => s.id === selectedStudent);
    if (!opt) return null;
    return {
      id: opt.id,
      username: opt.id,
      fullName: opt.name,
      classLevel: (selectedClass === 'all' ? 10 : Number(selectedClass)) as 8 | 9 | 10,
      isActive: true,
      role: 'student' as const,
    };
  }, [selectedStudent, allStudents, analytics?.studentOptions, selectedClass]);

  const studentSelectOptions = useMemo(() => {
    const merged = new Map<string, string>();
    allStudents.forEach((s) => merged.set(s.id, `${s.fullName} (Class ${s.classLevel})`));
    (analytics?.studentOptions ?? []).forEach((s) => {
      if (!merged.has(s.id)) merged.set(s.id, s.name);
    });
    return [
      { label: 'All Students', value: 'all' },
      ...Array.from(merged.entries()).map(([id, name]) => ({ label: name, value: id })),
    ];
  }, [allStudents, analytics?.studentOptions]);

  const subjectSelectOptions = useMemo(
    () => [
      { label: 'All Subjects', value: 'all' },
      ...(analytics?.subjectOptions ?? []).map((s) => ({ label: s, value: s })),
    ],
    [analytics?.subjectOptions]
  );

  const quizSelectOptions = useMemo(
    () => [
      { label: 'All Quizzes', value: 'all' },
      ...(analytics?.quizOptions ?? []).map((q) => ({ label: q.title, value: q.id })),
    ],
    [analytics?.quizOptions]
  );

  const initials = (user?.fullName || 'Teacher')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={[styles.page, { backgroundColor: isDark ? '#160629' : colors.background }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.container,
            {
              paddingHorizontal: containerPadding,
              maxWidth: maxContainerWidth,
              alignSelf: 'center',
              width: '100%',
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 220 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <View style={[styles.headerIconBox, { backgroundColor: colors.primary }]}>
                  <AppIcon name="chart" size={18} color="#FFFFFF" />
                </View>
                <Text style={{ color: colors.textPrimary, fontSize: fontSize['2xl'], fontWeight: '800' }}>
                  Class & Student Analytics
                </Text>
              </View>
              <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm }}>
                Filter by class, student, subject, outcome, or date range to inspect performance
              </Text>
            </View>

            <View style={[styles.teacherBadge, { backgroundColor: cardBg, borderColor }]}>
              <View style={[styles.avatarCircle, { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.25)' : '#E0E7FF' }]}>
                <Text style={{ color: colors.secondary, fontWeight: '800', fontSize: 12 }}>{initials}</Text>
              </View>
              <View>
                <Text style={{ fontWeight: '700', color: colors.textPrimary, fontSize: 13 }} numberOfLines={1}>
                  {user?.fullName || 'Teacher'}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  {selectedClass === 'all' ? 'All Classes' : `Class ${selectedClass}`}
                </Text>
              </View>
            </View>
          </View>

          {/* Search & Filter Panel */}
          <View style={[styles.filterPanel, { backgroundColor: cardBg, borderColor }]}>
            <View style={styles.filterHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AppIcon name="filter" size={16} color={colors.primary} />
                <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: fontSize.base }}>
                  Filters & Search
                </Text>
              </View>
              {hasActiveFilters ? (
                <Pressable
                  onPress={resetFilters}
                  style={[styles.clearBtn, { backgroundColor: colors.errorBg, borderColor: colors.error }]}
                >
                  <AppIcon name="x" size={12} color={colors.errorText} />
                  <Text style={{ color: colors.errorText, fontWeight: '700', fontSize: 12 }}>Clear All</Text>
                </Pressable>
              ) : null}
            </View>

            <CustomInput
              label="Search Student, Quiz, or Subject"
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Type student name, roll no, quiz title, or subject..."
            />

            {searchQuery.trim().length > 0 && matchedStudents.length > 0 && (
              <View style={{ marginBottom: 14 }}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  Matching Students ({matchedStudents.length}) — tap to view full profile & charts:
                </Text>
                <View style={styles.chipRow}>
                  {matchedStudents.map((stu) => {
                    const active = selectedStudent === stu.id;
                    return (
                      <Pressable
                        key={`search-stu-${stu.id}`}
                        onPress={() => setSelectedStudent(stu.id)}
                        style={[
                          styles.chip,
                          {
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            backgroundColor: active ? colors.primary : isDark ? '#0F172A' : '#F8FAFC',
                            borderColor: active ? colors.primary : borderColor,
                          },
                        ]}
                      >
                        <AppIcon name="user" size={12} color={active ? '#FFFFFF' : colors.primary} />
                        <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '700', fontSize: 12 }}>
                          {stu.fullName} • Class {stu.classLevel}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Class + Outcome + Time Presets */}
            <View style={{ flexDirection: isDesktop ? 'row' : 'column', gap: 14, marginBottom: 14 }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Class Level</Text>
                <View style={styles.chipRow}>
                  {(['all', '8', '9', '10'] as const).map((cls) => {
                    const isSelected = selectedClass === cls;
                    return (
                      <Pressable
                        key={cls}
                        onPress={() => setSelectedClass(cls)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSelected ? colors.primary : isDark ? '#0F172A' : '#F8FAFC',
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text style={{ color: isSelected ? '#FFFFFF' : colors.textPrimary, fontWeight: isSelected ? '700' : '600', fontSize: 12 }}>
                          {cls === 'all' ? 'All Classes' : `Class ${cls}`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Outcome</Text>
                <View style={styles.chipRow}>
                  {(
                    [
                      { key: 'all', label: 'All' },
                      { key: 'passed', label: 'Passed' },
                      { key: 'failed', label: 'Failed' },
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
                            backgroundColor: active ? colors.secondary : isDark ? '#0F172A' : '#F8FAFC',
                            borderColor: active ? colors.secondary : colors.border,
                          },
                        ]}
                      >
                        <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: active ? '700' : '600', fontSize: 12 }}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Time Period</Text>
                <View style={styles.chipRow}>
                  {(
                    [
                      { key: 'all', label: 'All Time' },
                      { key: '7d', label: '7D' },
                      { key: '30d', label: '30D' },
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
                            backgroundColor: active ? colors.primary : isDark ? '#0F172A' : '#F8FAFC',
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: active ? '700' : '600', fontSize: 12 }}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Cross-platform Dropdown Selectors */}
            <View style={{ flexDirection: isTablet || isDesktop ? 'row' : 'column', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <CustomInput
                  label="Student"
                  type="select"
                  value={selectedStudent}
                  onChangeText={setSelectedStudent}
                  placeholder="All Students"
                  options={studentSelectOptions}
                  style={{ marginBottom: 0 }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <CustomInput
                  label="Subject"
                  type="select"
                  value={selectedSubject}
                  onChangeText={setSelectedSubject}
                  placeholder="All Subjects"
                  options={subjectSelectOptions}
                  style={{ marginBottom: 0 }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <CustomInput
                  label="Quiz Title"
                  type="select"
                  value={selectedQuizId}
                  onChangeText={setSelectedQuizId}
                  placeholder="All Quizzes"
                  options={quizSelectOptions}
                  style={{ marginBottom: 0 }}
                />
              </View>
            </View>

            {/* Calendar Date Range */}
            <View style={{ flexDirection: isTablet || isDesktop ? 'row' : 'column', gap: 12, marginTop: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Start Date</Text>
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
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>End Date</Text>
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

          {/* Active Filter Summary Banner */}
          {hasActiveFilters && analytics ? (
            <View
              style={[
                styles.activeBanner,
                {
                  backgroundColor: isDark ? 'rgba(59, 130, 246, 0.14)' : colors.primaryLight,
                  borderColor: isDark ? 'rgba(59, 130, 246, 0.35)' : '#BFDBFE',
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <AppIcon name="sliders" size={15} color={colors.primary} />
                <Text style={{ color: isDark ? '#DBEAFE' : '#1E40AF', fontWeight: '700', fontSize: fontSize.sm }}>
                  Showing {analytics.filteredAttempts} matching {analytics.filteredAttempts === 1 ? 'attempt' : 'attempts'}
                </Text>
              </View>
              <Text style={{ color: colors.success, fontWeight: '800', fontSize: fontSize.sm }}>
                Avg: {analytics.averageScore}%
              </Text>
            </View>
          ) : null}

          {focusedStudentRecord ? (
            <StudentDetailAnalyticsPanel
              student={focusedStudentRecord}
              analytics={selectedStudentAnalytics}
              isLoading={isStudentDetailLoading}
              subjectFilter={selectedSubject}
              onChangeSubjectFilter={setSelectedSubject}
              subjectOptions={Array.from(getSubjectsForClass(focusedStudentRecord.classLevel))}
              onClose={() => setSelectedStudent('all')}
            />
          ) : null}

          {isLoading ? (
            <View style={{ padding: 48, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={{ marginTop: 12, color: colors.textSecondary }}>Loading class analytics...</Text>
            </View>
          ) : analytics ? (
            <FadeInView duration={240} slideY={8} style={{ gap: 16 }}>
              <TeacherStatsGrid analytics={analytics} />

              {/* Trend + Pass/Fail + Answer Breakdown */}
              <View style={{ flexDirection: isDesktop ? 'row' : 'column', gap: 16 }}>
                <View style={{ flex: isDesktop ? 1.8 : undefined }}>
                  <PerformanceTrendCard data={analytics.trend} />
                </View>
                <View style={{ flex: 1, flexDirection: isTablet && !isDesktop ? 'row' : 'column', gap: 16 }}>
                  <View style={{ flex: 1 }}>
                    <TeacherPieChart
                      title="Pass vs Fail Ratio"
                      subtitle="Quiz completion outcomes"
                      data={analytics.passFailPie}
                      centerLabel="Attempts"
                      isDark={isDark}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AnswerDistributionDonut dist={analytics.answerDistribution} />
                  </View>
                </View>
              </View>

              {/* Class Comparison + Subject Distribution + Subject Mastery */}
              <View style={{ flexDirection: isDesktop ? 'row' : 'column', gap: 16 }}>
                <View style={{ flex: 1 }}>
                  <CategoryBarChart
                    title="Class-wise Average"
                    subtitle="Average score comparison across classes"
                    data={analytics.classPerformance}
                    isDark={isDark}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <TeacherPieChart
                    title="Subject Distribution"
                    subtitle="Quiz attempts across subjects"
                    data={analytics.subjectDistribution}
                    centerLabel="Attempts"
                    isDark={isDark}
                  />
                </View>
                <View style={{ flex: 1.2 }}>
                  <SubjectPerformanceList subjects={analytics.subjectAnalytics} />
                </View>
              </View>

              {/* Student Leaderboard & Weak Areas */}
              <View style={{ flexDirection: isTablet || isDesktop ? 'row' : 'column', gap: 16 }}>
                <View style={{ flex: 1.2 }}>
                  <StudentLeaderboardCard
                    topPerformers={analytics.topPerformers}
                    weakStudents={analytics.weakStudents}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <WeakAreasList weakSubjects={analytics.subjectAnalytics} />
                </View>
              </View>

              <InsightsPlaceholder analytics={analytics} />

              <RecentActivityList activity={analytics.rawAttempts.slice(0, 10)} />
            </FadeInView>
          ) : (
            <Text style={{ color: colors.textMuted, textAlign: 'center', marginTop: 40 }}>
              No data available for the selected filters.
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  scroll: { flex: 1 },
  container: { paddingTop: 20 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
    marginBottom: 18,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  teacherBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    paddingRight: 14,
    borderRadius: radii.pill,
    borderWidth: 1,
    gap: 10,
    ...shadows.card,
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterPanel: {
    borderRadius: radii.lg,
    padding: 18,
    borderWidth: 1,
    marginBottom: 16,
    ...shadows.card,
  },
  filterHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
  activeBanner: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
});
