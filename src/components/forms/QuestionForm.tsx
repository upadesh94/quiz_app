import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CustomInput } from '../common/CustomInput';
import { CustomButton } from '../common/CustomButton';
import { Toast } from '../common/Toast';
import { AppIcon } from '../common/AppIcon';
import { useAppTheme, radii, shadows } from '../../utils/theme';
import { useResponsive } from '../../utils/responsive';

type QuestionFormProps = {
  onSubmit: (payload: { question: string; options: string[]; correctAnswer: string; marks: number }) => void;
};

export function QuestionForm({ onSubmit }: QuestionFormProps) {
  const { spacing, fontSize, isTablet, isDesktop } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const [entryMode, setEntryMode] = useState<'manual' | 'paste'>('manual');
  const [question, setQuestion] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [marks, setMarks] = useState('1');
  const [pasteInput, setPasteInput] = useState('');
  const [error, setError] = useState('');
  const [pasteNotice, setPasteNotice] = useState('');

  const optionLabels = ['A', 'B', 'C', 'D'];
  const optionValues = [optionA, optionB, optionC, optionD];

  const setOptionByIndex = (index: number, value: string) => {
    const prevValue = optionValues[index];
    if (index === 0) setOptionA(value);
    else if (index === 1) setOptionB(value);
    else if (index === 2) setOptionC(value);
    else setOptionD(value);

    // Keep correctAnswer synced if the teacher edits the text of the currently marked option
    if (correctAnswer && correctAnswer === prevValue.trim()) {
      setCorrectAnswer(value.trim());
    }
  };

  const clearForm = () => {
    setQuestion('');
    setOptionA('');
    setOptionB('');
    setOptionC('');
    setOptionD('');
    setCorrectAnswer('');
    setMarks('1');
    setError('');
  };

  const parsePastedQuestion = () => {
    const lines = pasteInput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      setError('Paste question content first, then tap Parse & Fill.');
      return;
    }

    let detectedQuestion = '';
    const parsedOptions = ['', '', '', ''];
    let detectedAnswer = '';
    let detectedMarks = marks;

    lines.forEach((line) => {
      const normalized = line.replace(/^\d+[.)-]\s*/, '').trim();
      const optionMatch = normalized.match(/^([A-Da-d])[.):-]\s*(.+)$/);
      const answerMatch = normalized.match(/^(answer|correct answer)\s*[:=-]\s*([A-Da-d]|.+)$/i);
      const marksMatch = normalized.match(/^marks\s*[:=-]\s*(\d+)$/i);

      if (optionMatch) {
        const index = optionMatch[1].toUpperCase().charCodeAt(0) - 65;
        if (index >= 0 && index <= 3) {
          parsedOptions[index] = optionMatch[2].trim();
        }
        return;
      }

      if (answerMatch) {
        const answerValue = answerMatch[2].trim();
        if (/^[A-Da-d]$/.test(answerValue)) {
          const idx = answerValue.toUpperCase().charCodeAt(0) - 65;
          detectedAnswer = parsedOptions[idx] || '';
        } else {
          detectedAnswer = answerValue;
        }
        return;
      }

      if (marksMatch) {
        detectedMarks = marksMatch[1];
        return;
      }

      if (!detectedQuestion) {
        detectedQuestion = normalized;
      }
    });

    if (!detectedQuestion) {
      detectedQuestion = lines[0];
    }

    setQuestion(detectedQuestion);
    setOptionA(parsedOptions[0]);
    setOptionB(parsedOptions[1]);
    setOptionC(parsedOptions[2]);
    setOptionD(parsedOptions[3]);
    setMarks(detectedMarks);
    setCorrectAnswer(detectedAnswer || '');
    setError('');
    setPasteNotice('Parsed question filled into the editor. Review and click Add Question.');
    setEntryMode('manual');
  };

  const handleSubmit = () => {
    const trimmedQuestion = question.trim();
    const cleanedOptions = optionValues.map((value) => value.trim());
    const validOptions = cleanedOptions.filter((value) => value.length > 0);
    const parsedMarks = Number(marks);

    if (!trimmedQuestion) {
      setError('Please enter a question.');
      return;
    }

    if (validOptions.length < 2) {
      setError('Please provide at least 2 options.');
      return;
    }

    if (!correctAnswer.trim()) {
      setError('Tap one of the option letters (A-D) to mark the correct answer.');
      return;
    }

    if (!validOptions.includes(correctAnswer.trim())) {
      setError('Correct answer must match one of the entered options.');
      return;
    }

    if (!Number.isFinite(parsedMarks) || parsedMarks < 1 || parsedMarks > 20) {
      setError('Marks should be between 1 and 20.');
      return;
    }

    setError('');
    setPasteNotice('');
    onSubmit({
      question: trimmedQuestion,
      options: cleanedOptions,
      correctAnswer: correctAnswer.trim(),
      marks: parsedMarks,
    });

    clearForm();
    setPasteInput('');
  };

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.2)' : colors.border;
  const isWide = isTablet || isDesktop;

  return (
    <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
      {/* Segmented Mode Switcher */}
      <View style={[styles.modeBar, { backgroundColor: isDark ? '#0F172A' : '#F1F5F9' }]}>
        <Pressable
          onPress={() => setEntryMode('manual')}
          style={[
            styles.modeBtn,
            entryMode === 'manual' && { backgroundColor: colors.primary },
          ]}
        >
          <AppIcon name="edit" size={14} color={entryMode === 'manual' ? '#FFFFFF' : colors.textSecondary} />
          <Text style={{ color: entryMode === 'manual' ? '#FFFFFF' : colors.textPrimary, fontWeight: '700', fontSize: 13 }}>
            Question Builder
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setEntryMode('paste')}
          style={[
            styles.modeBtn,
            entryMode === 'paste' && { backgroundColor: colors.primary },
          ]}
        >
          <AppIcon name="bolt" size={14} color={entryMode === 'paste' ? '#FFFFFF' : colors.textSecondary} />
          <Text style={{ color: entryMode === 'paste' ? '#FFFFFF' : colors.textPrimary, fontWeight: '700', fontSize: 13 }}>
            Quick Paste
          </Text>
        </Pressable>
      </View>

      {pasteNotice ? (
        <Toast variant="info" message={pasteNotice} onDismiss={() => setPasteNotice('')} />
      ) : null}

      {entryMode === 'paste' ? (
        <View>
          <Text style={[styles.sectionTitle, { fontSize: fontSize.base, color: colors.textPrimary }]}>
            Paste Formatted Question
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: fontSize.xs, marginBottom: 10, lineHeight: 18 }}>
            Paste a question on the first line, options prefixed with A) B) C) D), then Answer: B and Marks: 2.
          </Text>
          <TextInput
            value={pasteInput}
            onChangeText={setPasteInput}
            multiline
            numberOfLines={7}
            placeholder={"What is 2 + 2?\nA) 3\nB) 4\nC) 5\nD) 6\nAnswer: B\nMarks: 2"}
            placeholderTextColor={colors.textMuted}
            style={[
              styles.pasteInput,
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.7)' : '#F8FAFC',
                borderColor,
                color: colors.textPrimary,
              },
            ]}
          />
          <View style={{ marginTop: 12 }}>
            <CustomButton title="Parse & Fill Question Builder" variant="primary" onPress={parsePastedQuestion} />
          </View>
        </View>
      ) : (
        <View>
          <CustomInput
            value={question}
            onChangeText={setQuestion}
            placeholder="Enter your question prompt"
            label="Question Prompt *"
            type="textarea"
            numberOfLines={2}
          />

          <View style={{ flexDirection: isWide ? 'row' : 'column', gap: isWide ? 10 : 0 }}>
            <View style={{ flex: 1 }}>
              <CustomInput
                value={optionA}
                onChangeText={(v) => setOptionByIndex(0, v)}
                placeholder="Option A"
                label="Option A *"
              />
            </View>
            <View style={{ flex: 1 }}>
              <CustomInput
                value={optionB}
                onChangeText={(v) => setOptionByIndex(1, v)}
                placeholder="Option B"
                label="Option B *"
              />
            </View>
          </View>

          <View style={{ flexDirection: isWide ? 'row' : 'column', gap: isWide ? 10 : 0 }}>
            <View style={{ flex: 1 }}>
              <CustomInput
                value={optionC}
                onChangeText={(v) => setOptionByIndex(2, v)}
                placeholder="Option C (optional)"
                label="Option C"
              />
            </View>
            <View style={{ flex: 1 }}>
              <CustomInput
                value={optionD}
                onChangeText={(v) => setOptionByIndex(3, v)}
                placeholder="Option D (optional)"
                label="Option D"
              />
            </View>
          </View>

          <Text style={[styles.correctAnswerLabel, { color: colors.textPrimary, fontSize: fontSize.sm }]}>
            Mark Correct Answer *
          </Text>
          <View style={styles.answerRow}>
            {optionValues.map((option, index) => {
              const value = option.trim();
              const selected = value.length > 0 && correctAnswer === value;
              const disabled = value.length === 0;
              return (
                <Pressable
                  key={optionLabels[index]}
                  disabled={disabled}
                  onPress={() => setCorrectAnswer(value)}
                  style={[
                    styles.answerChip,
                    {
                      backgroundColor: selected
                        ? colors.successBg
                        : isDark
                        ? '#0F172A'
                        : '#F8FAFC',
                      borderColor: selected ? colors.success : borderColor,
                      opacity: disabled ? 0.45 : 1,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: selected ? colors.successText : colors.textPrimary,
                      fontWeight: '800',
                      fontSize: 13,
                    }}
                    numberOfLines={1}
                  >
                    {optionLabels[index]}{value ? `: ${value}` : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}>
              <CustomInput
                value={marks}
                onChangeText={(v) => setMarks(v.replace(/\D/g, ''))}
                type="number"
                placeholder="1"
                label="Marks (1-20)"
                style={{ marginBottom: spacing.md }}
              />
            </View>
          </View>

          {error ? <Toast variant="error" message={error} onDismiss={() => setError('')} /> : null}

          <CustomButton title="Add Question to Quiz" onPress={handleSubmit} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  modeBar: {
    flexDirection: 'row',
    borderRadius: radii.md,
    padding: 4,
    marginBottom: 16,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: radii.sm,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 4,
  },
  pasteInput: {
    minHeight: 140,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  correctAnswerLabel: {
    fontWeight: '600',
    marginBottom: 8,
  },
  answerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  answerChip: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: radii.md,
    alignItems: 'center',
    borderWidth: 1.5,
  },
});
