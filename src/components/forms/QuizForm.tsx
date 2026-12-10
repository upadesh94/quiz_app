import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CustomInput } from '../common/CustomInput';
import { CustomButton } from '../common/CustomButton';
import { DateTimePickerWrapper } from '../common/DateTimePickerWrapper';
import { AppIcon } from '../common/AppIcon';
import { Toast } from '../common/Toast';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';
import { CLASS_LEVELS, getSubjectsForClass } from '../../services/utils/Constants';
import { useAppSelector } from '../../hooks/useAppSelector';

type QuizFormProps = {
  onSubmit: (payload: {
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
  }) => void;
};

type QuizSubmitPayload = Parameters<QuizFormProps['onSubmit']>[0];
type TemplateId = 'quick-test' | 'standard' | 'exam-mode' | null;

export function QuizForm({ onSubmit }: QuizFormProps) {
  const { fontSize, spacing, isTablet, isDesktop } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const user = useAppSelector((state) => state.auth.user);

  const teacherAssignedClasses = useMemo(() => {
    if (user?.role === 'teacher' && Array.isArray(user.assignedClasses) && user.assignedClasses.length > 0) {
      return user.assignedClasses;
    }
    return [];
  }, [user]);

  const initialClass = teacherAssignedClasses[0] ?? 10;

  const [classLevel, setClassLevel] = useState<string>(String(initialClass));
  const [subject, setSubject] = useState('');
  const [useCustomSubject, setUseCustomSubject] = useState(false);
  const [subjectNotice, setSubjectNotice] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [activeTemplate, setActiveTemplate] = useState<TemplateId>('standard');

  const [timeLimitMinutes, setTimeLimitMinutes] = useState('20');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [passPercentage, setPassPercentage] = useState('40');
  const [negativeMarking, setNegativeMarking] = useState('0');

  const [publishOption, setPublishOption] = useState<'draft' | 'publish' | 'schedule'>('publish');
  const [launchPreset, setLaunchPreset] = useState<'now' | '1h' | 'tomorrow' | 'next-monday' | 'custom'>('now');
  const [customLaunchDate, setCustomLaunchDate] = useState<Date>(new Date());
  const [durationPreset, setDurationPreset] = useState<'no-limit' | '2h' | '1d' | '3d' | '1w' | 'custom'>('no-limit');
  const [customExpiryDate, setCustomExpiryDate] = useState<Date | null>(null);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [instructions, setInstructions] = useState('');
  const [tags, setTags] = useState('');
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [allowReview, setAllowReview] = useState(true);
  const [error, setError] = useState('');

  const selectedClassLevel = [8, 9, 10].includes(Number(classLevel)) ? (Number(classLevel) as 8 | 9 | 10) : 10;
  const classSubjectPresets = useMemo(() => getSubjectsForClass(selectedClassLevel), [selectedClassLevel]);

  const teacherAssignedSubjectsForClass = useMemo(() => {
    if (user?.role !== 'teacher' || !Array.isArray(user.teachingSubjects)) return [];
    const classSet = new Set<string>(classSubjectPresets);
    return user.teachingSubjects.filter((s) => classSet.has(s));
  }, [user, classSubjectPresets]);

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.2)' : colors.border;
  const subtleSurface = isDark ? 'rgba(15, 23, 42, 0.7)' : '#F8FAFC';

  const handleClassLevelChange = (value: string) => {
    if (value === classLevel) return;
    setClassLevel(value);
    const nextClassLevel = Number(value) as 8 | 9 | 10;
    const subjectsForClass = getSubjectsForClass(nextClassLevel);

    if (!useCustomSubject && subject && !subjectsForClass.includes(subject as never)) {
      const removedSubject = subject;
      setSubject('');
      setSubjectNotice(
        `"${removedSubject}" is not part of the Class ${nextClassLevel} syllabus and was cleared. Choose a Class ${nextClassLevel} subject below.`
      );
    } else {
      setSubjectNotice('');
    }
  };

  const handleSelectSubject = (subj: string) => {
    setUseCustomSubject(false);
    setSubject(subj);
    setSubjectNotice('');
    setError('');
  };

  const applyTemplate = (template: Exclude<TemplateId, null>) => {
    setActiveTemplate(template);
    if (template === 'quick-test') {
      setTimeLimitMinutes('15');
      setDifficulty('easy');
      setPassPercentage('50');
      setNegativeMarking('0');
      setShuffleQuestions(false);
      setAllowReview(true);
      setInstructions('Read each question carefully. You can review your answers before submitting.');
      return;
    }

    if (template === 'standard') {
      setTimeLimitMinutes('25');
      setDifficulty('medium');
      setPassPercentage('40');
      setNegativeMarking('0');
      setShuffleQuestions(true);
      setAllowReview(true);
      setInstructions('Answer all questions within the allotted time.');
      return;
    }

    setTimeLimitMinutes('45');
    setDifficulty('hard');
    setPassPercentage('35');
    setNegativeMarking('1');
    setShuffleQuestions(true);
    setAllowReview(false);
    setInstructions('Exam mode: Questions are shuffled, negative marking applies, and answer review is disabled.');
  };

  const handleDifficultyChange = (level: 'easy' | 'medium' | 'hard') => {
    setDifficulty(level);
    setActiveTemplate(null);
    if (level === 'easy') setPassPercentage('50');
    else if (level === 'medium') setPassPercentage('40');
    else setPassPercentage('35');
  };

  const calculateScheduleDates = (): { launchDate: Date; expiryDate: Date | null } => {
    const now = new Date();
    let launchDate = new Date();

    if (launchPreset === '1h') {
      launchDate = new Date(now.getTime() + 60 * 60 * 1000);
    } else if (launchPreset === 'tomorrow') {
      launchDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0);
    } else if (launchPreset === 'next-monday') {
      const resultDate = new Date();
      resultDate.setDate(now.getDate() + ((7 - now.getDay() + 1) % 7 || 7));
      resultDate.setHours(9, 0, 0, 0);
      launchDate = resultDate;
    } else if (launchPreset === 'custom') {
      launchDate = customLaunchDate || now;
    }

    let expiryDate: Date | null = null;
    if (durationPreset === 'custom') {
      expiryDate = customExpiryDate;
    } else if (durationPreset !== 'no-limit') {
      let durationMs = 0;
      if (durationPreset === '2h') durationMs = 2 * 60 * 60 * 1000;
      else if (durationPreset === '1d') durationMs = 24 * 60 * 60 * 1000;
      else if (durationPreset === '3d') durationMs = 3 * 24 * 60 * 60 * 1000;
      else if (durationPreset === '1w') durationMs = 7 * 24 * 60 * 60 * 1000;
      expiryDate = new Date(launchDate.getTime() + durationMs);
    }

    return { launchDate, expiryDate };
  };

  const getCalculatedScheduleText = () => {
    const { launchDate, expiryDate } = calculateScheduleDates();
    const launchStr = launchDate.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    if (!expiryDate) {
      return `Opens ${launchStr} • Stays open until closed manually`;
    }
    const expiryStr = expiryDate.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `Opens ${launchStr} • Closes ${expiryStr}`;
  };

  const buildPayload = (): QuizSubmitPayload | null => {
    const trimmedTitle = title.trim();
    const trimmedSubject = subject.trim();
    const parsedTimeLimit = Number(timeLimitMinutes);
    const parsedPass = Number(passPercentage);
    const parsedNegative = Number(negativeMarking);

    if (![8, 9, 10].includes(Number(classLevel))) {
      setError('Please select Class 8, 9, or 10 first.');
      return null;
    }

    if (!trimmedSubject) {
      setError(`Please select a subject from Class ${selectedClassLevel} syllabus.`);
      return null;
    }

    if (!trimmedTitle) {
      setError('Please enter a quiz title.');
      return null;
    }

    if (!Number.isFinite(parsedTimeLimit) || parsedTimeLimit < 1 || parsedTimeLimit > 240) {
      setError('Time limit should be between 1 and 240 minutes.');
      return null;
    }

    if (!Number.isFinite(parsedPass) || parsedPass < 0 || parsedPass > 100) {
      setError('Pass percentage should be between 0 and 100.');
      return null;
    }

    if (!Number.isFinite(parsedNegative) || parsedNegative < 0 || parsedNegative > 10) {
      setError('Negative marking should be between 0 and 10.');
      return null;
    }

    let availableFrom: string | undefined;
    let availableUntil: string | undefined;

    if (publishOption === 'schedule') {
      const { launchDate, expiryDate } = calculateScheduleDates();
      availableFrom = launchDate.toISOString();
      if (expiryDate) {
        if (expiryDate.getTime() <= launchDate.getTime()) {
          setError('Expiry time must be after the launch time.');
          return null;
        }
        availableUntil = expiryDate.toISOString();
      }
    }

    setError('');
    const isPublished = publishOption !== 'draft';

    return {
      title: trimmedTitle,
      subject: trimmedSubject,
      description: description.trim(),
      classLevel: Number(classLevel) as 8 | 9 | 10,
      timeLimitMinutes: parsedTimeLimit,
      difficulty,
      passPercentage: parsedPass,
      negativeMarking: parsedNegative,
      instructions: instructions.trim(),
      shuffleQuestions,
      allowReview,
      tags: tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      status: isPublished ? 'published' : 'draft',
      isPublished,
      availableFrom,
      availableUntil,
    };
  };

  const handleSubmit = () => {
    const payload = buildPayload();
    if (!payload) return;
    onSubmit(payload);
  };

  const canCreateQuiz = title.trim().length > 0 && subject.trim().length > 0;
  const isWide = isTablet || isDesktop;

  const SectionHeader = ({
    step,
    label,
    subtitle,
  }: {
    step: string;
    label: string;
    subtitle: string;
  }) => (
    <View style={styles.sectionHeaderRow}>
      <View style={[styles.stepBadge, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.2)' : colors.primaryLight }]}>
        <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 11 }}>{step}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontSize: fontSize.lg }]}>{label}</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 1 }}>{subtitle}</Text>
      </View>
    </View>
  );

  const LivePreviewCard = () => {
    const diffColor =
      difficulty === 'easy' ? colors.success : difficulty === 'medium' ? colors.warning : colors.error;
    const statusLabel =
      publishOption === 'publish'
        ? 'Instant Publish'
        : publishOption === 'schedule'
        ? 'Scheduled'
        : 'Saved as Draft';

    return (
      <View style={[styles.previewCard, { backgroundColor: cardBg, borderColor }]}>
        <View style={styles.previewTopRow}>
          <View style={[styles.previewTag, { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : colors.secondaryLight }]}>
            <AppIcon name="graduation" size={13} color={colors.secondary} />
            <Text style={{ color: colors.secondary, fontWeight: '800', fontSize: 11 }}>
              CLASS {selectedClassLevel}
            </Text>
          </View>
          <View style={[styles.previewTag, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.18)' : colors.primaryLight }]}>
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 11 }}>
              {statusLabel}
            </Text>
          </View>
        </View>

        <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginTop: 12 }}>
          STUDENT CARD PREVIEW
        </Text>
        <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '800', marginTop: 4 }} numberOfLines={2}>
          {title.trim() || 'Untitled Quiz'}
        </Text>
        <Text style={{ color: subject ? colors.primary : colors.textMuted, fontSize: 13, fontWeight: '700', marginTop: 4 }}>
          {subject.trim() || `Select a Class ${selectedClassLevel} subject`}
        </Text>

        {description.trim() ? (
          <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 8, lineHeight: 17 }} numberOfLines={3}>
            {description.trim()}
          </Text>
        ) : null}

        <View style={[styles.previewMetrics, { borderTopColor: borderColor, borderBottomColor: borderColor }]}>
          <View style={styles.previewMetricItem}>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>Duration</Text>
            <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 14, marginTop: 2 }}>
              {timeLimitMinutes || '0'} min
            </Text>
          </View>
          <View style={styles.previewMetricItem}>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>Difficulty</Text>
            <Text style={{ color: diffColor, fontWeight: '800', fontSize: 14, marginTop: 2, textTransform: 'capitalize' }}>
              {difficulty}
            </Text>
          </View>
          <View style={styles.previewMetricItem}>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>Pass Mark</Text>
            <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 14, marginTop: 2 }}>
              {passPercentage || '40'}%
            </Text>
          </View>
        </View>

        {/* Readiness Checklist */}
        <View style={{ marginTop: 12, gap: 6 }}>
          <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '700', letterSpacing: 0.4 }}>
            PUBLISH READINESS
          </Text>
          {[
            { label: `Class ${selectedClassLevel} selected`, ok: true },
            { label: subject.trim() ? `Subject: ${subject.trim()}` : 'Choose a subject for this class', ok: subject.trim().length > 0 },
            { label: title.trim() ? 'Quiz title added' : 'Enter a quiz title', ok: title.trim().length > 0 },
          ].map((chk) => (
            <View key={chk.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <View
                style={[
                  styles.checkDot,
                  { backgroundColor: chk.ok ? colors.successBg : isDark ? '#1e293b' : '#E2E8F0' },
                ]}
              >
                <AppIcon name={chk.ok ? 'check' : 'x'} size={10} color={chk.ok ? colors.successText : colors.textMuted} strokeWidth={2.5} />
              </View>
              <Text style={{ color: chk.ok ? colors.textPrimary : colors.textMuted, fontSize: 12, fontWeight: chk.ok ? '600' : '400' }} numberOfLines={1}>
                {chk.label}
              </Text>
            </View>
          ))}
        </View>

        {isWide ? (
          <View style={{ marginTop: 16 }}>
            <CustomButton
              title={
                publishOption === 'draft'
                  ? 'Save Draft & Add Questions'
                  : publishOption === 'schedule'
                  ? 'Schedule & Add Questions'
                  : 'Create Quiz & Add Questions'
              }
              onPress={handleSubmit}
              disabled={!canCreateQuiz}
              variant={publishOption === 'draft' ? 'secondary' : 'primary'}
            />
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={{ flexDirection: isWide ? 'row' : 'column', gap: 18, alignItems: 'flex-start' }}>
      {/* Main Interactive Studio Column */}
      <View style={{ flex: isWide ? 1.65 : undefined, width: '100%' }}>
        {/* 01. CLASS SELECTION FIRST */}
        <View style={[styles.sectionCard, { backgroundColor: cardBg, borderColor }]}>
          <SectionHeader
            step="01"
            label="Select Target Class"
            subtitle="Choose the class first to load its syllabus subjects"
          />

          <View style={styles.classGrid}>
            {CLASS_LEVELS.map((cls) => {
              const strCls = String(cls);
              const isSelected = classLevel === strCls;
              const subjectCount = getSubjectsForClass(cls).length;
              const isAssigned = teacherAssignedClasses.includes(cls);

              return (
                <Pressable
                  key={cls}
                  onPress={() => handleClassLevelChange(strCls)}
                  style={({ pressed }) => [
                    styles.classCard,
                    {
                      backgroundColor: isSelected
                        ? (isDark ? 'rgba(59, 130, 246, 0.2)' : '#EFF6FF')
                        : subtleSurface,
                      borderColor: isSelected ? colors.primary : borderColor,
                      borderWidth: isSelected ? 2 : 1,
                      opacity: pressed ? 0.9 : 1,
                    },
                    Platform.OS === 'web' ? ({ cursor: 'pointer', transition: 'all 140ms ease' } as any) : null,
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <Text style={{ color: isSelected ? colors.primary : colors.textPrimary, fontWeight: '800', fontSize: 16 }}>
                      Class {cls}
                    </Text>
                    {isSelected ? (
                      <View style={[styles.selectedCheck, { backgroundColor: colors.primary }]}>
                        <AppIcon name="check" size={11} color="#FFFFFF" strokeWidth={3} />
                      </View>
                    ) : null}
                  </View>
                  <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>
                    {subjectCount} subjects
                  </Text>
                  {isAssigned ? (
                    <View style={[styles.assignedBadge, { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.22)' : '#E0E7FF' }]}>
                      <Text style={{ color: colors.secondary, fontSize: 10, fontWeight: '800' }}>YOUR CLASS</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 02. SUBJECT (FILTERED BY CLASS) & QUIZ IDENTITY */}
        <View style={[styles.sectionCard, { backgroundColor: cardBg, borderColor }]}>
          <SectionHeader
            step="02"
            label={`Subject & Quiz Details`}
            subtitle={`Showing ${classSubjectPresets.length} syllabus subjects for Class ${selectedClassLevel}`}
          />

          {subjectNotice ? (
            <Toast
              variant="warning"
              message={subjectNotice}
              onDismiss={() => setSubjectNotice('')}
            />
          ) : null}

          {teacherAssignedSubjectsForClass.length > 0 && (
            <View style={{ marginBottom: 12 }}>
              <Text style={[styles.microLabel, { color: colors.secondary }]}>
                YOUR ASSIGNED SUBJECTS FOR CLASS {selectedClassLevel}
              </Text>
              <View style={styles.chipRow}>
                {teacherAssignedSubjectsForClass.map((subj) => {
                  const active = !useCustomSubject && subject === subj;
                  return (
                    <Pressable
                      key={`assigned-${subj}`}
                      onPress={() => handleSelectSubject(subj)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.secondary : isDark ? 'rgba(99, 102, 241, 0.14)' : '#EEF2FF',
                          borderColor: active ? colors.secondary : 'rgba(99, 102, 241, 0.4)',
                        },
                      ]}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : colors.secondary, fontWeight: '700', fontSize: 12 }}>
                        {subj}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          <View style={styles.subjectHeaderRow}>
            <Text style={[styles.microLabel, { color: colors.textSecondary, marginBottom: 0 }]}>
              CLASS {selectedClassLevel} SYLLABUS SUBJECTS *
            </Text>
            <Pressable onPress={() => setUseCustomSubject((prev) => !prev)}>
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                {useCustomSubject ? 'Choose from syllabus' : '+ Custom subject'}
              </Text>
            </Pressable>
          </View>

          <View style={[styles.chipRow, { marginTop: 8, marginBottom: 14 }]}>
            {classSubjectPresets.map((preset) => {
              const active = !useCustomSubject && subject === preset;
              return (
                <Pressable
                  key={preset}
                  onPress={() => handleSelectSubject(preset)}
                  style={({ pressed }) => [
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primary : subtleSurface,
                      borderColor: active ? colors.primary : borderColor,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: active ? '700' : '600', fontSize: 12 }}>
                    {preset}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {useCustomSubject ? (
            <CustomInput
              value={subject}
              onChangeText={(val) => {
                setSubject(val);
                setError('');
              }}
              placeholder={`Enter custom topic/subject for Class ${selectedClassLevel}`}
              label="Custom Subject Name *"
            />
          ) : null}

          <CustomInput
            value={title}
            onChangeText={(val) => {
              setTitle(val);
              setError('');
            }}
            placeholder={subject ? `e.g. ${subject} — Chapter 1 Test` : 'e.g. Quadratic Equations Assessment'}
            label="Quiz Title *"
          />

          <CustomInput
            value={description}
            onChangeText={setDescription}
            placeholder="Brief topic summary or instructions shown on quiz card (optional)"
            label="Description"
            type="textarea"
            numberOfLines={2}
            style={{ marginBottom: 0 }}
          />
        </View>

        {/* 03. TEMPLATES, TIMING & SCORING */}
        <View style={[styles.sectionCard, { backgroundColor: cardBg, borderColor }]}>
          <SectionHeader
            step="03"
            label="Format, Timing & Scoring"
            subtitle="Pick a quick preset or customize duration, difficulty, and marks"
          />

          <Text style={[styles.microLabel, { color: colors.textSecondary }]}>QUIZ PRESET</Text>
          <View style={[styles.templateGrid, { marginBottom: 16 }]}>
            {(
              [
                { id: 'quick-test', title: 'Quick Practice', meta: '15m • Easy • Review On', icon: 'bolt' as const },
                { id: 'standard', title: 'Standard Quiz', meta: '25m • Medium • Shuffled', icon: 'layers' as const },
                { id: 'exam-mode', title: 'Exam Mode', meta: '45m • Hard • -1 Negative', icon: 'shield' as const },
              ] as const
            ).map((tpl) => {
              const active = activeTemplate === tpl.id;
              return (
                <Pressable
                  key={tpl.id}
                  onPress={() => applyTemplate(tpl.id)}
                  style={[
                    styles.templateCard,
                    {
                      backgroundColor: active ? (isDark ? 'rgba(59, 130, 246, 0.16)' : '#EFF6FF') : subtleSurface,
                      borderColor: active ? colors.primary : borderColor,
                      borderWidth: active ? 1.5 : 1,
                    },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <AppIcon name={tpl.icon} size={14} color={active ? colors.primary : colors.textSecondary} />
                    <Text style={{ color: active ? colors.primary : colors.textPrimary, fontWeight: '700', fontSize: 13 }}>
                      {tpl.title}
                    </Text>
                  </View>
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>{tpl.meta}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.fieldLabel, { color: colors.textPrimary, fontSize: fontSize.sm }]}>Time Limit (Minutes)</Text>
          <View style={[styles.chipRow, { marginBottom: 10 }]}>
            {[10, 15, 20, 30, 45, 60].map((minutes) => {
              const active = timeLimitMinutes === String(minutes);
              return (
                <Pressable
                  key={minutes}
                  onPress={() => {
                    setTimeLimitMinutes(String(minutes));
                    setActiveTemplate(null);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primary : subtleSurface,
                      borderColor: active ? colors.primary : borderColor,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: active ? '700' : '600', fontSize: 12 }}>
                    {minutes}m
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <CustomInput
            value={timeLimitMinutes}
            onChangeText={(val) => {
              setTimeLimitMinutes(val.replace(/\D/g, ''));
              setActiveTemplate(null);
            }}
            type="number"
            placeholder="Custom minutes (1-240)"
            label="Custom Duration (Minutes)"
          />

          <Text style={[styles.fieldLabel, { color: colors.textPrimary, fontSize: fontSize.sm }]}>Difficulty Level</Text>
          <View style={[styles.rowWrap, { marginBottom: 14 }]}>
            {(
              [
                { key: 'easy', label: 'Easy', color: colors.success, bg: colors.successBg },
                { key: 'medium', label: 'Medium', color: colors.warning, bg: colors.warningBg },
                { key: 'hard', label: 'Hard', color: colors.error, bg: colors.errorBg },
              ] as const
            ).map((lvl) => {
              const active = difficulty === lvl.key;
              return (
                <Pressable
                  key={lvl.key}
                  onPress={() => handleDifficultyChange(lvl.key)}
                  style={[
                    styles.diffCard,
                    {
                      backgroundColor: active ? (isDark ? 'rgba(255,255,255,0.06)' : lvl.bg) : subtleSurface,
                      borderColor: active ? lvl.color : borderColor,
                      borderWidth: active ? 1.5 : 1,
                    },
                  ]}
                >
                  <Text style={{ color: active ? lvl.color : colors.textPrimary, fontWeight: '700', fontSize: 13 }}>
                    {lvl.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.rowWrap}>
            <View style={styles.halfField}>
              <CustomInput
                value={passPercentage}
                onChangeText={(v) => setPassPercentage(v.replace(/[^0-9.]/g, ''))}
                type="number"
                placeholder="40"
                label="Passing Score (%)"
                style={{ marginBottom: 0 }}
              />
            </View>
            <View style={styles.halfField}>
              <CustomInput
                value={negativeMarking}
                onChangeText={(v) => setNegativeMarking(v.replace(/[^0-9.]/g, ''))}
                type="number"
                placeholder="0"
                label="Negative Marks / Wrong"
                style={{ marginBottom: 0 }}
              />
            </View>
          </View>
        </View>

        {/* 04. PUBLISH & SCHEDULING */}
        <View style={[styles.sectionCard, { backgroundColor: cardBg, borderColor }]}>
          <SectionHeader
            step="04"
            label="Publishing & Schedule"
            subtitle="Control when students can see and attempt this quiz"
          />

          <View style={[styles.templateGrid, { marginBottom: publishOption === 'schedule' ? 14 : 0 }]}>
            {(
              [
                { id: 'publish', label: 'Publish Now', desc: 'Visible immediately', icon: 'send' as const },
                { id: 'schedule', label: 'Schedule', desc: 'Set start & close window', icon: 'calendar' as const },
                { id: 'draft', label: 'Save Draft', desc: 'Edit before publishing', icon: 'folder' as const },
              ] as const
            ).map((opt) => {
              const active = publishOption === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setPublishOption(opt.id)}
                  style={[
                    styles.templateCard,
                    {
                      backgroundColor: active ? (isDark ? 'rgba(59, 130, 246, 0.16)' : '#EFF6FF') : subtleSurface,
                      borderColor: active ? colors.primary : borderColor,
                      borderWidth: active ? 1.5 : 1,
                    },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                    <AppIcon name={opt.icon} size={14} color={active ? colors.primary : colors.textSecondary} />
                    <Text style={{ color: active ? colors.primary : colors.textPrimary, fontWeight: '700', fontSize: 13 }}>
                      {opt.label}
                    </Text>
                  </View>
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>{opt.desc}</Text>
                </Pressable>
              );
            })}
          </View>

          {publishOption === 'schedule' && (
            <View style={{ gap: 12 }}>
              <View>
                <Text style={[styles.fieldLabel, { color: colors.textPrimary, fontSize: fontSize.sm }]}>Launch Time</Text>
                <View style={styles.chipRow}>
                  {(['now', '1h', 'tomorrow', 'next-monday', 'custom'] as const).map((preset) => {
                    const active = launchPreset === preset;
                    return (
                      <Pressable
                        key={preset}
                        onPress={() => setLaunchPreset(preset)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? colors.primary : subtleSurface,
                            borderColor: active ? colors.primary : borderColor,
                          },
                        ]}
                      >
                        <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: active ? '700' : '600', fontSize: 12 }}>
                          {preset === 'now' && 'Immediately'}
                          {preset === '1h' && 'In 1 Hour'}
                          {preset === 'tomorrow' && 'Tomorrow 9 AM'}
                          {preset === 'next-monday' && 'Next Monday'}
                          {preset === 'custom' && 'Pick Date & Time'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {launchPreset === 'custom' && (
                  <View style={{ marginTop: 10 }}>
                    <DateTimePickerWrapper
                      label="Custom Launch Time"
                      value={customLaunchDate}
                      onChange={setCustomLaunchDate}
                      isDark={isDark}
                      colors={colors}
                    />
                  </View>
                )}
              </View>

              <View>
                <Text style={[styles.fieldLabel, { color: colors.textPrimary, fontSize: fontSize.sm }]}>Active Window</Text>
                <View style={styles.chipRow}>
                  {(['no-limit', '2h', '1d', '3d', '1w', 'custom'] as const).map((preset) => {
                    const active = durationPreset === preset;
                    return (
                      <Pressable
                        key={preset}
                        onPress={() => setDurationPreset(preset)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? colors.secondary : subtleSurface,
                            borderColor: active ? colors.secondary : borderColor,
                          },
                        ]}
                      >
                        <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: active ? '700' : '600', fontSize: 12 }}>
                          {preset === 'no-limit' && 'No Expiry'}
                          {preset === '2h' && '2 Hours'}
                          {preset === '1d' && '1 Day'}
                          {preset === '3d' && '3 Days'}
                          {preset === '1w' && '1 Week'}
                          {preset === 'custom' && 'Set Expiry'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {durationPreset === 'custom' && (
                  <View style={{ marginTop: 10 }}>
                    <DateTimePickerWrapper
                      label="Custom Expiry Time"
                      value={customExpiryDate || new Date()}
                      onChange={setCustomExpiryDate}
                      isDark={isDark}
                      colors={colors}
                    />
                  </View>
                )}
              </View>

              <View
                style={[
                  styles.livePreviewCard,
                  {
                    backgroundColor: isDark ? 'rgba(34, 197, 94, 0.12)' : colors.successBg,
                    borderColor: isDark ? 'rgba(34, 197, 94, 0.3)' : '#BBF7D0',
                  },
                ]}
              >
                <Text style={{ color: colors.successText, fontSize: 12, fontWeight: '700' }}>
                  {getCalculatedScheduleText()}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* 05. ADVANCED RULES (COLLAPSIBLE) */}
        <View style={[styles.sectionCard, { backgroundColor: cardBg, borderColor }]}>
          <Pressable
            onPress={() => setShowAdvanced((prev) => !prev)}
            style={styles.advancedToggleHeader}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View style={[styles.stepBadge, { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : colors.secondaryLight }]}>
                <Text style={{ color: colors.secondary, fontWeight: '800', fontSize: 11 }}>05</Text>
              </View>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontSize: fontSize.base }]}>
                  Rules & Advanced Settings
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  Shuffle questions, review permissions, instructions & tags
                </Text>
              </View>
            </View>
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
              {showAdvanced ? 'Hide' : 'Configure'}
            </Text>
          </Pressable>

          {showAdvanced && (
            <View style={{ marginTop: 14 }}>
              <Text style={[styles.fieldLabel, { color: colors.textPrimary, fontSize: fontSize.sm }]}>
                Instructions for Students
              </Text>
              <TextInput
                value={instructions}
                onChangeText={setInstructions}
                placeholder="Add quiz rules, allowed tools, or attempt guidance"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.multilineInput,
                  {
                    backgroundColor: subtleSurface,
                    borderColor,
                    color: colors.textPrimary,
                  },
                ]}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />

              <CustomInput
                value={tags}
                onChangeText={setTags}
                placeholder="algebra, chapter-2, revision"
                label="Tags (comma separated)"
              />

              <View style={styles.switchRow}>
                <Text style={[styles.switchText, { color: colors.textPrimary }]}>Shuffle question order</Text>
                <Pressable
                  onPress={() => setShuffleQuestions((prev) => !prev)}
                  style={[styles.toggleButton, shuffleQuestions ? styles.toggleOn : styles.toggleOff]}
                >
                  <Text style={styles.toggleLabel}>{shuffleQuestions ? 'ON' : 'OFF'}</Text>
                </Pressable>
              </View>

              <View style={[styles.switchRow, { marginBottom: 0 }]}>
                <Text style={[styles.switchText, { color: colors.textPrimary }]}>Allow answer review after submit</Text>
                <Pressable
                  onPress={() => setAllowReview((prev) => !prev)}
                  style={[styles.toggleButton, allowReview ? styles.toggleOn : styles.toggleOff]}
                >
                  <Text style={styles.toggleLabel}>{allowReview ? 'ON' : 'OFF'}</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {error ? <Toast variant="error" message={error} onDismiss={() => setError('')} /> : null}

        {!isWide ? (
          <View style={{ marginBottom: 14 }}>
            <LivePreviewCard />
          </View>
        ) : null}

        {!isWide ? (
          <CustomButton
            title={
              publishOption === 'draft'
                ? 'Save Draft & Add Questions'
                : publishOption === 'schedule'
                ? 'Schedule & Add Questions'
                : 'Create Quiz & Add Questions'
            }
            onPress={handleSubmit}
            disabled={!canCreateQuiz}
            variant={publishOption === 'draft' ? 'secondary' : 'primary'}
          />
        ) : null}
      </View>

      {/* Right Live Summary Panel on Tablet / Desktop */}
      {isWide ? (
        <View style={{ flex: 1, minWidth: 280 }}>
          <LivePreviewCard />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
    ...shadows.card,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  stepBadge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontWeight: '700',
  },
  microLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  fieldLabel: {
    fontWeight: '600',
    marginBottom: 8,
  },
  classGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  classCard: {
    flex: 1,
    minWidth: 96,
    borderRadius: radii.md,
    padding: 14,
    alignItems: 'flex-start',
  },
  selectedCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assignedBadge: {
    marginTop: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  subjectHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: radii.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 1,
  },
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  templateCard: {
    flex: 1,
    minWidth: 140,
    borderRadius: radii.md,
    padding: 12,
  },
  rowWrap: {
    flexDirection: 'row',
    gap: 10,
  },
  halfField: {
    flex: 1,
  },
  diffCard: {
    flex: 1,
    borderRadius: radii.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  livePreviewCard: {
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  advancedToggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  multilineInput: {
    minHeight: 84,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  switchText: {
    fontWeight: '600',
    fontSize: 13,
    flex: 1,
    marginRight: 10,
  },
  toggleButton: {
    minWidth: 54,
    borderRadius: 999,
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
  },
  toggleOn: {
    backgroundColor: '#16A34A',
    borderColor: '#15803D',
  },
  toggleOff: {
    backgroundColor: '#94A3B8',
    borderColor: '#64748B',
  },
  toggleLabel: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  previewCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  previewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  previewMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  previewMetricItem: {
    flex: 1,
  },
  checkDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
