import React, { useEffect, useState } from 'react';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { signOut } from 'firebase/auth';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { CustomInput } from '../../components/common/CustomInput';
import { CustomButton } from '../../components/common/CustomButton';
import { FadeInView } from '../../components/common/Motion';
import { Toast } from '../../components/common/Toast';
import { AppIcon } from '../../components/common/AppIcon';
import { ValidationUtils } from '../../services/utils/ValidationUtils';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { firebaseAuth } from '../../firebase/config';
import { SessionService } from '../../services/auth/SessionService';
import { TeacherProfileService } from '../../services/teacher/TeacherProfileService';
import { StudentService } from '../../services/teacher/StudentService';
import { PerformanceService } from '../../services/analytics/PerformanceService';
import { clearAuth } from '../../store/slices/authSlice';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { StudentPerformanceAnalytics, StudentProfileUpdateRequest } from '../../types/models';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';

export function ProfileScreen() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const { fontSize, spacing, containerPadding, isTablet } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const user = useAppSelector((state) => state.auth.user);
  const [username, setUsername] = useState(user?.username ?? '');
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber ?? '');
  const [parentName, setParentName] = useState(user?.parentName ?? '');
  const [parentMobileNumber, setParentMobileNumber] = useState(user?.parentMobileNumber ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [analytics, setAnalytics] = useState<StudentPerformanceAnalytics | null>(null);
  const [pendingRequest, setPendingRequest] = useState<StudentProfileUpdateRequest | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.id) {
        return;
      }

      if (user.role === 'student') {
        const [studentProfile, studentAnalytics, pendingProfileReq] = await Promise.all([
          StudentService.getStudentByUsername(user.username),
          PerformanceService.getStudentPerformance(user.id),
          StudentService.getStudentPendingProfileRequest(user.username),
        ]);

        if (studentProfile) {
          setUsername(studentProfile.username ?? user.username);
          setFullName(studentProfile.fullName ?? user.fullName);
          setMobileNumber(studentProfile.mobileNumber ?? '');
          setParentName(studentProfile.parentName ?? '');
          setParentMobileNumber(studentProfile.parentMobileNumber ?? '');
          setEmail(studentProfile.email ?? '');
          setAddress(studentProfile.address ?? '');
        }

        setPendingRequest(pendingProfileReq);
        setAnalytics(studentAnalytics);
        return;
      }

      const profile = await TeacherProfileService.getProfile(user.id);
      if (profile) {
        setUsername((profile.username as string) ?? user.username);
        setFullName((profile.fullName as string) ?? user.fullName);
      }
    };

    loadProfile();
  }, [user?.fullName, user?.id, user?.role, user?.username]);

  const onSave = async () => {
    if (!user?.id || !user?.username) {
      return;
    }

    setError('');
    setMessage('');

    if (!ValidationUtils.isRequired(fullName)) {
      setError('Full name is required.');
      return;
    }

    if (user.role === 'student') {
      if (mobileNumber.trim().length > 0 && !ValidationUtils.isValidPhone(mobileNumber)) {
        setError('Mobile number must be exactly 10 digits.');
        return;
      }
      if (parentMobileNumber.trim().length > 0 && !ValidationUtils.isValidPhone(parentMobileNumber)) {
        setError('Parent mobile number must be exactly 10 digits.');
        return;
      }
      if (!ValidationUtils.isValidEmail(email)) {
        setError('Please enter a valid email address.');
        return;
      }
    }

    setIsSaving(true);
    try {
      if (user.role === 'student') {
        await StudentService.submitProfileUpdateRequest(user.id, user.username, {
          fullName: fullName.trim(),
          mobileNumber,
          parentName: parentName.trim(),
          parentMobileNumber,
          email: email.trim(),
          address: address.trim(),
        });
        const latestPending = await StudentService.getStudentPendingProfileRequest(user.username);
        setPendingRequest(latestPending);
        setMessage('Changes submitted for teacher approval. Your profile will update once a teacher approves.');
        return;
      }

      await TeacherProfileService.saveProfile(user.id, {
        username: username.trim(),
        fullName: fullName.trim(),
      });
      setMessage('Profile updated successfully.');
    } catch (saveErr) {
      setError(saveErr instanceof Error ? saveErr.message : 'Unable to submit profile update.');
    } finally {
      setIsSaving(false);
    }
  };

  const onLogout = async () => {
    try {
      await SessionService.clearToken();
      await signOut(firebaseAuth);
    } catch {
      // Proceed with local session reset even if remote sign-out fails.
    }

    dispatch(clearAuth());
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'RoleSelection' as never }],
      }),
    );
  };

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#160629' : colors.background }]}>
      <ScrollView
        style={{ paddingHorizontal: containerPadding }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <FadeInView
          duration={240}
          style={{
            maxWidth: isTablet ? 520 : '100%',
            alignSelf: 'center',
            width: '100%',
            paddingVertical: spacing.lg,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: spacing.xs }}>
            <View style={[styles.avatarBadge, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.16)' : colors.primaryLight }]}>
              <AppIcon name="user" size={20} color={colors.primary} />
            </View>
            <Text style={{ fontSize: fontSize['2xl'], fontWeight: '800', color: colors.textPrimary }}>
              Profile
            </Text>
          </View>
          <Text
            style={{
              fontSize: fontSize.sm,
              marginBottom: spacing.lg,
              color: colors.textSecondary,
              lineHeight: fontSize.sm * 1.5,
            }}
          >
            {user?.role === 'student'
              ? 'View your details and score summary. Any profile edits require teacher approval before taking effect.'
              : 'Manage your teacher profile details'}
          </Text>

          {user?.role === 'student' ? (
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
              <View style={[styles.scoreCard, { backgroundColor: cardBg, borderColor }]}>
                <Text style={[styles.scoreLabel, { color: colors.textSecondary }]}>Average</Text>
                <Text style={[styles.scoreValue, { color: colors.primary }]}>{analytics?.averageScore ?? 0}%</Text>
              </View>
              <View style={[styles.scoreCard, { backgroundColor: cardBg, borderColor }]}>
                <Text style={[styles.scoreLabel, { color: colors.textSecondary }]}>Attempts</Text>
                <Text style={[styles.scoreValue, { color: colors.textPrimary }]}>{analytics?.attemptsCount ?? 0}</Text>
              </View>
              <View style={[styles.scoreCard, { backgroundColor: cardBg, borderColor }]}>
                <Text style={[styles.scoreLabel, { color: colors.textSecondary }]}>Pass Rate</Text>
                <Text style={[styles.scoreValue, { color: colors.success }]}>{analytics?.passRate ?? 0}%</Text>
              </View>
            </View>
          ) : null}

          {user?.role === 'student' && pendingRequest ? (
            <View
              style={[
                styles.pendingCard,
                {
                  backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : colors.warningBg,
                  borderColor: colors.warning,
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <AppIcon name="clock" size={16} color={colors.warningText} />
                <Text style={{ color: colors.warningText, fontWeight: '800', fontSize: fontSize.sm }}>
                  Pending Teacher Approval
                </Text>
              </View>
              <Text style={{ color: colors.warningText, fontSize: fontSize.xs, lineHeight: 18 }}>
                Submitted on {new Date(pendingRequest.requestedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}.
                Requested name: {pendingRequest.requestedChanges.fullName}
                {pendingRequest.requestedChanges.mobileNumber ? ` • Mobile: ${pendingRequest.requestedChanges.mobileNumber}` : ''}
              </Text>
            </View>
          ) : null}

          <View style={[styles.formCard, { backgroundColor: cardBg, borderColor }]}>
            <CustomInput value={fullName} onChangeText={setFullName} placeholder="Full name" label="Full Name" />
            <CustomInput
              value={username}
              onChangeText={setUsername}
              placeholder="Username"
              label="Username"
              disabled={user?.role === 'student'}
              helperText={user?.role === 'student' ? 'Username cannot be changed' : undefined}
            />

            {user?.role === 'student' ? (
              <>
                <CustomInput
                  value={mobileNumber}
                  onChangeText={setMobileNumber}
                  placeholder="10-digit mobile number"
                  label="Mobile Number"
                  type="phone"
                  maxLength={10}
                />
                <CustomInput value={parentName} onChangeText={setParentName} placeholder="Parent name" label="Parent Name" />
                <CustomInput
                  value={parentMobileNumber}
                  onChangeText={setParentMobileNumber}
                  placeholder="10-digit parent mobile"
                  label="Parent Mobile Number"
                  type="phone"
                  maxLength={10}
                />
                <CustomInput value={email} onChangeText={setEmail} placeholder="Email" label="Email" type="email" />
                <CustomInput value={address} onChangeText={setAddress} placeholder="Address" label="Address" style={{ marginBottom: 0 }} />
              </>
            ) : null}
          </View>

          {error ? <Toast variant="error" message={error} onDismiss={() => setError('')} /> : null}
          {message ? <Toast variant="success" message={message} onDismiss={() => setMessage('')} /> : null}

          <CustomButton
            title={
              isSaving
                ? 'Submitting...'
                : user?.role === 'student'
                ? 'Request Teacher Approval'
                : 'Save Profile'
            }
            loading={isSaving}
            onPress={onSave}
          />

          <View style={{ marginTop: spacing.xs }}>
            <CustomButton title="Logout" variant="secondary" onPress={onLogout} />
          </View>
        </FadeInView>
      </ScrollView>
      <ThemeToggle />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  avatarBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: 12,
    alignItems: 'center',
    ...shadows.card,
  },
  scoreLabel: {
    fontSize: 12,
    marginBottom: 4,
    fontWeight: '600',
  },
  scoreValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  pendingCard: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: 12,
    marginBottom: 14,
  },
  formCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: 16,
    marginBottom: 14,
    ...shadows.card,
  },
});
