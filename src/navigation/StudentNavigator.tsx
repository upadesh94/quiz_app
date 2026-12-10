import React, { useEffect, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet, Text, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { StudentDashboard } from '../screens/student/StudentDashboard';
import { AvailableQuizzesScreen } from '../screens/student/AvailableQuizzesScreen';
import { QuizAttemptScreen } from '../screens/student/QuizAttemptScreen';
import { QuizResultScreen } from '../screens/student/QuizResultScreen';
import { PerformanceAnalyticsScreen } from '../screens/student/PerformanceAnalyticsScreen';
import { ProfileScreen } from '../screens/common/ProfileScreen';
import { NotificationsScreen } from '../screens/common/NotificationsScreen';
import { useAppTheme, radii } from '../utils/theme';
import { AppIcon, AppIconName } from '../components/common/AppIcon';
import { useAppSelector } from '../hooks/useAppSelector';
import { NotificationService } from '../services/notifications/NotificationService';

export type StudentHomeStackParamList = {
  StudentDashboard: undefined;
  AvailableQuizzes: undefined;
  PerformanceAnalytics: undefined;
  QuizAttempt: { quizId: string };
  QuizResult: { quizId: string; score: number; totalMarks: number; percentage: number };
};

export type StudentQuizzesStackParamList = {
  AvailableQuizzes: undefined;
  QuizAttempt: { quizId: string };
  QuizResult: { quizId: string; score: number; totalMarks: number; percentage: number };
};

export type StudentAnalyticsStackParamList = {
  PerformanceAnalytics: undefined;
};

export type StudentTabParamList = {
  Home: undefined;
  QuizzesTab: undefined;
  AnalyticsTab: undefined;
  NotificationsTab: undefined;
  ProfileTab: undefined;
};

const HomeStack = createNativeStackNavigator<StudentHomeStackParamList>();
const QuizzesStack = createNativeStackNavigator<StudentQuizzesStackParamList>();
const AnalyticsStack = createNativeStackNavigator<StudentAnalyticsStackParamList>();
const Tab = createBottomTabNavigator<StudentTabParamList>();

function StudentTabIcon({
  focused,
  icon,
  label,
  badgeCount = 0,
}: {
  focused: boolean;
  icon: AppIconName;
  label: string;
  badgeCount?: number;
}) {
  const { colors, isDark } = useAppTheme();
  const iconColor = focused ? colors.primary : isDark ? colors.textSecondary : colors.textMuted;

  return (
    <View
      style={[
        styles.tabItem,
        {
          borderRadius: radii.md,
          backgroundColor: focused
            ? colors.primaryLight
            : 'transparent',
        },
      ]}
    >
      <View style={styles.iconWrap}>
        <AppIcon name={icon} size={18} color={iconColor} />
        {badgeCount > 0 && (
          <View style={[styles.badge, { backgroundColor: colors.error, borderColor: colors.surface }]}>
            <Text style={styles.badgeText}>{badgeCount > 9 ? '9+' : badgeCount}</Text>
          </View>
        )}
      </View>
      <Text
        style={[
          styles.tabText,
          {
            color: iconColor,
            fontWeight: focused ? '700' : '500',
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

function StudentHomeStackScreen() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="StudentDashboard" component={StudentDashboard} />
      <HomeStack.Screen name="AvailableQuizzes" component={AvailableQuizzesScreen} />
      <HomeStack.Screen name="PerformanceAnalytics" component={PerformanceAnalyticsScreen} />
      <HomeStack.Screen name="QuizAttempt" component={QuizAttemptScreen} />
      <HomeStack.Screen name="QuizResult" component={QuizResultScreen} />
    </HomeStack.Navigator>
  );
}

function StudentQuizzesStackScreen() {
  const { colors } = useAppTheme();

  return (
    <QuizzesStack.Navigator
      screenOptions={{
        headerShown: true,
        headerTitle: 'Available Quizzes',
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <QuizzesStack.Screen name="AvailableQuizzes" component={AvailableQuizzesScreen} />
      <QuizzesStack.Screen name="QuizAttempt" component={QuizAttemptScreen} />
      <QuizzesStack.Screen name="QuizResult" component={QuizResultScreen} />
    </QuizzesStack.Navigator>
  );
}

function StudentAnalyticsStackScreen() {
  const { colors } = useAppTheme();

  return (
    <AnalyticsStack.Navigator
      screenOptions={{
        headerShown: true,
        headerTitle: 'Performance Analytics',
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <AnalyticsStack.Screen name="PerformanceAnalytics" component={PerformanceAnalyticsScreen} />
    </AnalyticsStack.Navigator>
  );
}

export function StudentNavigator() {
  const { colors } = useAppTheme();
  const user = useAppSelector((state) => state.auth.user);
  const [badgeCount, setBadgeCount] = useState(0);

  useEffect(() => {
    const refreshBadge = async () => {
      try {
        const count = await NotificationService.getUnreadCount(user);
        setBadgeCount(count);
      } catch {
        // Ignore badge refresh errors
      }
    };

    refreshBadge();
    const unsub = NotificationService.subscribe(refreshBadge);
    const interval = setInterval(refreshBadge, 15000);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [user]);

  const tabBarStyle = {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    height: 64,
    paddingBottom: 6,
    paddingTop: 6,
  };

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: tabBarStyle,
        tabBarShowLabel: false,
        headerShown: false,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tab.Screen
        name="Home"
        component={StudentHomeStackScreen}
        options={({ route }) => {
          const routeName = getFocusedRouteNameFromRoute(route) ?? 'StudentDashboard';
          const hideTabBar = routeName === 'QuizAttempt';

          return {
            tabBarStyle: [tabBarStyle, hideTabBar ? { display: 'none' } : null],
            tabBarIcon: ({ focused }) => <StudentTabIcon focused={focused} icon="home" label="Home" />,
          };
        }}
      />
      <Tab.Screen
        name="QuizzesTab"
        component={StudentQuizzesStackScreen}
        options={({ route }) => {
          const routeName = getFocusedRouteNameFromRoute(route) ?? 'AvailableQuizzes';
          const hideTabBar = routeName === 'QuizAttempt';

          return {
            tabBarStyle: [tabBarStyle, hideTabBar ? { display: 'none' } : null],
            tabBarIcon: ({ focused }) => <StudentTabIcon focused={focused} icon="book" label="Quizzes" />,
          };
        }}
      />
      <Tab.Screen
        name="AnalyticsTab"
        component={StudentAnalyticsStackScreen}
        options={{
          tabBarIcon: ({ focused }) => <StudentTabIcon focused={focused} icon="chart" label="Stats" />,
        }}
      />
      <Tab.Screen
        name="NotificationsTab"
        component={NotificationsScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <StudentTabIcon focused={focused} icon="bell" label="Alerts" badgeCount={badgeCount} />
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => <StudentTabIcon focused={focused} icon="user" label="Profile" />,
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabItem: {
    minWidth: 64,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  tabEmoji: {
    fontSize: 16,
  },
  tabText: {
    fontSize: 11,
    marginTop: 2,
  },
  iconWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  badgeText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 9,
  },
});
