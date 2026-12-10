import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';
import { FadeInView } from '../../components/common/Motion';
import { AppIcon, AppIconName } from '../../components/common/AppIcon';
import { useAppSelector } from '../../hooks/useAppSelector';
import { PerformanceService } from '../../services/analytics/PerformanceService';
import { StudentService } from '../../services/teacher/StudentService';
import { TeacherAdvancedAnalytics } from '../../types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'TeacherDashboard'>;

export function TeacherDashboard({ navigation }: Props) {
  const { fontSize, spacing, containerPadding, isTablet, isDesktop } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const user = useAppSelector((state) => state.auth.user);

  const [analytics, setAnalytics] = useState<TeacherAdvancedAnalytics | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const loadSummary = async () => {
      if (!user?.id) return;
      try {
        const [stats, pending, profileReqs] = await Promise.all([
          PerformanceService.getTeacherAdvancedAnalytics(user.id),
          StudentService.getPendingRegistrationRequests(),
          StudentService.getPendingProfileUpdateRequests(),
        ]);
        setAnalytics(stats);
        setPendingCount(pending.length + profileReqs.length);
      } catch {
        // Keep graceful fallback values if summary fails
      }
    };
    loadSummary();
  }, [user?.id]);

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;
  const maxContainerWidth = isDesktop ? 1140 : isTablet ? 860 : '100%';

  const actions: Array<{
    title: string;
    sub: string;
    icon: AppIconName;
    tint: string;
    tintBg: string;
    onPress: () => void;
  }> = [
    {
      title: 'Create Quiz',
      sub: 'Publish timed assessments for Class 8, 9, or 10.',
      icon: 'plus',
      tint: colors.primary,
      tintBg: isDark ? 'rgba(59, 130, 246, 0.16)' : '#DBEAFE',
      onPress: () => navigation.navigate('CreateQuiz'),
    },
    {
      title: 'Manage Students',
      sub: pendingCount > 0 ? `${pendingCount} pending approval requests waiting.` : 'Approve requests and update student profiles.',
      icon: 'users',
      tint: colors.secondary,
      tintBg: isDark ? 'rgba(99, 102, 241, 0.16)' : '#EEF2FF',
      onPress: () => navigation.navigate('ManageStudents'),
    },
    {
      title: 'Class Analytics',
      sub: 'Inspect scores, pass rates, filters, and weak topics.',
      icon: 'chart',
      tint: colors.success,
      tintBg: isDark ? 'rgba(34, 197, 94, 0.16)' : '#DCFCE7',
      onPress: () => navigation.navigate('ClassAnalytics'),
    },
  ];

  return (
    <View style={[styles.page, { backgroundColor: isDark ? '#160629' : colors.background }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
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
          <FadeInView duration={240} slideY={10}>
            <View style={[styles.heroCard, { backgroundColor: colors.secondary }]}>
              <View style={styles.heroTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#E0E7FF', fontSize: fontSize.xs, fontWeight: '700', letterSpacing: 0.7 }}>
                    TEACHER WORKSPACE
                  </Text>
                  <Text style={{ color: '#FFFFFF', fontSize: fontSize['2xl'], fontWeight: '800', marginTop: 6 }}>
                    Welcome, {user?.fullName?.split(' ')[0] || 'Teacher'}
                  </Text>
                  <Text style={{ color: '#E0E7FF', fontSize: fontSize.sm, marginTop: 6, lineHeight: 20 }}>
                    Create assessments, review student registrations, and monitor class-wide mastery.
                  </Text>
                </View>
                <View style={styles.heroBadgeIcon}>
                  <AppIcon name="graduation" size={26} color="#FFFFFF" />
                </View>
              </View>
            </View>
          </FadeInView>

          <FadeInView delay={60} duration={240} slideY={10}>
            <View style={[styles.kpiGrid, { marginTop: spacing.md }]}>
              {[
                { label: 'Class Average', value: `${analytics?.averageScore ?? 0}%`, color: colors.primary },
                { label: 'Pass Rate', value: `${analytics?.passRate ?? 0}%`, color: colors.success },
                { label: 'Total Attempts', value: `${analytics?.totalAttempts ?? 0}`, color: colors.secondary },
                { label: 'Pending Approvals', value: `${pendingCount}`, color: pendingCount > 0 ? colors.warning : colors.textPrimary },
              ].map((stat) => (
                <View
                  key={stat.label}
                  style={[
                    styles.statCard,
                    {
                      backgroundColor: cardBg,
                      borderColor,
                      minWidth: isTablet || isDesktop ? '22%' : '46%',
                    },
                  ]}
                >
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
                  <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
                </View>
              ))}
            </View>
          </FadeInView>

          <FadeInView delay={120} duration={240} slideY={10}>
            <View style={styles.sectionHeader}>
              <Text style={{ fontSize: fontSize.lg, fontWeight: '700', color: colors.textPrimary }}>
                Quick Actions
              </Text>
            </View>

            <View style={{ flexDirection: isTablet || isDesktop ? 'row' : 'column', gap: 14 }}>
              {actions.map((act) => (
                <Pressable
                  key={act.title}
                  onPress={act.onPress}
                  style={({ pressed }) => [
                    styles.actionCard,
                    {
                      backgroundColor: cardBg,
                      borderColor,
                      opacity: pressed ? 0.92 : 1,
                      transform: [{ scale: pressed ? 0.99 : 1 }],
                    },
                  ]}
                >
                  <View style={styles.actionTopRow}>
                    <View style={[styles.actionIconBox, { backgroundColor: act.tintBg }]}>
                      <AppIcon name={act.icon} size={20} color={act.tint} />
                    </View>
                    <AppIcon name="chevronRight" size={18} color={colors.textMuted} />
                  </View>
                  <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>{act.title}</Text>
                  <Text style={[styles.actionSub, { color: colors.textSecondary }]}>{act.sub}</Text>
                </Pressable>
              ))}
            </View>
          </FadeInView>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  scroll: { flex: 1 },
  container: { paddingVertical: 22 },
  heroCard: {
    borderRadius: radii.xl,
    padding: 22,
    ...shadows.card,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroBadgeIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 15,
    ...shadows.card,
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 6,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  sectionHeader: {
    marginTop: 24,
    marginBottom: 12,
  },
  actionCard: {
    flex: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  actionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  actionIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  actionSub: {
    fontSize: 13,
    lineHeight: 19,
  },
});
