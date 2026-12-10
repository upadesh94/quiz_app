import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CustomButton } from '../../components/common/CustomButton';
import { CustomInput } from '../../components/common/CustomInput';
import { FadeInView } from '../../components/common/Motion';
import { Toast } from '../../components/common/Toast';
import { RootStackParamList } from '../../navigation/types';
import { AuthService } from '../../services/auth/AuthService';
import { ErrorHandler } from '../../services/utils/ErrorHandler';
import { ValidationUtils } from '../../services/utils/ValidationUtils';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

const ALL_SUBJECT_OPTIONS = ['Mathematics', 'Science', 'Physics', 'Chemistry', 'Biology', 'English', 'Social Studies', 'Computer Science'];
const MAX_DOB_DATE = new Date();

export function RegisterScreen({ navigation, route }: Props) {
  const { fontSize, spacing, containerPadding, isTablet } = useResponsive();
  const { colors, isDark } = useAppTheme();

  // Common Fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [address, setAddress] = useState('');

  // Student Fields
  const [classLevel, setClassLevel] = useState('10');
  const [parentName, setParentName] = useState('');
  const [parentMobileNumber, setParentMobileNumber] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('other');

  // Teacher Specific Fields
  const [qualification, setQualification] = useState('M.Sc Mathematics');
  const [assignedClasses, setAssignedClasses] = useState<number[]>([8, 9, 10]);
  const [teachingSubjects, setTeachingSubjects] = useState<string[]>(['Mathematics', 'Science']);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const isTeacher = route.params.role === 'teacher';
  const isStudent = route.params.role === 'student';

  const cardSurface = isDark ? 'rgba(15, 10, 44, 0.88)' : colors.card;
  const cardBorder = isDark ? 'rgba(168, 85, 247, 0.28)' : colors.border;

  const confirmPasswordError =
    confirmPassword.length > 0 && password !== confirmPassword
      ? 'Passwords do not match'
      : undefined;

  const toggleAssignedClass = (cls: number) => {
    setAssignedClasses((prev) =>
      prev.includes(cls) ? (prev.length > 1 ? prev.filter((c) => c !== cls) : prev) : [...prev, cls].sort()
    );
  };

  const toggleTeachingSubject = (subj: string) => {
    setTeachingSubjects((prev) =>
      prev.includes(subj) ? (prev.length > 1 ? prev.filter((s) => s !== subj) : prev) : [...prev, subj]
    );
  };

  const onRegister = async () => {
    setIsLoading(true);
    setError('');
    setMessage('');

    if (!ValidationUtils.isRequired(fullName) || !ValidationUtils.isRequired(username)) {
      setError('Full name and username are required.');
      setIsLoading(false);
      return;
    }

    if (!ValidationUtils.isPasswordStrong(password)) {
      setError('Password must be at least 6 characters.');
      setIsLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter your password to confirm.');
      setIsLoading(false);
      return;
    }

    if (!ValidationUtils.isValidPhone(mobileNumber)) {
      setError('Mobile number must be exactly 10 digits.');
      setIsLoading(false);
      return;
    }

    if (isStudent && parentMobileNumber.trim().length > 0 && !ValidationUtils.isValidPhone(parentMobileNumber)) {
      setError('Parent mobile number must be exactly 10 digits.');
      setIsLoading(false);
      return;
    }

    if (!ValidationUtils.isValidEmail(email)) {
      setError('Please enter a valid email address.');
      setIsLoading(false);
      return;
    }

    try {
      const result = await AuthService.register({
        username: username.trim(),
        password,
        fullName: fullName.trim(),
        role: route.params.role,
        classLevel: isStudent ? (Number(classLevel) as 8 | 9 | 10) : undefined,
        mobileNumber,
        parentName: isStudent ? parentName.trim() : undefined,
        parentMobileNumber: isStudent ? parentMobileNumber : undefined,
        email: email.trim(),
        address: address.trim(),
        rollNumber: rollNumber.trim(),
        admissionNumber: admissionNumber.trim(),
        dateOfBirth,
        gender: gender as 'male' | 'female' | 'other',
        assignedClasses: isTeacher ? assignedClasses : undefined,
        teachingSubjects: isTeacher ? teachingSubjects : undefined,
        qualification: isTeacher ? qualification.trim() : undefined,
      });

      if (result.requiresApproval && isStudent) {
        setMessage('Registration request submitted. Please wait for teacher approval before login.');
        return;
      }

      navigation.replace('Login', { role: route.params.role });
    } catch (registrationError) {
      setError(ErrorHandler.toMessage(registrationError));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: isDark ? '#160629' : '#eef7ff' }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.container, { paddingHorizontal: containerPadding }]}>
        <FadeInView
          duration={250}
          style={{
            maxWidth: isTablet ? 560 : '100%',
            alignSelf: 'center',
            width: '100%',
          }}
        >
          <Pressable
            onPress={() => navigation.replace('Login', { role: route.params.role })}
            style={({ pressed }) => [
              styles.backPill,
              {
                backgroundColor: isDark ? 'rgba(168, 85, 247, 0.16)' : '#ffffff',
                borderColor: cardBorder,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text style={{ color: isDark ? '#d8b4fe' : colors.primary, fontWeight: '700', fontSize: fontSize.sm }}>
              ← Back to Login
            </Text>
          </Pressable>

          <Text
            style={{
              fontSize: fontSize['3xl'],
              fontWeight: '800',
              marginBottom: spacing.xs,
              color: isDark ? '#FFFFFF' : '#0f172a',
            }}
          >
            Create {isTeacher ? 'Teacher' : 'Student'} Account
          </Text>
          <Text
            style={{
              fontSize: fontSize.base,
              marginBottom: spacing.lg,
              color: isDark ? '#cbd5e1' : '#334155',
              lineHeight: fontSize.base * 1.5,
            }}
          >
            {isTeacher ? 'Fill in your teaching details, assigned classes, and credentials' : 'Create your account to start taking quizzes'}
          </Text>

          {/* Section 1: Account Credentials */}
          <View style={[styles.sectionCard, { backgroundColor: cardSurface, borderColor: cardBorder, padding: spacing.md, marginBottom: spacing.md }]}>
            <Text style={[styles.sectionTitle, { color: isDark ? '#d8b4fe' : colors.primary, fontSize: fontSize.sm }]}>
              ACCOUNT CREDENTIALS
            </Text>
            <CustomInput
              label="Full Name *"
              value={fullName}
              onChangeText={setFullName}
              placeholder={isTeacher ? 'e.g. Dr. Rajesh Kumar' : 'Enter your full name'}
            />
            <CustomInput
              label="Username *"
              value={username}
              onChangeText={setUsername}
              placeholder="Choose username"
            />
            <CustomInput
              label="Password *"
              value={password}
              onChangeText={setPassword}
              placeholder="Minimum 6 characters"
              helperText={password.length > 0 && password.length < 6 ? 'Use at least 6 characters' : undefined}
              secureTextEntry
            />
            <CustomInput
              label="Confirm Password *"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password to confirm"
              error={confirmPasswordError}
              secureTextEntry
            />
          </View>

          {/* TEACHER SPECIFIC FIELDS */}
          {isTeacher ? (
            <View style={[styles.sectionCard, { backgroundColor: cardSurface, borderColor: cardBorder, padding: spacing.md, marginBottom: spacing.md }]}>
              <Text style={[styles.sectionTitle, { color: isDark ? '#d8b4fe' : colors.primary, fontSize: fontSize.sm }]}>
                TEACHING PROFILE
              </Text>
              <CustomInput
                label="Qualification / Designation *"
                value={qualification}
                onChangeText={setQualification}
                placeholder="e.g. M.Sc Mathematics, B.Ed"
              />
              <CustomInput
                label="Mobile Number *"
                type="phone"
                maxLength={10}
                value={mobileNumber}
                onChangeText={setMobileNumber}
                placeholder="Enter 10-digit mobile number"
              />
              <CustomInput
                label="Email Address"
                type="email"
                value={email}
                onChangeText={setEmail}
                placeholder="e.g. rajesh@quizmaster.com"
              />

              {/* Multi-Class Teaching Selector */}
              <Text style={{ color: isDark ? '#d8b4fe' : '#0f172a', fontSize: fontSize.sm, fontWeight: '700', marginTop: spacing.xs, marginBottom: spacing.xs }}>
                Classes You Teach (Select one or multiple):
              </Text>
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
                {[8, 9, 10].map((cls) => {
                  const isSelected = assignedClasses.includes(cls);
                  return (
                    <Pressable
                      key={cls}
                      onPress={() => toggleAssignedClass(cls)}
                      style={{
                        flex: 1,
                        paddingVertical: spacing.sm,
                        alignItems: 'center',
                        borderRadius: 14,
                        borderWidth: 2,
                        backgroundColor: isSelected
                          ? (isDark ? 'rgba(168, 85, 247, 0.3)' : '#dbeafe')
                          : (isDark ? 'rgba(15, 10, 44, 0.88)' : '#ffffff'),
                        borderColor: isSelected
                          ? (isDark ? '#a855f7' : '#2563eb')
                          : (isDark ? 'rgba(168, 85, 247, 0.3)' : '#cbd5e1'),
                      }}
                    >
                      <Text style={{
                        fontWeight: isSelected ? '800' : '600',
                        color: isSelected
                          ? (isDark ? '#ffffff' : '#1e40af')
                          : (isDark ? '#94a3b8' : '#64748b')
                      }}>
                        {isSelected ? '✓ ' : ''}Class {cls}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Multi-Subject Selection */}
              <Text style={{ color: isDark ? '#d8b4fe' : '#0f172a', fontSize: fontSize.sm, fontWeight: '700', marginBottom: spacing.xs }}>
                Subjects You Teach:
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.xs }}>
                {ALL_SUBJECT_OPTIONS.map((subj) => {
                  const isSelected = teachingSubjects.includes(subj);
                  return (
                    <Pressable
                      key={subj}
                      onPress={() => toggleTeachingSubject(subj)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 10,
                        borderWidth: 1.5,
                        backgroundColor: isSelected
                          ? (isDark ? 'rgba(168, 85, 247, 0.25)' : '#e0e7ff')
                          : (isDark ? '#0f172a' : '#ffffff'),
                        borderColor: isSelected
                          ? (isDark ? '#a855f7' : '#4f46e5')
                          : (isDark ? 'rgba(148, 163, 184, 0.2)' : '#cbd5e1'),
                      }}
                    >
                      <Text style={{
                        fontSize: fontSize.xs,
                        fontWeight: isSelected ? '800' : '500',
                        color: isSelected
                          ? (isDark ? '#f3e8ff' : '#4338ca')
                          : (isDark ? '#94a3b8' : '#64748b')
                      }}>
                        {isSelected ? '✓ ' : ''}{subj}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* STUDENT SPECIFIC FIELDS */}
          {isStudent ? (
            <>
              <View style={[styles.sectionCard, { backgroundColor: cardSurface, borderColor: cardBorder, padding: spacing.md, marginBottom: spacing.md }]}>
                <Text style={[styles.sectionTitle, { color: isDark ? '#d8b4fe' : colors.primary, fontSize: fontSize.sm }]}>
                  CLASS & ACADEMIC INFO
                </Text>

                <Text style={{ color: isDark ? '#d8b4fe' : '#0f172a', fontSize: fontSize.sm, fontWeight: '700', marginBottom: spacing.xs }}>
                  Select Class *
                </Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
                  {[8, 9, 10].map((cls) => {
                    const isSelected = classLevel === String(cls);
                    return (
                      <Pressable
                        key={cls}
                        onPress={() => setClassLevel(String(cls))}
                        style={{
                          flex: 1,
                          paddingVertical: spacing.sm,
                          alignItems: 'center',
                          borderRadius: 14,
                          borderWidth: 2,
                          backgroundColor: isSelected
                            ? (isDark ? 'rgba(168, 85, 247, 0.3)' : '#dbeafe')
                            : (isDark ? 'rgba(15, 10, 44, 0.88)' : '#ffffff'),
                          borderColor: isSelected
                            ? (isDark ? '#a855f7' : '#2563eb')
                            : (isDark ? 'rgba(168, 85, 247, 0.3)' : '#cbd5e1'),
                        }}
                      >
                        <Text style={{
                          fontWeight: isSelected ? '800' : '600',
                          color: isSelected
                            ? (isDark ? '#ffffff' : '#1e40af')
                            : (isDark ? '#94a3b8' : '#64748b')
                        }}>
                          {isSelected ? '✓ ' : ''}Class {cls}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <CustomInput
                  label="Roll Number"
                  value={rollNumber}
                  onChangeText={setRollNumber}
                  placeholder="Optional"
                />
                <CustomInput
                  label="Admission Number"
                  value={admissionNumber}
                  onChangeText={setAdmissionNumber}
                  placeholder="Optional"
                />
              </View>

              <View style={[styles.sectionCard, { backgroundColor: cardSurface, borderColor: cardBorder, padding: spacing.md, marginBottom: spacing.md }]}>
                <Text style={[styles.sectionTitle, { color: isDark ? '#d8b4fe' : colors.primary, fontSize: fontSize.sm }]}>
                  CONTACT & PERSONAL DETAILS
                </Text>
                <CustomInput
                  label="Mobile Number *"
                  type="phone"
                  maxLength={10}
                  value={mobileNumber}
                  onChangeText={setMobileNumber}
                  placeholder="Enter 10-digit mobile number"
                />
                <CustomInput
                  label="Date of Birth"
                  value={dateOfBirth}
                  onChangeText={setDateOfBirth}
                  placeholder="Tap to pick Date of Birth"
                  type="date"
                  maxDate={MAX_DOB_DATE}
                />

                <Text style={{ color: isDark ? '#d8b4fe' : '#0f172a', fontSize: fontSize.sm, fontWeight: '600', marginBottom: spacing.xs }}>
                  Gender
                </Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
                  {['male', 'female', 'other'].map((item) => (
                    <Pressable
                      key={item}
                      onPress={() => setGender(item)}
                      style={{
                        flex: 1,
                        paddingVertical: spacing.sm,
                        alignItems: 'center',
                        borderRadius: 14,
                        borderWidth: 1,
                        backgroundColor: gender === item
                          ? (isDark ? 'rgba(168, 85, 247, 0.25)' : '#dbeafe')
                          : (isDark ? 'rgba(15, 10, 44, 0.88)' : '#ffffff'),
                        borderColor: gender === item
                          ? (isDark ? '#a855f7' : '#3b82f6')
                          : (isDark ? 'rgba(168, 85, 247, 0.4)' : '#93c5fd'),
                      }}
                    >
                      <Text style={{
                        fontWeight: gender === item ? '700' : '500',
                        color: gender === item
                          ? (isDark ? '#f3e8ff' : '#1d4ed8')
                          : (isDark ? '#cbd5e1' : '#475569')
                      }}>
                        {item.charAt(0).toUpperCase() + item.slice(1)}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <CustomInput
                  label="Parent/Guardian Name"
                  value={parentName}
                  onChangeText={setParentName}
                  placeholder="Parent name"
                />
                <CustomInput
                  label="Parent Mobile Number"
                  type="phone"
                  maxLength={10}
                  value={parentMobileNumber}
                  onChangeText={setParentMobileNumber}
                  placeholder="10-digit parent mobile (optional)"
                />
                <CustomInput
                  label="Email"
                  type="email"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Optional email"
                />
              </View>
            </>
          ) : null}

          <View style={[styles.sectionCard, { backgroundColor: cardSurface, borderColor: cardBorder, padding: spacing.md, marginBottom: spacing.md }]}>
            <CustomInput
              label="Address"
              value={address}
              onChangeText={setAddress}
              placeholder="Optional address"
              style={{ marginBottom: 0 }}
            />
          </View>

          {error ? (
            <Toast variant="error" message={error} onDismiss={() => setError('')} />
          ) : null}

          {message ? (
            <Toast variant="success" message={message} />
          ) : null}

          <CustomButton
            title={isLoading ? 'Creating Account...' : 'Create Account'}
            loading={isLoading}
            onPress={onRegister}
          />

          <View style={styles.footerLinkRow}>
            <Text style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: fontSize.sm }}>
              Already have an account?{' '}
            </Text>
            <Pressable onPress={() => navigation.replace('Login', { role: route.params.role })}>
              <Text style={{ color: isDark ? '#a78bfa' : colors.primary, fontWeight: '700', fontSize: fontSize.sm }}>
                Sign In
              </Text>
            </Pressable>
          </View>
        </FadeInView>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 28,
    minHeight: '100%',
  },
  backPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginBottom: 14,
  },
  sectionCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    ...shadows.card,
  },
  sectionTitle: {
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  footerLinkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 16,
  },
});
