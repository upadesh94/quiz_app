import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { QuizForm } from '../../components/forms/QuizForm';
import { RootStackParamList } from '../../navigation/types';
import { QuizService } from '../../services/quiz/QuizService';
import { useAppSelector } from '../../hooks/useAppSelector';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';
import { AppIcon } from '../../components/common/AppIcon';
import { FadeInView } from '../../components/common/Motion';
import { Toast } from '../../components/common/Toast';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateQuiz'>;

export function CreateQuizScreen({ navigation }: Props) {
  const { fontSize, spacing, containerPadding, isTablet, isDesktop } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const user = useAppSelector((state) => state.auth.user);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const onCreateQuiz = async (payload: {
    title: string;
    subject: string;
    description?: string;
    classLevel: 8 | 9 | 10;
    timeLimitMinutes: number;
    difficulty?: 'easy' | 'medium' | 'hard';
    passPercentage?: number;
    negativeMarking?: number;
    instructions?: string;
    shuffleQuestions?: boolean;
    allowReview?: boolean;
    tags?: string[];
    status?: 'draft' | 'published';
    isPublished?: boolean;
    availableFrom?: string;
    availableUntil?: string;
  }) => {
    setError('');
    if (!user?.id) {
      setError('Please login as teacher again.');
      return;
    }

    try {
      const quizId = await QuizService.createQuiz({
        ...payload,
        createdBy: user.id,
        isPublished: payload.isPublished ?? true,
      });

      setMessage(
        payload.isPublished === false
          ? 'Draft saved. Add questions and publish when ready.'
          : 'Quiz created! Proceeding to add questions.'
      );
      navigation.navigate('AddQuestions', { quizId });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create quiz.');
    }
  };

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;
  const maxContainerWidth = isDesktop ? 1140 : isTablet ? 880 : '100%';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: isDark ? '#160629' : colors.background }]}
      contentContainerStyle={{ paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View
        style={{
          maxWidth: maxContainerWidth,
          alignSelf: 'center',
          width: '100%',
          paddingHorizontal: containerPadding,
          paddingVertical: spacing.lg,
        }}
      >
        <FadeInView duration={220} slideY={8}>
          {/* Header & Stepper */}
          <View style={[styles.studioHeader, { backgroundColor: cardBg, borderColor }]}>
            <View style={styles.headerTop}>
              <View style={[styles.headerIcon, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.18)' : colors.primaryLight }]}>
                <AppIcon name="edit" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: fontSize['2xl'], fontWeight: '800', color: colors.textPrimary }}>
                  Quiz Creation Studio
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
                  Select class first to filter syllabus subjects, configure rules, then add questions
                </Text>
              </View>
            </View>

            <View style={[styles.stepperRow, { borderTopColor: borderColor }]}>
              <View style={styles.stepItem}>
                <View style={[styles.stepCircleActive, { backgroundColor: colors.primary }]}>
                  <Text style={styles.stepCircleTextActive}>1</Text>
                </View>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
                  Quiz Configuration
                </Text>
              </View>

              <View style={[styles.stepConnector, { backgroundColor: borderColor }]} />

              <View style={styles.stepItem}>
                <View style={[styles.stepCircleInactive, { borderColor }]}>
                  <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 11 }}>2</Text>
                </View>
                <Text style={{ color: colors.textMuted, fontWeight: '600', fontSize: 12 }}>
                  Add Questions
                </Text>
              </View>
            </View>
          </View>

          {error ? <Toast variant="error" message={error} onDismiss={() => setError('')} /> : null}
          {message ? <Toast variant="success" message={message} /> : null}

          <QuizForm onSubmit={onCreateQuiz} />
        </FadeInView>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  studioHeader: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    marginBottom: 18,
    ...shadows.card,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepCircleActive: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleTextActive: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  stepCircleInactive: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepConnector: {
    flex: 1,
    maxWidth: 48,
    height: 1.5,
  },
});
