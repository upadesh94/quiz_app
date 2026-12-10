import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';
import { useAppSelector } from '../../hooks/useAppSelector';
import { PerformanceService } from '../../services/analytics/PerformanceService';
import { QuizService } from '../../services/quiz/QuizService';
import { getCollection, where } from '../../firebase/firestore';
import { Quiz, StudentPerformanceAnalytics } from '../../types/models';
import { FadeInView } from '../../components/common/Motion';
import { AppIcon } from '../../components/common/AppIcon';
import { DashboardHeader, SubjectPerformanceList } from '../../components/student/DashboardComponents';
import { NotificationService } from '../../services/notifications/NotificationService';

type Props = NativeStackScreenProps<RootStackParamList, 'StudentDashboard'>;

export function StudentDashboard({ navigation }: Props) {
  const { containerPadding, isTablet, isDesktop, fontSize } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const user = useAppSelector((state) => state.auth.user);

  const [analytics, setAnalytics] = useState<StudentPerformanceAnalytics | null>(null);
  const [unattemptedQuizzes, setUnattemptedQuizzes] = useState<Quiz[]>([]);
  const [totalClassQuizzes, setTotalClassQuizzes] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const studentClassLevel = user?.classLevel ?? 8;

  const loadHomeData = useCallback(async () => {
    if (!user?.id) {
      setAnalytics(null);
      setUnattemptedQuizzes([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const [perf, allQuizzes, userAttempts] = await Promise.all([
        PerformanceService.getStudentPerformance(user.id),
        QuizService.getAvailableQuizzes(),
        getCollection<{ quizId: string }>('attempts', [where('studentId', '==', user.id)]),
      ]);

      const attemptedIds = new Set(userAttempts.map((a) => a.quizId));
      const now = Date.now();
      const classQuizzes = allQuizzes.filter((q) => q.classLevel === studentClassLevel);
      const pendingQuizzes = classQuizzes.filter((q) => {
        if (attemptedIds.has(q.id)) return false;
        if (q.availableFrom && now < new Date(q.availableFrom).getTime()) return false;
        if (q.availableUntil && now > new Date(q.availableUntil).getTime()) return false;
        return true;
      });

      setAnalytics(perf);
      setTotalClassQuizzes(classQuizzes.length);
      setUnattemptedQuizzes(pendingQuizzes);
    } finally {
      setIsLoading(false);
    }
  }, [studentClassLevel, user?.id]);

  useEffect(() => {
    loadHomeData();
    const refreshNotifs = () => {
      NotificationService.getUnreadCount(user).then(setUnreadNotifications).catch(() => {});
    };
    refreshNotifs();
    return NotificationService.subscribe(refreshNotifs);
  }, [loadHomeData, user]);

  const subjectsNeedingImprovement = useMemo(() => {
    const subjects = analytics?.subjectAnalytics ?? [];
    if (subjects.length === 0) return [];
    const below60 = subjects.filter((s) => s.averagePercentage < 60);
    if (below60.length > 0) {
      return [...below60].sort((a, b) => a.averagePercentage - b.averagePercentage);
    }
    const lowest = [...subjects].sort((a, b) => a.averagePercentage - b.averagePercentage)[0];
    return lowest && lowest.averagePercentage < 75 ? [lowest] : [];
  }, [analytics?.subjectAnalytics]);

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;
  const maxContainerWidth = isDesktop ? 1120 : isTablet ? 860 : '100%';

  const statItems = [
    {
      label: 'Average Score',
      value: `${analytics?.averageScore ?? 0}%`,
      sub: analytics && analytics.attemptsCount > 0 ? 'From completed quizzes' : 'No attempts yet',
      color: colors.primary,
      icon: 'award' as const,
      iconBg: isDark ? 'rgba(59, 130, 246, 0.16)' : '#DBEAFE',
    },
    {
      label: 'Quizzes Completed',
      value: `${analytics?.attemptsCount ?? 0}`,
      sub: `of ${totalClassQuizzes} class quizzes`,
      color: colors.secondary,
      icon: 'check' as const,
      iconBg: isDark ? 'rgba(99, 102, 241, 0.16)' : '#EEF2FF',
    },
    {
      label: 'Not Attempted',
      value: `${unattemptedQuizzes.length}`,
      sub: unattemptedQuizzes.length > 0 ? 'Ready to start' : 'All caught up',
      color: unattemptedQuizzes.length > 0 ? colors.warning : colors.success,
      icon: 'book' as const,
      iconBg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FEF3C7',
    },
    {
      label: 'Pass Rate',
      value: `${analytics?.passRate ?? 0}%`,
      sub: `${analytics?.passedCount ?? 0} passed`,
      color: colors.success,
      icon: 'target' as const,
      iconBg: isDark ? 'rgba(34, 197, 94, 0.16)' : '#DCFCE7',
    },
  ];

  return (
    <View style={[styles.page, { backgroundColor: isDark ? '#160629' : colors.background }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 36 }} showsVerticalScrollIndicator={false}>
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
          <DashboardHeader
            name={user?.fullName?.split(' ')[0] || 'Student'}
            subtitle={`Class ${studentClassLevel} • Overview of your quizzes and subjects`}
            unreadCount={unreadNotifications}
            onPressNotifications={() => navigation.getParent()?.navigate('NotificationsTab')}
          />

          {isLoading ? (
            <View style={{ padding: 48, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={{ marginTop: 12, color: colors.textSecondary }}>Loading your overview...</Text>
            </View>
          ) : (
            <FadeInView duration={220} slideY={8} style={{ gap: 16 }}>
              {/* Real Stats Summary Grid */}
              <View style={styles.statsGrid}>
                {statItems.map((item) => (
                  <View
                    key={item.label}
                    style={[
                      styles.statBox,
                      {
                        backgroundColor: cardBg,
                        borderColor,
                        minWidth: isTablet || isDesktop ? '22%' : '46%',
                      },
                    ]}
                  >
                    <View style={[styles.statIconBg, { backgroundColor: item.iconBg }]}>
                      <AppIcon name={item.icon} size={17} color={item.color} />
                    </View>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{item.label}</Text>
                    <Text style={[styles.statValue, { color: item.color }]}>{item.value}</Text>
                    <Text style={[styles.statSub, { color: colors.textMuted }]} numberOfLines={1}>
                      {item.sub}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Unattempted Quizzes Section */}
              <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                <View style={styles.sectionHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontSize: fontSize.lg }]}>
                      Quizzes Not Attempted
                    </Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                      Active Class {studentClassLevel} quizzes waiting for you
                    </Text>
                  </View>
                  <Pressable onPress={() => navigation.navigate('AvailableQuizzes')}>
                    <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>View All</Text>
                  </Pressable>
                </View>

                {unattemptedQuizzes.length === 0 ? (
                  <View style={[styles.emptyBox, { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor }]}>
                    <AppIcon name="check" size={20} color={colors.success} />
                    <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600' }}>
                      You have attempted all currently available quizzes.
                    </Text>
                  </View>
                ) : (
                  <View style={{ gap: 10, marginTop: 12 }}>
                    {unattemptedQuizzes.slice(0, 4).map((quiz) => (
                      <View
                        key={quiz.id}
                        style={[
                          styles.quizRow,
                          {
                            backgroundColor: isDark ? 'rgba(15, 23, 42, 0.7)' : '#F8FAFC',
                            borderColor,
                          },
                        ]}
                      >
                        <View style={{ flex: 1, marginRight: 12 }}>
                          <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 14 }} numberOfLines={1}>
                            {quiz.title}
                          </Text>
                          <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 3 }}>
                            {quiz.subject} • {quiz.totalQuestions} Questions • {quiz.timeLimitMinutes} min
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => navigation.navigate('QuizAttempt', { quizId: quiz.id })}
                          style={({ pressed }) => [
                            styles.startBtn,
                            { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
                          ]}
                        >
                          <Text style={styles.startBtnText}>Start</Text>
                          <AppIcon name="chevronRight" size={14} color="#FFFFFF" />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Subject-wise Performance & Needs Improvement */}
              <View style={{ flexDirection: isTablet || isDesktop ? 'row' : 'column', gap: 16 }}>
                <View style={{ flex: 1.2 }}>
                  <SubjectPerformanceList subjects={analytics?.subjectAnalytics ?? []} />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                    <View style={styles.sectionHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontSize: fontSize.lg }]}>
                          Needs Improvement
                        </Text>
                        <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                          Subjects where extra practice will boost your score
                        </Text>
                      </View>
                    </View>

                    {!analytics || analytics.attemptsCount === 0 ? (
                      <View style={[styles.emptyBox, { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor }]}>
                        <AppIcon name="info" size={18} color={colors.primary} />
                        <Text style={{ color: colors.textSecondary, fontSize: 13, flex: 1 }}>
                          Attempt your first quiz to see personalized subject focus areas.
                        </Text>
                      </View>
                    ) : subjectsNeedingImprovement.length === 0 ? (
                      <View style={[styles.emptyBox, { backgroundColor: isDark ? 'rgba(22, 163, 74, 0.12)' : colors.successBg, borderColor: colors.success }]}>
                        <AppIcon name="award" size={18} color={colors.successText} />
                        <Text style={{ color: colors.successText, fontSize: 13, fontWeight: '600', flex: 1 }}>
                          Great work! All attempted subjects are scoring 75% or above.
                        </Text>
                      </View>
                    ) : (
                      <View style={{ gap: 10, marginTop: 12 }}>
                        {subjectsNeedingImprovement.map((subj) => {
                          const isCritical = subj.averagePercentage < 40;
                          return (
                            <View
                              key={subj.subject}
                              style={[
                                styles.improveRow,
                                {
                                  backgroundColor: isCritical
                                    ? isDark ? 'rgba(239, 68, 68, 0.12)' : '#FEF2F2'
                                    : isDark ? 'rgba(245, 158, 11, 0.12)' : '#FFFBEB',
                                  borderColor: isCritical ? colors.error : colors.warning,
                                },
                              ]}
                            >
                              <View style={{ flex: 1 }}>
                                <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 14 }}>
                                  {subj.subject}
                                </Text>
                                <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                                  Average: {subj.averagePercentage}% across {subj.attempts}{' '}
                                  {subj.attempts === 1 ? 'attempt' : 'attempts'}
                                </Text>
                              </View>
                              <View
                                style={[
                                  styles.pctPill,
                                  { backgroundColor: isCritical ? colors.errorBg : colors.warningBg },
                                ]}
                              >
                                <Text
                                  style={{
                                    color: isCritical ? colors.errorText : colors.warningText,
                                    fontWeight: '800',
                                    fontSize: 12,
                                  }}
                                >
                                  {subj.averagePercentage}%
                                </Text>
                              </View>
                            </View>
                          );
                        })}

                        <Pressable
                          onPress={() => navigation.navigate('AvailableQuizzes')}
                          style={({ pressed }) => [
                            styles.practiceBtn,
                            {
                              backgroundColor: isDark ? 'rgba(59, 130, 246, 0.16)' : colors.primaryLight,
                              borderColor: colors.primary,
                              opacity: pressed ? 0.85 : 1,
                            },
                          ]}
                        >
                          <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
                            Practice Available Quizzes
                          </Text>
                          <AppIcon name="chevronRight" size={15} color={colors.primary} />
                        </Pressable>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </FadeInView>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  scroll: { flex: 1 },
  container: { paddingTop: 14 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statBox: {
    flex: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 15,
    ...shadows.card,
  },
  statIconBg: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 2,
  },
  statSub: {
    fontSize: 11,
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    fontWeight: '700',
  },
  emptyBox: {
    marginTop: 12,
    padding: 14,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  quizRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radii.md,
  },
  startBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  improveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 10,
  },
  pctPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  practiceBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
  },
});
