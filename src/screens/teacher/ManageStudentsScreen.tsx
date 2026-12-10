import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CustomCard } from '../../components/common/CustomCard';
import { CustomInput } from '../../components/common/CustomInput';
import { CustomButton } from '../../components/common/CustomButton';
import { PasswordResetRequest, StudentPerformanceAnalytics, StudentProfileUpdateRequest, StudentRecord, StudentRegistrationRequest } from '../../types/models';
import { StudentService } from '../../services/teacher/StudentService';
import { PasswordResetService } from '../../services/auth/PasswordResetService';
import { ValidationUtils } from '../../services/utils/ValidationUtils';
import { useResponsive, getGridColumns } from '../../utils/responsive';
import { useAppSelector } from '../../hooks/useAppSelector';
import { PerformanceService } from '../../services/analytics/PerformanceService';
import { getSubjectsForClass } from '../../services/utils/Constants';
import { useAppTheme, radii } from '../../utils/theme';
import { AppIcon } from '../../components/common/AppIcon';
import { StudentDetailAnalyticsPanel } from '../../components/teacher/StudentDetailAnalyticsPanel';

export function ManageStudentsScreen() {
  const user = useAppSelector((state) => state.auth.user);
  const { fontSize, spacing, containerPadding, isTablet, isDesktop, screenWidth } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const numColumns = getGridColumns(screenWidth, isTablet);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentMobileNumber, setParentMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [section, setSection] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('other');
  const [classLevel, setClassLevel] = useState('8');
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [pendingRequests, setPendingRequests] = useState<StudentRegistrationRequest[]>([]);
  const [pendingProfileRequests, setPendingProfileRequests] = useState<StudentProfileUpdateRequest[]>([]);
  const [pendingResetRequests, setPendingResetRequests] = useState<PasswordResetRequest[]>([]);
  const [resetModalState, setResetModalState] = useState<{
    visible: boolean;
    request: PasswordResetRequest | null;
    newPassword: string;
    confirmPassword: string;
  }>({
    visible: false,
    request: null,
    newPassword: '',
    confirmPassword: '',
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<'all' | '8' | '9' | '10'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);
  const [selectedStudentForAnalysis, setSelectedStudentForAnalysis] = useState<StudentRecord | null>(null);
  const [selectedStudentAnalytics, setSelectedStudentAnalytics] = useState<StudentPerformanceAnalytics | null>(null);
  const [analysisSubjectFilter, setAnalysisSubjectFilter] = useState('all');

  const loadStudents = async () => {
    const [studentData, pendingData, profileReqData, resetData] = await Promise.all([
      StudentService.getStudentsByClass(),
      StudentService.getPendingRegistrationRequests(),
      StudentService.getPendingProfileUpdateRequests(),
      PasswordResetService.getPendingResetRequests('teacher'),
    ]);
    setStudents(studentData);
    setPendingRequests(pendingData);
    setPendingProfileRequests(profileReqData);
    setPendingResetRequests(resetData);
  };

  const handleResolveStudentReset = async () => {
    if (!resetModalState.request || !resetModalState.newPassword.trim()) {
      Alert.alert('Error', 'Please enter a valid new password.');
      return;
    }
    if (resetModalState.newPassword !== resetModalState.confirmPassword) {
      Alert.alert('Error', 'Passwords do not match. Please re-enter the password to confirm.');
      return;
    }
    try {
      await PasswordResetService.resolvePasswordReset(
        resetModalState.request.id,
        resetModalState.newPassword,
        user?.username || 'Teacher'
      );
      Alert.alert('Success', `Password for student @${resetModalState.request.username} updated successfully.`);
      setResetModalState({ visible: false, request: null, newPassword: '', confirmPassword: '' });
      loadStudents();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update student password.');
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const filteredStudents = useMemo(() => {
    const query = studentSearchQuery.trim().toLowerCase();

    return students
      .filter((student) => {
        if (classFilter !== 'all' && String(student.classLevel) !== classFilter) {
          return false;
        }

        if (statusFilter === 'active' && !student.isActive) {
          return false;
        }

        if (statusFilter === 'inactive' && student.isActive) {
          return false;
        }

        if (!query) {
          return true;
        }

        return (
          student.fullName.toLowerCase().includes(query) ||
          student.username.toLowerCase().includes(query) ||
          (student.rollNumber ?? '').toLowerCase().includes(query) ||
          (student.mobileNumber ?? '').toLowerCase().includes(query)
        );
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [students, studentSearchQuery, classFilter, statusFilter]);

  const loadStudentAnalytics = async (student: StudentRecord, subjectFilter: string) => {
    setError('');
    setIsAnalysisLoading(true);
    try {
      const analytics = await PerformanceService.getStudentPerformance(student.id, {
        subject: subjectFilter === 'all' ? undefined : subjectFilter,
      });
      setSelectedStudentAnalytics(analytics);
    } catch {
      setSelectedStudentAnalytics(null);
      setError('Unable to load student analytics right now.');
    } finally {
      setIsAnalysisLoading(false);
    }
  };

  const onAnalyzeStudent = async (student: StudentRecord) => {
    setSelectedStudentForAnalysis(student);
    setAnalysisSubjectFilter('all');
    await loadStudentAnalytics(student, 'all');
  };

  const onChangeAnalysisSubject = async (subj: string) => {
    setAnalysisSubjectFilter(subj);
    if (selectedStudentForAnalysis) {
      await loadStudentAnalytics(selectedStudentForAnalysis, subj);
    }
  };

  const onSearchAndAnalyze = async () => {
    const query = studentSearchQuery.trim().toLowerCase();
    if (!query) {
      setError('Enter student name, username, roll number, or mobile to search.');
      return;
    }

    const match = filteredStudents[0];
    if (!match) {
      setError('No matching student found for analysis.');
      return;
    }

    await onAnalyzeStudent(match);
  };

  const resetForm = () => {
    setUsername('');
    setFullName('');
    setPassword('');
    setMobileNumber('');
    setParentName('');
    setParentMobileNumber('');
    setEmail('');
    setAddress('');
    setRollNumber('');
    setSection('');
    setAdmissionNumber('');
    setDateOfBirth('');
    setGender('other');
    setClassLevel('8');
    setEditingStudentId(null);
  };

  const onEditStudent = (student: StudentRecord) => {
    setError('');
    setMessage('');
    setEditingStudentId(student.id);
    setFullName(student.fullName || '');
    setUsername(student.username || '');
    setPassword('');
    setMobileNumber(student.mobileNumber || '');
    setParentName(student.parentName || '');
    setParentMobileNumber(student.parentMobileNumber || '');
    setEmail(student.email || '');
    setAddress(student.address || '');
    setRollNumber(student.rollNumber || '');
    setSection(student.section || '');
    setAdmissionNumber(student.admissionNumber || '');
    setDateOfBirth(student.dateOfBirth || '');
    setGender(student.gender || 'other');
    setClassLevel(String(student.classLevel));
  };

  const onDeleteStudent = (student: StudentRecord) => {
    Alert.alert('Delete Student', `Are you sure you want to delete ${student.fullName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await StudentService.deleteStudent(student.id);
          setMessage('Student deleted successfully.');
          if (editingStudentId === student.id) {
            resetForm();
          }
          await loadStudents();
        },
      },
    ]);
  };

  const onApproveRequest = async (requestId: string) => {
    setError('');
    setMessage('');
    try {
      await StudentService.approveRegistrationRequest(requestId, user?.id ?? 'teacher');
      setMessage('Registration request approved and student account created.');
      await loadStudents();
    } catch (approveError) {
      setError(approveError instanceof Error ? approveError.message : 'Unable to approve request.');
    }
  };

  const onRejectRequest = async (requestId: string) => {
    setError('');
    setMessage('');
    try {
      await StudentService.rejectRegistrationRequest(requestId, 'Teacher rejected details.');
      setMessage('Registration request rejected.');
      await loadStudents();
    } catch (rejectError) {
      setError(rejectError instanceof Error ? rejectError.message : 'Unable to reject request.');
    }
  };

  const onApproveProfileRequest = async (requestId: string) => {
    setError('');
    setMessage('');
    try {
      await StudentService.approveProfileUpdateRequest(requestId, user?.username ?? user?.id ?? 'teacher');
      setMessage('Student profile changes approved and applied.');
      await loadStudents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to approve profile update.');
    }
  };

  const onRejectProfileRequest = async (requestId: string) => {
    setError('');
    setMessage('');
    try {
      await StudentService.rejectProfileUpdateRequest(requestId, user?.username ?? user?.id ?? 'teacher');
      setMessage('Student profile update request rejected.');
      await loadStudents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reject profile update.');
    }
  };

  const onSaveStudent = async () => {
    setError('');
    setMessage('');

    if (!ValidationUtils.isRequired(fullName) || !ValidationUtils.isRequired(username)) {
      setError('Student name and username are required.');
      return;
    }

    if (!editingStudentId && !ValidationUtils.isPasswordStrong(password)) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (editingStudentId && password.trim().length > 0 && !ValidationUtils.isPasswordStrong(password)) {
      setError('If provided, password must be at least 6 characters.');
      return;
    }

    if (!ValidationUtils.isValidPhone(mobileNumber)) {
      setError('Mobile number should be exactly 10 digits.');
      return;
    }

    if (parentMobileNumber.trim().length > 0 && !ValidationUtils.isValidPhone(parentMobileNumber)) {
      setError('Parent mobile number should be exactly 10 digits.');
      return;
    }

    if (!ValidationUtils.isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    const classLevelNumber = Number(classLevel);
    if (![8, 9, 10].includes(classLevelNumber)) {
      setError('Class should be 8, 9, or 10.');
      return;
    }

    const payload = {
      username,
      fullName,
      classLevel: classLevelNumber as 8 | 9 | 10,
      initialPassword: password,
      mobileNumber,
      parentName,
      parentMobileNumber,
      email,
      address,
      rollNumber,
      section,
      admissionNumber,
      dateOfBirth,
      gender: gender as 'male' | 'female' | 'other',
    };

    if (editingStudentId) {
      await StudentService.updateStudent(editingStudentId, {
        ...payload,
        initialPassword: password.trim().length > 0 ? password : undefined,
      });
      setMessage('Student information updated successfully.');
    } else {
      await StudentService.addStudent(payload);
      setMessage('Student added successfully.');
    }

    resetForm();
    await loadStudents();
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: isDark ? '#160629' : colors.background, paddingHorizontal: containerPadding }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View
        style={{
          maxWidth: isDesktop ? 1140 : isTablet ? 860 : '100%',
          alignSelf: 'center',
          width: '100%',
          paddingVertical: spacing.lg,
        }}
      >
        <Text
          style={{
            fontSize: fontSize['2xl'],
            fontWeight: '700',
            marginBottom: spacing.lg,
            color: isDark ? '#FFFFFF' : colors.textPrimary,
          }}
        >
          Manage Students
        </Text>

        {/* STUDENT PASSWORD RESET NOTIFICATIONS */}
        {pendingResetRequests.length > 0 && (
          <CustomCard style={{ backgroundColor: isDark ? 'rgba(239,68,68,0.12)' : '#fef2f2', borderColor: '#ef4444', borderWidth: 2, marginBottom: spacing.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ fontSize: fontSize.base, fontWeight: '800', color: '#ef4444', fontFamily: 'monospace' }}>
                STUDENT PASSWORD RESET REQUESTS ({pendingResetRequests.length})
              </Text>
            </View>
            <View style={{ gap: 10 }}>
              {pendingResetRequests.map((req) => (
                <View key={req.id} style={{ flexDirection: isTablet ? 'row' : 'column', justifyContent: 'space-between', alignItems: isTablet ? 'center' : 'stretch', backgroundColor: isDark ? '#0f172a' : '#ffffff', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#ef4444' }}>
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: isDark ? '#f8fafc' : '#0f172a' }}>{req.fullName} (@{req.username})</Text>
                    <Text style={{ fontSize: 11, color: isDark ? '#94a3b8' : '#64748b', fontFamily: 'monospace' }}>
                      CLASS {req.classLevel || 8} • REQUESTED: {new Date(req.requestedAt).toLocaleString()}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setResetModalState({ visible: true, request: req, newPassword: '', confirmPassword: '' })}
                    style={{ backgroundColor: '#ef4444', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, marginTop: isTablet ? 0 : 8, alignItems: 'center' }}
                  >
                    <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12, fontFamily: 'monospace' }}>Reset Password</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </CustomCard>
        )}

        <CustomCard>
          <Text style={{ fontSize: fontSize.lg, fontWeight: '700', marginBottom: spacing.md, color: isDark ? '#FFFFFF' : colors.textPrimary }}>
            Search and Filter Students
          </Text>

          <View style={{ flexDirection: isTablet ? 'row' : 'column', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <CustomInput
                label="Search Student by Name, Username, Roll No, or Mobile"
                value={studentSearchQuery}
                onChangeText={setStudentSearchQuery}
                placeholder="Type student name to view full info & charts..."
              />
            </View>
            <View style={{ flex: isTablet ? 0.35 : 1, justifyContent: 'flex-end', marginBottom: spacing.md }}>
              <CustomButton title="View Full Report" onPress={onSearchAndAnalyze} />
            </View>
          </View>

          {studentSearchQuery.trim().length > 0 && (
            <View style={{ marginBottom: spacing.md }}>
              <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>
                Matching Students ({filteredStudents.length}) — tap to inspect full details & charts:
              </Text>
              {filteredStudents.length === 0 ? (
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  No students match "{studentSearchQuery.trim()}".
                </Text>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {filteredStudents.slice(0, 8).map((stu) => {
                    const isSelected = selectedStudentForAnalysis?.id === stu.id;
                    return (
                      <Pressable
                        key={`match-${stu.id}`}
                        onPress={() => onAnalyzeStudent(stu)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: radii.pill,
                          borderWidth: 1,
                          backgroundColor: isSelected
                            ? colors.primary
                            : isDark
                            ? 'rgba(15, 23, 42, 0.7)'
                            : '#F8FAFC',
                          borderColor: isSelected ? colors.primary : colors.border,
                        }}
                      >
                        <AppIcon name="user" size={13} color={isSelected ? '#FFFFFF' : colors.primary} />
                        <Text
                          style={{
                            color: isSelected ? '#FFFFFF' : colors.textPrimary,
                            fontSize: 12,
                            fontWeight: '700',
                          }}
                        >
                          {stu.fullName} • Class {stu.classLevel}
                          {stu.rollNumber ? ` (#${stu.rollNumber})` : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          <Text style={{ color: isDark ? '#a78bfa' : colors.textPrimary, fontWeight: '700', marginBottom: spacing.xs }}>Class Filter</Text>
          <View style={styles.filterRow}>
            {['all', '8', '9', '10'].map((item) => (
              <Pressable
                key={item}
                onPress={() => setClassFilter(item as 'all' | '8' | '9' | '10')}
                style={[
                  styles.filterChip,
                  classFilter === item
                    ? (isDark ? styles.filterChipActiveDark : styles.filterChipActiveLight)
                    : (isDark ? styles.filterChipInactiveDark : styles.filterChipInactiveLight)
                ]}
              >
                <Text style={
                  classFilter === item
                    ? (isDark ? styles.filterChipTextActiveDark : styles.filterChipTextActiveLight)
                    : (isDark ? styles.filterChipTextInactiveDark : styles.filterChipTextInactiveLight)
                }>
                  {item === 'all' ? 'All' : `Class ${item}`}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={{ color: isDark ? '#a78bfa' : colors.textPrimary, fontWeight: '700', marginTop: spacing.sm, marginBottom: spacing.xs }}>Status Filter</Text>
          <View style={styles.filterRow}>
            {['all', 'active', 'inactive'].map((item) => (
              <Pressable
                key={item}
                onPress={() => setStatusFilter(item as 'all' | 'active' | 'inactive')}
                style={[
                  styles.filterChip,
                  statusFilter === item
                    ? (isDark ? styles.filterChipActiveDark : styles.filterChipActiveLight)
                    : (isDark ? styles.filterChipInactiveDark : styles.filterChipInactiveLight)
                ]}
              >
                <Text style={
                  statusFilter === item
                    ? (isDark ? styles.filterChipTextActiveDark : styles.filterChipTextActiveLight)
                    : (isDark ? styles.filterChipTextInactiveDark : styles.filterChipTextInactiveLight)
                }>
                  {item.charAt(0).toUpperCase() + item.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={{ color: isDark ? '#cbd5e1' : colors.textSecondary, fontSize: fontSize.sm, marginTop: spacing.sm }}>
            Showing {filteredStudents.length} of {students.length} students
          </Text>
        </CustomCard>

        {selectedStudentForAnalysis ? (
          <StudentDetailAnalyticsPanel
            student={selectedStudentForAnalysis}
            analytics={selectedStudentAnalytics}
            isLoading={isAnalysisLoading}
            subjectFilter={analysisSubjectFilter}
            onChangeSubjectFilter={onChangeAnalysisSubject}
            subjectOptions={Array.from(getSubjectsForClass(selectedStudentForAnalysis.classLevel))}
            onEditStudent={onEditStudent}
            onClose={() => {
              setSelectedStudentForAnalysis(null);
              setSelectedStudentAnalytics(null);
            }}
          />
        ) : null}

        <CustomCard>
          <Text
            style={{
              fontSize: fontSize.lg,
              fontWeight: '700',
              marginBottom: spacing.md,
              color: isDark ? '#FFFFFF' : colors.textPrimary,
            }}
          >
            Pending Student Requests ({pendingRequests.length})
          </Text>
          {pendingRequests.length === 0 ? (
            <Text style={{ color: isDark ? '#cbd5e1' : '#475569', fontSize: fontSize.sm }}>No pending requests.</Text>
          ) : (
            pendingRequests.map((request) => (
              <View key={request.id} style={[styles.requestItem, isDark && { backgroundColor: 'rgba(15, 10, 44, 0.5)', borderColor: 'rgba(168, 85, 247, 0.3)' }]}>
                <Text style={{ fontWeight: '700', color: isDark ? '#FFFFFF' : '#0f172a' }}>{request.fullName}</Text>
                <Text style={{ color: isDark ? '#cbd5e1' : '#334155', fontSize: fontSize.sm }}>Username: {request.username}</Text>
                <Text style={{ color: isDark ? '#cbd5e1' : '#334155', fontSize: fontSize.sm }}>Class: {request.classLevel}</Text>
                <Text style={{ color: isDark ? '#cbd5e1' : '#334155', fontSize: fontSize.sm }}>Mobile: {request.mobileNumber}</Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                  <Pressable
                    onPress={() => onApproveRequest(request.id)}
                    style={[styles.actionButton, styles.approveButton]}
                  >
                    <Text style={styles.actionButtonText}>Approve</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onRejectRequest(request.id)}
                    style={[styles.actionButton, styles.deleteButton]}
                  >
                    <Text style={styles.actionButtonText}>Reject</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </CustomCard>

        <CustomCard>
          <Text
            style={{
              fontSize: fontSize.lg,
              fontWeight: '700',
              marginBottom: spacing.md,
              color: isDark ? '#FFFFFF' : colors.textPrimary,
            }}
          >
            Pending Profile Update Requests ({pendingProfileRequests.length})
          </Text>
          {pendingProfileRequests.length === 0 ? (
            <Text style={{ color: isDark ? '#cbd5e1' : '#475569', fontSize: fontSize.sm }}>
              No pending profile change requests.
            </Text>
          ) : (
            pendingProfileRequests.map((req) => {
              const fields: Array<{ label: string; prev?: string; next?: string }> = [
                { label: 'Full Name', prev: req.previousValues?.fullName, next: req.requestedChanges.fullName },
                { label: 'Mobile', prev: req.previousValues?.mobileNumber, next: req.requestedChanges.mobileNumber },
                { label: 'Parent Name', prev: req.previousValues?.parentName, next: req.requestedChanges.parentName },
                { label: 'Parent Mobile', prev: req.previousValues?.parentMobileNumber, next: req.requestedChanges.parentMobileNumber },
                { label: 'Email', prev: req.previousValues?.email, next: req.requestedChanges.email },
                { label: 'Address', prev: req.previousValues?.address, next: req.requestedChanges.address },
              ].filter((f) => (f.prev ?? '') !== (f.next ?? ''));

              return (
                <View
                  key={req.id}
                  style={[
                    styles.requestItem,
                    isDark && { backgroundColor: 'rgba(15, 10, 44, 0.5)', borderColor: 'rgba(168, 85, 247, 0.3)' },
                  ]}
                >
                  <Text style={{ fontWeight: '700', color: isDark ? '#FFFFFF' : '#0f172a' }}>
                    {req.currentFullName} (@{req.username}) • Class {req.classLevel}
                  </Text>
                  <Text style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: 11, marginBottom: 6 }}>
                    Requested {new Date(req.requestedAt).toLocaleString()}
                  </Text>
                  {fields.map((f) => (
                    <Text key={f.label} style={{ color: isDark ? '#cbd5e1' : '#334155', fontSize: fontSize.xs, marginBottom: 2 }}>
                      {f.label}: {f.prev || '(empty)'} → <Text style={{ fontWeight: '700', color: colors.primary }}>{f.next || '(empty)'}</Text>
                    </Text>
                  ))}
                  <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                    <Pressable
                      onPress={() => onApproveProfileRequest(req.id)}
                      style={[styles.actionButton, styles.approveButton]}
                    >
                      <Text style={styles.actionButtonText}>Approve Changes</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => onRejectProfileRequest(req.id)}
                      style={[styles.actionButton, styles.deleteButton]}
                    >
                      <Text style={styles.actionButtonText}>Reject</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </CustomCard>

        <CustomCard>
          <Text
            style={{
              fontSize: fontSize.lg,
              fontWeight: '700',
              marginBottom: spacing.md,
            }}
          >
            {editingStudentId ? 'Edit Student Information' : 'Add New Student'}
          </Text>
          <CustomInput label="Student Full Name" value={fullName} onChangeText={setFullName} placeholder="Enter full name" />
          <CustomInput label="Username" value={username} onChangeText={setUsername} placeholder="Enter username" />
          <CustomInput
            label={editingStudentId ? 'Password (Optional, change only if needed)' : 'Password'}
            value={password}
            onChangeText={setPassword}
            placeholder={editingStudentId ? 'Leave blank to keep current password' : 'Enter password'}
            secureTextEntry
          />
          <CustomInput label="Mobile Number" type="phone" maxLength={10} value={mobileNumber} onChangeText={setMobileNumber} placeholder="10-digit number" />
          <CustomInput label="Parent/Guardian Name" value={parentName} onChangeText={setParentName} placeholder="Enter parent name" />
          <CustomInput label="Parent Mobile Number" type="phone" maxLength={10} value={parentMobileNumber} onChangeText={setParentMobileNumber} placeholder="10-digit parent mobile (optional)" />
          <CustomInput label="Student Email" type="email" value={email} onChangeText={setEmail} placeholder="Optional email" />
          <CustomInput label="Roll Number" value={rollNumber} onChangeText={setRollNumber} placeholder="Optional roll no" />
          <CustomInput label="Section" value={section} onChangeText={setSection} placeholder="Optional section" />
          <CustomInput label="Admission Number" value={admissionNumber} onChangeText={setAdmissionNumber} placeholder="Optional admission no" />
          <CustomInput label="Date of Birth" value={dateOfBirth} onChangeText={setDateOfBirth} placeholder="Tap to pick Date of Birth" type="date" maxDate={new Date()} />
          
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
          
          <CustomInput label="Address" value={address} onChangeText={setAddress} placeholder="Optional address" />
          <Text style={{ color: isDark ? '#d8b4fe' : '#0f172a', fontSize: fontSize.sm, fontWeight: '600', marginBottom: spacing.xs }}>
            Class *
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
            {['8', '9', '10'].map((cls) => {
              const isSelected = classLevel === cls;
              return (
                <Pressable
                  key={cls}
                  onPress={() => setClassLevel(cls)}
                  style={{
                    flex: 1,
                    paddingVertical: spacing.sm,
                    alignItems: 'center',
                    borderRadius: 14,
                    borderWidth: 1.5,
                    backgroundColor: isSelected
                      ? (isDark ? 'rgba(168, 85, 247, 0.28)' : '#dbeafe')
                      : (isDark ? 'rgba(15, 10, 44, 0.88)' : '#ffffff'),
                    borderColor: isSelected
                      ? (isDark ? '#a855f7' : '#2563eb')
                      : (isDark ? 'rgba(168, 85, 247, 0.35)' : '#cbd5e1'),
                  }}
                >
                  <Text style={{
                    fontWeight: isSelected ? '700' : '500',
                    color: isSelected
                      ? (isDark ? '#f3e8ff' : '#1d4ed8')
                      : (isDark ? '#cbd5e1' : '#475569')
                  }}>
                    Class {cls}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <CustomButton title={editingStudentId ? 'Update Student' : 'Add Student'} onPress={onSaveStudent} />
          {editingStudentId ? <CustomButton title="Cancel Edit" variant="secondary" onPress={resetForm} /> : null}
          {error ? (
            <Text
              style={{
                color: '#b91c1c',
                fontWeight: '600',
                marginTop: spacing.md,
                fontSize: fontSize.sm,
              }}
            >
              {error}
            </Text>
          ) : null}
          {message ? (
            <Text
              style={{
                color: '#166534',
                fontWeight: '600',
                marginTop: spacing.md,
                fontSize: fontSize.sm,
              }}
            >
              {message}
            </Text>
          ) : null}
        </CustomCard>

        <Text
          style={{
            fontSize: fontSize.lg,
            fontWeight: '700',
            marginTop: spacing.xl,
            marginBottom: spacing.lg,
            color: colors.textPrimary,
          }}
        >
          Student List ({filteredStudents.length})
        </Text>
        <View
          style={{
            flexDirection: isTablet ? 'row' : 'column',
            flexWrap: 'wrap',
            gap: spacing.md,
          }}
        >
          {filteredStudents.map((student) => (
            <View
              key={student.id}
              style={isTablet ? { flex: 1 / numColumns, minWidth: '45%' } : { width: '100%' }}
            >
              <CustomCard>
                <Text
                  style={{
                    fontSize: fontSize.base,
                    fontWeight: '700',
                    marginBottom: spacing.sm,
                    color: isDark ? '#FFFFFF' : colors.textPrimary
                  }}
                >
                  {student.fullName}
                </Text>
                <Text style={{ fontSize: fontSize.sm, color: isDark ? '#cbd5e1' : '#334155', marginBottom: spacing.xs }}>
                  User: {student.username}
                </Text>
                <Text style={{ fontSize: fontSize.sm, color: isDark ? '#cbd5e1' : '#334155', marginBottom: spacing.xs }}>
                  Mobile: {student.mobileNumber || '-'}
                </Text>
                <Text style={{ fontSize: fontSize.sm, color: isDark ? '#cbd5e1' : '#334155', marginBottom: spacing.xs }}>
                  Class: {student.classLevel}
                </Text>
                <Text style={{ fontSize: fontSize.sm, color: isDark ? '#cbd5e1' : '#334155', marginBottom: spacing.xs }}>
                  Roll No: {student.rollNumber || '-'}
                </Text>
                <Text style={{ fontSize: fontSize.sm, color: isDark ? '#cbd5e1' : '#334155', marginBottom: spacing.xs }}>
                  Parent: {student.parentName || '-'}
                </Text>
                <Text style={{ fontSize: fontSize.sm, color: isDark ? '#cbd5e1' : '#334155' }}>
                  {student.isActive ? '✓ Active' : '✗ Inactive'}
                </Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
                  <Pressable
                    onPress={() => onEditStudent(student)}
                    style={[styles.actionButton, styles.editButton]}
                  >
                    <Text style={styles.actionButtonText}>Edit Info</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onAnalyzeStudent(student)}
                    style={[styles.actionButton, styles.analyzeButton]}
                  >
                    <Text style={styles.actionButtonText}>Analyze</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onDeleteStudent(student)}
                    style={[styles.actionButton, styles.deleteButton]}
                  >
                    <Text style={styles.actionButtonText}>Delete</Text>
                  </Pressable>
                </View>
              </CustomCard>
            </View>
          ))}
        </View>

        <CustomCard>
          <Text style={{ fontSize: fontSize.sm, color: isDark ? '#cbd5e1' : '#334155', lineHeight: fontSize.sm * 1.5 }}>
            Note: Password reset requests submitted by students are routed here to the assigned Teacher for security approval and instant credential updates.
          </Text>
        </CustomCard>
      </View>

      {/* TEACHER RESET STUDENT PASSWORD MODAL */}
      <Modal visible={resetModalState.visible} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <View style={{ width: '100%', maxWidth: 440, backgroundColor: isDark ? '#0f172a' : '#ffffff', borderRadius: 20, padding: 20, borderWidth: 2, borderColor: '#ef4444' }}>
            <Text style={{ fontSize: 16, fontWeight: '900', color: isDark ? '#ffffff' : '#0f172a', fontFamily: 'monospace', marginBottom: 6 }}>
              Reset Student Password (@{resetModalState.request?.username})
            </Text>
            <Text style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#64748b', fontFamily: 'monospace', marginBottom: 14 }}>
              Enter a new initial password for student {resetModalState.request?.fullName} (Class {resetModalState.request?.classLevel || 8}).
            </Text>
            <TextInput
              placeholder="Enter new password (min 4 chars)"
              value={resetModalState.newPassword}
              onChangeText={(val) => setResetModalState((prev) => ({ ...prev, newPassword: val }))}
              placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
              secureTextEntry
              style={{
                height: 44,
                backgroundColor: isDark ? '#1e293b' : '#f8fafc',
                color: isDark ? '#ffffff' : '#0f172a',
                borderRadius: 10,
                borderWidth: 1,
                borderColor: isDark ? '#334155' : '#cbd5e1',
                paddingHorizontal: 12,
                fontSize: 13,
                marginBottom: 10,
              }}
            />
            <TextInput
              placeholder="Confirm new password"
              value={resetModalState.confirmPassword}
              onChangeText={(val) => setResetModalState((prev) => ({ ...prev, confirmPassword: val }))}
              placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
              secureTextEntry
              style={{
                height: 44,
                backgroundColor: isDark ? '#1e293b' : '#f8fafc',
                color: isDark ? '#ffffff' : '#0f172a',
                borderRadius: 10,
                borderWidth: 1,
                borderColor: isDark ? '#334155' : '#cbd5e1',
                paddingHorizontal: 12,
                fontSize: 13,
                marginBottom: 16,
              }}
            />
            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
              <Pressable
                onPress={() => setResetModalState({ visible: false, request: null, newPassword: '', confirmPassword: '' })}
                style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#f1f5f9' }}
              >
                <Text style={{ color: isDark ? '#f8fafc' : '#0f172a', fontWeight: '800', fontSize: 12, fontFamily: 'monospace' }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleResolveStudentReset}
                style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, backgroundColor: '#10b981' }}
              >
                <Text style={{ color: '#ffffff', fontWeight: '800', fontSize: 12, fontFamily: 'monospace' }}>Update & Resolve</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterChipActiveLight: {
    backgroundColor: '#1d4ed8',
    borderColor: '#1d4ed8',
  },
  filterChipInactiveLight: {
    backgroundColor: '#f8fafc',
    borderColor: '#cbd5e1',
  },
  filterChipTextActiveLight: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12,
  },
  filterChipTextInactiveLight: {
    color: '#334155',
    fontWeight: '600',
    fontSize: 12,
  },
  filterChipActiveDark: {
    backgroundColor: 'rgba(168, 85, 247, 0.25)',
    borderColor: '#a855f7',
  },
  filterChipInactiveDark: {
    backgroundColor: 'rgba(15, 10, 44, 0.5)',
    borderColor: 'rgba(168, 85, 247, 0.3)',
  },
  filterChipTextActiveDark: {
    color: '#f3e8ff',
    fontWeight: '700',
    fontSize: 12,
  },
  filterChipTextInactiveDark: {
    color: '#c4b5fd',
    fontWeight: '600',
    fontSize: 12,
  },
  actionButton: {
    flex: 1,
    borderRadius: radii.sm,
    paddingVertical: 10,
    alignItems: 'center',
  },
  editButton: {
    backgroundColor: '#1d4ed8',
  },
  analyzeButton: {
    backgroundColor: '#8b5cf6',
  },
  deleteButton: {
    backgroundColor: '#dc2626',
  },
  approveButton: {
    backgroundColor: '#16a34a',
  },
  actionButtonText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  requestItem: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    backgroundColor: '#f8fafc',
  },
});
