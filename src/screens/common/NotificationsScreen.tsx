import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAppSelector } from '../../hooks/useAppSelector';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows } from '../../utils/theme';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { AppIcon } from '../../components/common/AppIcon';
import { FadeInView } from '../../components/common/Motion';
import { AppNotification, NotificationService } from '../../services/notifications/NotificationService';

type FilterMode = 'all' | 'unread' | 'action';

export function NotificationsScreen() {
  const { fontSize, spacing, containerPadding, isTablet, isDesktop } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const navigation = useNavigation<any>();
  const user = useAppSelector((state) => state.auth.user);

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  const loadNotifications = useCallback(
    async (showSpinner = false) => {
      if (!user?.id) {
        setNotifications([]);
        setIsLoading(false);
        return;
      }
      if (showSpinner) setIsLoading(true);
      try {
        const list = await NotificationService.getNotificationsForUser(user);
        setNotifications(list);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      loadNotifications(notifications.length === 0);
    }, [loadNotifications])
  );

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);
  const actionCount = useMemo(() => notifications.filter((n) => n.actionRequired).length, [notifications]);
  const readIds = useMemo(() => notifications.filter((n) => n.read).map((n) => n.id), [notifications]);

  const filteredNotifications = useMemo(() => {
    if (filterMode === 'unread') return notifications.filter((n) => !n.read);
    if (filterMode === 'action') return notifications.filter((n) => n.actionRequired);
    return notifications;
  }, [notifications, filterMode]);

  const handleOpenNotification = async (item: AppNotification) => {
    if (user?.id && !item.read) {
      await NotificationService.markAsRead(user.id, item.id);
      setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
    }

    if (item.targetTab) {
      if (item.targetScreen) {
        navigation.navigate(item.targetTab, {
          screen: item.targetScreen,
          params: item.targetParams,
        });
      } else {
        navigation.navigate(item.targetTab);
      }
    }
  };

  const handleMarkOneRead = async (id: string) => {
    if (!user?.id) return;
    await NotificationService.markAsRead(user.id, id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleDismiss = async (id: string) => {
    if (!user?.id) return;
    await NotificationService.dismissNotification(user.id, id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleMarkAllRead = async () => {
    if (!user?.id || unreadCount === 0) return;
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    await NotificationService.markAllAsRead(user.id, unreadIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleClearRead = async () => {
    if (!user?.id || readIds.length === 0) return;
    await NotificationService.clearReadNotifications(user.id, readIds);
    setNotifications((prev) => prev.filter((n) => !n.read));
  };

  const cardBg = isDark ? 'rgba(15, 10, 44, 0.92)' : colors.card;
  const borderColor = isDark ? 'rgba(148, 163, 184, 0.18)' : colors.border;
  const maxContainerWidth = isDesktop ? 960 : isTablet ? 760 : '100%';

  const getTypeColors = (type: AppNotification['type']) => {
    switch (type) {
      case 'success':
        return { accent: colors.success, bg: colors.successBg, text: colors.successText, icon: 'check' as const };
      case 'warning':
        return { accent: colors.warning, bg: colors.warningBg, text: colors.warningText, icon: 'alert' as const };
      case 'error':
        return { accent: colors.error, bg: colors.errorBg, text: colors.errorText, icon: 'shield' as const };
      case 'info':
      default:
        return { accent: colors.primary, bg: colors.primaryLight, text: colors.primary, icon: 'bell' as const };
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: isDark ? '#160629' : colors.background }]}
      contentContainerStyle={{ paddingBottom: 32 }}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => {
            setIsRefreshing(true);
            loadNotifications(false);
          }}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <View
        style={{
          paddingHorizontal: containerPadding,
          paddingVertical: spacing.lg,
          maxWidth: maxContainerWidth,
          alignSelf: 'center',
          width: '100%',
        }}
      >
        {/* Header Bar */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.headerIcon, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.18)' : colors.primaryLight }]}>
                <AppIcon name="bell" size={20} color={colors.primary} />
              </View>
              <View>
                <Text style={{ fontSize: fontSize['2xl'], fontWeight: '800', color: colors.textPrimary }}>
                  Notifications
                </Text>
                <Text style={{ fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 1 }}>
                  {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
                </Text>
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Pressable
              onPress={() => {
                setIsRefreshing(true);
                loadNotifications(false);
              }}
              style={[styles.topBtn, { backgroundColor: cardBg, borderColor }]}
            >
              <Text style={{ color: colors.textPrimary, fontSize: 12, fontWeight: '700' }}>Refresh</Text>
            </Pressable>

            {unreadCount > 0 && (
              <Pressable
                onPress={handleMarkAllRead}
                style={[styles.topBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>Mark All Read</Text>
              </Pressable>
            )}

            {readIds.length > 0 && (
              <Pressable
                onPress={handleClearRead}
                style={[styles.topBtn, { backgroundColor: cardBg, borderColor }]}
              >
                <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '700' }}>Clear Read</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Filter Chips */}
        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: `All (${notifications.length})` },
              { key: 'unread', label: `Unread (${unreadCount})` },
              { key: 'action', label: `Action Needed (${actionCount})` },
            ] as const
          ).map((tab) => {
            const active = filterMode === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setFilterMode(tab.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : cardBg,
                    borderColor: active ? colors.primary : borderColor,
                  },
                ]}
              >
                <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: active ? '700' : '600', fontSize: 12 }}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading ? (
          <LoadingState type="spinner" message="Loading notifications..." />
        ) : filteredNotifications.length === 0 ? (
          <EmptyState
            title={filterMode === 'all' ? 'No Notifications' : `No ${filterMode} notifications`}
            description="You're all caught up! New quizzes, approvals, and updates will appear here."
          />
        ) : (
          <FadeInView duration={200} slideY={6} style={{ gap: 12 }}>
            {filteredNotifications.map((notification) => {
              const palette = getTypeColors(notification.type);
              return (
                <Pressable
                  key={notification.id}
                  onPress={() => handleOpenNotification(notification)}
                  style={({ pressed }) => [
                    styles.notificationCard,
                    {
                      backgroundColor: cardBg,
                      borderColor: !notification.read ? palette.accent : borderColor,
                      borderLeftColor: palette.accent,
                      opacity: pressed ? 0.92 : notification.read ? 0.72 : 1,
                    },
                  ]}
                >
                  <View style={[styles.notifIconBox, { backgroundColor: palette.bg }]}>
                    <AppIcon name={palette.icon} size={17} color={palette.text} />
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text style={{ fontSize: fontSize.base, fontWeight: '700', color: colors.textPrimary, flex: 1 }}>
                        {notification.title}
                      </Text>
                      {!notification.read ? (
                        <View style={[styles.unreadDot, { backgroundColor: palette.accent }]} />
                      ) : null}
                    </View>

                    <Text style={{ fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: fontSize.sm * 1.45, marginTop: 4 }}>
                      {notification.message}
                    </Text>

                    <View style={styles.cardFooter}>
                      <Text style={{ fontSize: 11, color: colors.textMuted }}>
                        {new Date(notification.timestamp).toLocaleString()}
                      </Text>

                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        {notification.actionLabel ? (
                          <Pressable
                            onPress={() => handleOpenNotification(notification)}
                            style={[styles.actionPill, { backgroundColor: palette.bg }]}
                          >
                            <Text style={{ color: palette.text, fontSize: 11, fontWeight: '800' }}>
                              {notification.actionLabel}
                            </Text>
                          </Pressable>
                        ) : null}

                        {!notification.read && (
                          <Pressable onPress={() => handleMarkOneRead(notification.id)} hitSlop={6}>
                            <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '700' }}>Mark read</Text>
                          </Pressable>
                        )}

                        <Pressable onPress={() => handleDismiss(notification.id)} hitSlop={6}>
                          <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '600' }}>Dismiss</Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </FadeInView>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 14,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  notificationCard: {
    borderRadius: radii.lg,
    borderLeftWidth: 4,
    borderWidth: 1,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    ...shadows.card,
  },
  notifIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  cardFooter: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
});
