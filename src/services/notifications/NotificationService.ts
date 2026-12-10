import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCollection, where } from '../../firebase/firestore';
import { AttemptPayload, StudentProfileUpdateRequest, User } from '../../types/models';
import { QuizService } from '../quiz/QuizService';
import { StudentService } from '../teacher/StudentService';
import { PasswordResetService } from '../auth/PasswordResetService';

export type NotificationCategory = 'quiz' | 'approval' | 'security' | 'result' | 'system';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  category: NotificationCategory;
  timestamp: string;
  read: boolean;
  actionRequired?: boolean;
  actionLabel?: string;
  targetTab?: string;
  targetScreen?: string;
  targetParams?: Record<string, unknown>;
}

type AttemptDoc = AttemptPayload & { id: string };
type Listener = () => void;

const listeners = new Set<Listener>();

function emitUpdate() {
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // Ignore subscriber errors
    }
  });
}

function getReadKey(userId: string) {
  return `qm_notif_read_${userId}`;
}

function getDismissedKey(userId: string) {
  return `qm_notif_dismissed_${userId}`;
}

async function getIdSet(storageKey: string): Promise<Set<string>> {
  try {
    const raw = await AsyncStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

async function saveIdSet(storageKey: string, ids: Set<string>): Promise<void> {
  try {
    await AsyncStorage.setItem(storageKey, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage errors
  }
}

export class NotificationService {
  static subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  static async markAsRead(userId: string, notificationId: string): Promise<void> {
    const set = await getIdSet(getReadKey(userId));
    if (!set.has(notificationId)) {
      set.add(notificationId);
      await saveIdSet(getReadKey(userId), set);
      emitUpdate();
    }
  }

  static async markAllAsRead(userId: string, notificationIds: string[]): Promise<void> {
    const set = await getIdSet(getReadKey(userId));
    let changed = false;
    notificationIds.forEach((id) => {
      if (!set.has(id)) {
        set.add(id);
        changed = true;
      }
    });
    if (changed) {
      await saveIdSet(getReadKey(userId), set);
      emitUpdate();
    }
  }

  static async dismissNotification(userId: string, notificationId: string): Promise<void> {
    const dismissed = await getIdSet(getDismissedKey(userId));
    dismissed.add(notificationId);
    await saveIdSet(getDismissedKey(userId), dismissed);
    emitUpdate();
  }

  static async clearReadNotifications(userId: string, readIds: string[]): Promise<void> {
    const dismissed = await getIdSet(getDismissedKey(userId));
    readIds.forEach((id) => dismissed.add(id));
    await saveIdSet(getDismissedKey(userId), dismissed);
    emitUpdate();
  }

  static async getNotificationsForUser(user: User | null): Promise<AppNotification[]> {
    if (!user?.id) return [];

    const [readIds, dismissedIds] = await Promise.all([
      getIdSet(getReadKey(user.id)),
      getIdSet(getDismissedKey(user.id)),
    ]);

    const items: AppNotification[] = [];

    if (user.role === 'teacher') {
      const [regRequests, profileRequests, resetRequests, recentAttempts] = await Promise.all([
        StudentService.getPendingRegistrationRequests().catch(() => []),
        StudentService.getPendingProfileUpdateRequests().catch(() => []),
        PasswordResetService.getPendingResetRequests('teacher').catch(() => []),
        getCollection<AttemptDoc>('attempts', [where('teacherId', '==', user.id)]).catch(() => []),
      ]);

      regRequests.forEach((req) => {
        items.push({
          id: `teacher-reg-${req.id}`,
          title: 'New Student Registration Request',
          message: `${req.fullName} (@${req.username}) requested access for Class ${req.classLevel}.`,
          type: 'info',
          category: 'approval',
          timestamp: new Date().toISOString(),
          read: false,
          actionRequired: true,
          actionLabel: 'Review Request',
          targetTab: 'StudentsTab',
        });
      });

      profileRequests.forEach((req) => {
        items.push({
          id: `teacher-profile-${req.id}`,
          title: 'Student Profile Edit Approval',
          message: `${req.currentFullName} (@${req.username}) submitted profile changes for approval.`,
          type: 'warning',
          category: 'approval',
          timestamp: req.requestedAt || new Date().toISOString(),
          read: false,
          actionRequired: true,
          actionLabel: 'Approve / Reject',
          targetTab: 'StudentsTab',
        });
      });

      resetRequests.forEach((req) => {
        items.push({
          id: `teacher-reset-${req.id}`,
          title: 'Password Reset Request',
          message: `${req.fullName} (@${req.username}, Class ${req.classLevel ?? 8}) requested a password reset.`,
          type: 'error',
          category: 'security',
          timestamp: req.requestedAt || new Date().toISOString(),
          read: false,
          actionRequired: true,
          actionLabel: 'Reset Password',
          targetTab: 'StudentsTab',
        });
      });

      recentAttempts
        .slice()
        .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
        .slice(0, 5)
        .forEach((attempt) => {
          items.push({
            id: `teacher-attempt-${attempt.id}`,
            title: 'Quiz Submission Received',
            message: `${attempt.studentName || attempt.studentId} scored ${Math.round(attempt.percentage)}% in ${attempt.quizTitle || attempt.subject}.`,
            type: attempt.passed ? 'success' : 'warning',
            category: 'result',
            timestamp: attempt.completedAt || new Date().toISOString(),
            read: false,
            actionLabel: 'View Analytics',
            targetTab: 'AnalyticsTab',
          });
        });
    } else if (user.role === 'student') {
      const [availableQuizzes, studentAttempts, profileReqs] = await Promise.all([
        QuizService.getAvailableQuizzes().catch(() => []),
        getCollection<AttemptDoc>('attempts', [where('studentId', '==', user.id)]).catch(() => []),
        getCollection<StudentProfileUpdateRequest>('studentProfileUpdateRequests', [
          where('username', '==', user.username),
        ]).catch(() => []),
      ]);

      const attemptedIds = new Set(studentAttempts.map((a) => a.quizId));
      const now = Date.now();
      const classLevel = user.classLevel ?? 8;

      availableQuizzes
        .filter((q) => q.classLevel === classLevel && !attemptedIds.has(q.id))
        .forEach((quiz) => {
          const isFuture = quiz.availableFrom && now < new Date(quiz.availableFrom).getTime();
          const isExpired = quiz.availableUntil && now > new Date(quiz.availableUntil).getTime();
          if (!isFuture && !isExpired) {
            items.push({
              id: `student-quiz-${quiz.id}`,
              title: `New ${quiz.subject} Quiz Available`,
              message: `"${quiz.title}" (${quiz.totalQuestions} questions, ${quiz.timeLimitMinutes} min) is ready to attempt.`,
              type: 'info',
              category: 'quiz',
              timestamp: quiz.createdAt || new Date().toISOString(),
              read: false,
              actionRequired: true,
              actionLabel: 'Start Quiz',
              targetTab: 'QuizzesTab',
              targetScreen: 'QuizAttempt',
              targetParams: { quizId: quiz.id },
            });
          }
        });

      profileReqs
        .slice()
        .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime())
        .slice(0, 3)
        .forEach((req) => {
          if (req.status === 'pending') {
            items.push({
              id: `student-profile-${req.id}-pending`,
              title: 'Profile Changes Pending Approval',
              message: 'Your requested profile updates are waiting for teacher approval.',
              type: 'warning',
              category: 'approval',
              timestamp: req.requestedAt || new Date().toISOString(),
              read: false,
              actionLabel: 'View Profile',
              targetTab: 'ProfileTab',
            });
          } else if (req.status === 'approved') {
            items.push({
              id: `student-profile-${req.id}-approved`,
              title: 'Profile Changes Approved',
              message: `Your profile updates were approved${req.reviewedBy ? ` by ${req.reviewedBy}` : ''}.`,
              type: 'success',
              category: 'approval',
              timestamp: req.reviewedAt || req.requestedAt || new Date().toISOString(),
              read: false,
              actionLabel: 'View Profile',
              targetTab: 'ProfileTab',
            });
          } else if (req.status === 'rejected') {
            items.push({
              id: `student-profile-${req.id}-rejected`,
              title: 'Profile Update Rejected',
              message: req.rejectedReason || 'Your requested profile changes were not approved by your teacher.',
              type: 'error',
              category: 'approval',
              timestamp: req.reviewedAt || req.requestedAt || new Date().toISOString(),
              read: false,
              actionLabel: 'View Profile',
              targetTab: 'ProfileTab',
            });
          }
        });

      studentAttempts
        .slice()
        .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
        .slice(0, 3)
        .forEach((attempt) => {
          items.push({
            id: `student-attempt-${attempt.id}`,
            title: attempt.passed ? 'Quiz Completed (Passed)' : 'Quiz Completed (Needs Review)',
            message: `You scored ${attempt.score}/${attempt.totalMarks} (${Math.round(attempt.percentage)}%) in ${attempt.quizTitle || attempt.subject}.`,
            type: attempt.passed ? 'success' : 'warning',
            category: 'result',
            timestamp: attempt.completedAt || new Date().toISOString(),
            read: false,
            actionLabel: 'View Analytics',
            targetTab: 'AnalyticsTab',
          });
        });
    } else if (user.role === 'superadmin') {
      const adminResets = await PasswordResetService.getPendingResetRequests('admin').catch(() => []);
      adminResets.forEach((req) => {
        items.push({
          id: `admin-reset-${req.id}`,
          title: 'Account Password Reset Request',
          message: `${req.fullName} (@${req.username}, ${req.userRole}) requested a password reset.`,
          type: 'error',
          category: 'security',
          timestamp: req.requestedAt || new Date().toISOString(),
          read: false,
          actionRequired: true,
        });
      });
    }

    return items
      .filter((item) => !dismissedIds.has(item.id))
      .map((item) => ({
        ...item,
        read: readIds.has(item.id),
      }))
      .sort((a, b) => {
        if (a.read !== b.read) return a.read ? 1 : -1;
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      });
  }

  static async getUnreadCount(user: User | null): Promise<number> {
    const items = await this.getNotificationsForUser(user);
    return items.filter((i) => !i.read).length;
  }
}
