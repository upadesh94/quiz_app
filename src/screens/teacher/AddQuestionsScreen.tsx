import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { QuestionForm } from '../../components/forms/QuestionForm';
import { CustomCard } from '../../components/common/CustomCard';
import { AppIcon } from '../../components/common/AppIcon';
import { FadeInView } from '../../components/common/Motion';
import { Toast } from '../../components/common/Toast';
import { RootStackParamList } from '../../navigation/types';
import { QuestionService } from '../../services/quiz/QuestionService';
import { QuizService } from '../../services/quiz/QuizService';
import { Question, Quiz } from '../../types/models';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'AddQuestions'>;

export function AddQuestionsScreen({ route }: Props) {
  const { fontSize, spacing, containerPadding, isTablet, isDesktop } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [message, setMessage] = useState('');

  const loadData = async () => {
    const [quizData, data] = await Promise.all([
      QuizService.getQuizById(route.params.quizId),
      QuestionService.getQuestionsByQuizId(route.params.quizId),
    ]);
    setQuiz(quizData);
    setQuestions(data);
  };

  useEffect(() => {
    loadData();
  }, [route.params.quizId]);

  const handlePublish = async () => {
    await QuizService.updateQuizStatus(route.params.quizId, true);
    setQuiz((prev) => (prev ? { ...prev, isPublished: true, status: 'published' } : null));
    setMessage('Quiz published! Students in Class ' + (quiz?.classLevel ?? '') + ' can now attempt it.');
  };

  const onAddQuestion = async (payload: {
    question: string;
    options: string[];
    correctAnswer: string;
    marks: number;
  }) => {
    const cleanedOptions = payload.options.filter((item) => item.trim().length > 0);
    await QuestionService.createQuestion({
      quizId: route.params.quizId,
      question: payload.question,
      options: cleanedOptions,
      correctAnswer: payload.correctAnswer,
      marks: payload.marks,
    });
    setMessage('Question added to quiz.');
    const data = await QuestionService.getQuestionsByQuizId(route.params.quizId);
    setQuestions(data);
  };

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;
  const isWide = isTablet || isDesktop;
  const maxContainerWidth = isDesktop ? 1140 : isTablet ? 880 : '100%';
  const isDraft = quiz && (!quiz.isPublished || quiz.status === 'draft');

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
          {/* Header & Step 2 Stepper */}
          <View style={[styles.studioHeader, { backgroundColor: cardBg, borderColor }]}>
            <View style={styles.headerTop}>
              <View style={[styles.headerIcon, { backgroundColor: isDark ? 'rgba(34, 197, 94, 0.18)' : colors.successBg }]}>
                <AppIcon name="plus" size={20} color={colors.success} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: fontSize['2xl'], fontWeight: '800', color: colors.textPrimary }}>
                  {quiz?.title || 'Build Question Bank'}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
                  {quiz ? `Class ${quiz.classLevel} • ${quiz.subject} • ${questions.length} questions added` : `Quiz ID: ${route.params.quizId}`}
                </Text>
              </View>
            </View>

            <View style={[styles.stepperRow, { borderTopColor: borderColor }]}>
              <View style={styles.stepItem}>
                <View style={[styles.stepCircleDone, { backgroundColor: colors.success }]}>
                  <AppIcon name="check" size={12} color="#FFFFFF" strokeWidth={2.5} />
                </View>
                <Text style={{ color: colors.success, fontWeight: '700', fontSize: 12 }}>
                  Quiz Configured
                </Text>
              </View>

              <View style={[styles.stepConnector, { backgroundColor: colors.primary }]} />

              <View style={styles.stepItem}>
                <View style={[styles.stepCircleActive, { backgroundColor: colors.primary }]}>
                  <Text style={styles.stepCircleTextActive}>2</Text>
                </View>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
                  Add Questions ({questions.length})
                </Text>
              </View>
            </View>
          </View>

          {isDraft && (
            <View
              style={[
                styles.draftBanner,
                {
                  backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : colors.warningBg,
                  borderColor: colors.warning,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.warningText, fontSize: fontSize.sm, fontWeight: '700' }}>
                  Saved as Draft
                </Text>
                <Text style={{ color: colors.warningText, fontSize: fontSize.xs, marginTop: 2 }}>
                  Students cannot see this quiz until you publish it.
                </Text>
              </View>
              <Pressable
                onPress={handlePublish}
                style={[styles.publishBtn, { backgroundColor: colors.warning }]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>Publish Now</Text>
              </Pressable>
            </View>
          )}

          {message ? <Toast variant="success" message={message} onDismiss={() => setMessage('')} /> : null}

          <View style={{ flexDirection: isWide ? 'row' : 'column', gap: 18, alignItems: 'flex-start' }}>
            <View style={{ flex: isWide ? 1.25 : undefined, width: '100%' }}>
              <QuestionForm onSubmit={onAddQuestion} />
            </View>

            <View style={{ flex: isWide ? 1 : undefined, width: '100%' }}>
              <View style={[styles.bankHeader, { marginBottom: 10 }]}>
                <Text style={{ fontSize: fontSize.lg, fontWeight: '700', color: colors.textPrimary }}>
                  Added Questions ({questions.length})
                </Text>
              </View>

              {questions.length === 0 ? (
                <View style={[styles.emptyBank, { backgroundColor: cardBg, borderColor }]}>
                  <AppIcon name="book" size={22} color={colors.textMuted} />
                  <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: 'center', marginTop: 8 }}>
                    No questions added yet. Use the Question Builder or Quick Paste to add your first question.
                  </Text>
                </View>
              ) : (
                questions.map((question, index) => (
                  <CustomCard key={question.id}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
                      <Text style={{ fontWeight: '700', fontSize: fontSize.base, color: colors.textPrimary, flex: 1 }}>
                        {index + 1}. {question.question}
                      </Text>
                      <View style={[styles.marksPill, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.16)' : colors.primaryLight }]}>
                        <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '700' }}>
                          {question.marks ?? 1} {(question.marks ?? 1) === 1 ? 'mark' : 'marks'}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: fontSize.xs, color: colors.success, fontWeight: '700', marginBottom: 4 }}>
                      Correct: {question.correctAnswer}
                    </Text>
                    <Text style={{ fontSize: fontSize.xs, color: colors.textSecondary }}>
                      Options: {question.options.join('  |  ')}
                    </Text>
                  </CustomCard>
                ))
              )}
            </View>
          </View>
        </FadeInView>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  studioHeader: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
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
  stepCircleDone: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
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
  stepConnector: {
    flex: 1,
    maxWidth: 48,
    height: 1.5,
  },
  draftBanner: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  publishBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radii.md,
  },
  bankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emptyBank: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marksPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
});
