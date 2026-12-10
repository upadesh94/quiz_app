import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useAppTheme, radii, shadows, touchTargets } from '../../utils/theme';
import { useResponsive } from '../../utils/responsive';
import { AnimatedModalContent } from './Motion';
import { AppIcon } from './AppIcon';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export type CalendarDatePickerProps = {
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  minYear?: number;
  maxDate?: Date;
  allowClear?: boolean;
};

function parseIsoDate(dateStr?: string): Date | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function formatReadableDate(dateStr?: string): string {
  const parsed = parseIsoDate(dateStr);
  if (!parsed) return '';
  return `${String(parsed.getDate()).padStart(2, '0')} ${MONTHS_SHORT[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

export function CalendarDatePicker({
  value,
  onChange,
  placeholder = 'Select date from calendar',
  disabled = false,
  error = false,
  minYear = 1950,
  maxDate,
  allowClear = true,
}: CalendarDatePickerProps) {
  const { colors, isDark } = useAppTheme();
  const { fontSize, spacing, inputHeight, isMobile, screenWidth } = useResponsive();

  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'days' | 'months' | 'years'>('days');

  const today = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  const effectiveMaxDate = useMemo(() => {
    if (!maxDate) return null;
    return new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate());
  }, [maxDate]);

  const maxYear = effectiveMaxDate ? effectiveMaxDate.getFullYear() : today.getFullYear() + 10;

  const selectedDate = useMemo(() => parseIsoDate(value), [value]);

  const [cursorYear, setCursorYear] = useState<number>(() => {
    if (selectedDate) return selectedDate.getFullYear();
    // Default sensible DOB view around 14 years ago when maxDate is today
    if (effectiveMaxDate && effectiveMaxDate.getFullYear() === today.getFullYear()) {
      return today.getFullYear() - 14;
    }
    return today.getFullYear();
  });

  const [cursorMonth, setCursorMonth] = useState<number>(() =>
    selectedDate ? selectedDate.getMonth() : today.getMonth()
  );

  const openCalendar = () => {
    if (disabled) return;
    const base = selectedDate;
    if (base) {
      setCursorYear(base.getFullYear());
      setCursorMonth(base.getMonth());
    } else if (effectiveMaxDate && effectiveMaxDate.getFullYear() === today.getFullYear()) {
      setCursorYear(today.getFullYear() - 14);
      setCursorMonth(0);
    } else {
      setCursorYear(today.getFullYear());
      setCursorMonth(today.getMonth());
    }
    setViewMode('days');
    setOpen(true);
  };

  const yearsList = useMemo(() => {
    const list: number[] = [];
    for (let y = maxYear; y >= minYear; y--) {
      list.push(y);
    }
    return list;
  }, [minYear, maxYear]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(cursorYear, cursorMonth, 1).getDay();
    const daysInMonth = new Date(cursorYear, cursorMonth + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(d);
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    return cells;
  }, [cursorYear, cursorMonth]);

  const goPrevMonth = () => {
    if (cursorMonth === 0) {
      if (cursorYear > minYear) {
        setCursorYear(cursorYear - 1);
        setCursorMonth(11);
      }
    } else {
      setCursorMonth(cursorMonth - 1);
    }
  };

  const goNextMonth = () => {
    if (cursorMonth === 11) {
      if (cursorYear < maxYear) {
        setCursorYear(cursorYear + 1);
        setCursorMonth(0);
      }
    } else {
      setCursorMonth(cursorMonth + 1);
    }
  };

  const isDayDisabled = (day: number) => {
    if (!effectiveMaxDate) return false;
    const candidate = new Date(cursorYear, cursorMonth, day);
    return candidate.getTime() > effectiveMaxDate.getTime();
  };

  const handleSelectDay = (day: number) => {
    if (isDayDisabled(day)) return;
    onChange(toIsoDate(cursorYear, cursorMonth, day));
    setOpen(false);
  };

  const displayText = formatReadableDate(value);

  return (
    <>
      <Pressable
        onPress={openCalendar}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={displayText ? `Selected date ${displayText}` : placeholder}
        style={({ pressed }) => [
          styles.trigger,
          {
            minHeight: Math.max(inputHeight, touchTargets.minHeight),
            borderRadius: radii.md,
            paddingHorizontal: spacing.md,
            backgroundColor: disabled ? (isDark ? '#0F172A' : '#F1F5F9') : colors.card,
            borderColor: error ? colors.error : open ? colors.primary : colors.border,
            opacity: disabled ? 0.6 : pressed ? 0.92 : 1,
          },
          Platform.OS === 'web' ? ({ cursor: disabled ? 'not-allowed' : 'pointer' } as any) : null,
        ]}
      >
        <View style={styles.triggerLeft}>
          <View style={styles.calendarIcon}>
            <AppIcon name="calendar" size={16} color={colors.primary} />
          </View>
          <Text
            style={{
              fontSize: fontSize.base,
              color: displayText ? colors.textPrimary : colors.textMuted,
              fontWeight: displayText ? '500' : '400',
            }}
            numberOfLines={1}
          >
            {displayText || placeholder}
          </Text>
        </View>

        <View style={styles.triggerRight}>
          {allowClear && !!value && !disabled ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                onChange('');
              }}
              hitSlop={8}
              style={[styles.clearChip, { backgroundColor: isDark ? '#334155' : '#E2E8F0' }]}
              accessibilityLabel="Clear date"
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>✕</Text>
            </Pressable>
          ) : (
            <Text style={{ fontSize: fontSize.xs, color: colors.primary, fontWeight: '700' }}>
              Pick
            </Text>
          )}
        </View>
      </Pressable>

      <Modal visible={open} transparent animationType="none" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={styles.backdropDismiss} onPress={() => setOpen(false)} />

          <AnimatedModalContent
            visible={open}
            style={[
              styles.modalCard,
              {
                backgroundColor: isDark ? '#130b2e' : colors.card,
                borderColor: isDark ? 'rgba(168, 85, 247, 0.4)' : colors.border,
                width: isMobile ? Math.min(screenWidth - 28, 380) : 380,
                borderRadius: radii.lg,
                padding: spacing.md,
              },
              shadows.soft,
            ]}
          >
            {/* Header */}
            <View style={styles.headerRow}>
              <Pressable
                onPress={goPrevMonth}
                style={[styles.navBtn, { backgroundColor: isDark ? '#1e1644' : '#F1F5F9' }]}
                accessibilityLabel="Previous month"
              >
                <Text style={[styles.navBtnText, { color: colors.textPrimary }]}>‹</Text>
              </Pressable>

              <View style={styles.headerCenter}>
                <Pressable
                  onPress={() => setViewMode(viewMode === 'months' ? 'days' : 'months')}
                  style={[
                    styles.selectorPill,
                    {
                      backgroundColor: viewMode === 'months' ? colors.primaryLight : (isDark ? '#1e1644' : '#F1F5F9'),
                      borderColor: viewMode === 'months' ? colors.primary : 'transparent',
                    },
                  ]}
                >
                  <Text style={{ color: viewMode === 'months' ? colors.primary : colors.textPrimary, fontWeight: '700', fontSize: fontSize.sm }}>
                    {MONTHS_FULL[cursorMonth]} ▾
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setViewMode(viewMode === 'years' ? 'days' : 'years')}
                  style={[
                    styles.selectorPill,
                    {
                      backgroundColor: viewMode === 'years' ? colors.primaryLight : (isDark ? '#1e1644' : '#F1F5F9'),
                      borderColor: viewMode === 'years' ? colors.primary : 'transparent',
                    },
                  ]}
                >
                  <Text style={{ color: viewMode === 'years' ? colors.primary : colors.textPrimary, fontWeight: '700', fontSize: fontSize.sm }}>
                    {cursorYear} ▾
                  </Text>
                </Pressable>
              </View>

              <Pressable
                onPress={goNextMonth}
                style={[styles.navBtn, { backgroundColor: isDark ? '#1e1644' : '#F1F5F9' }]}
                accessibilityLabel="Next month"
              >
                <Text style={[styles.navBtnText, { color: colors.textPrimary }]}>›</Text>
              </Pressable>
            </View>

            {/* Body */}
            {viewMode === 'years' ? (
              <ScrollView style={styles.pickerScroll} contentContainerStyle={styles.yearGrid}>
                {yearsList.map((yr) => {
                  const active = yr === cursorYear;
                  return (
                    <Pressable
                      key={yr}
                      onPress={() => {
                        setCursorYear(yr);
                        setViewMode('months');
                      }}
                      style={[
                        styles.yearCell,
                        {
                          backgroundColor: active ? colors.primary : (isDark ? '#1e1644' : '#F8FAFC'),
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: active ? '800' : '600', fontSize: fontSize.sm }}>
                        {yr}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : viewMode === 'months' ? (
              <View style={styles.monthGrid}>
                {MONTHS_SHORT.map((mName, idx) => {
                  const active = idx === cursorMonth;
                  const disabledMonth =
                    !!effectiveMaxDate &&
                    cursorYear === effectiveMaxDate.getFullYear() &&
                    idx > effectiveMaxDate.getMonth();
                  return (
                    <Pressable
                      key={mName}
                      disabled={disabledMonth}
                      onPress={() => {
                        setCursorMonth(idx);
                        setViewMode('days');
                      }}
                      style={[
                        styles.monthCell,
                        {
                          backgroundColor: active ? colors.primary : (isDark ? '#1e1644' : '#F8FAFC'),
                          borderColor: active ? colors.primary : colors.border,
                          opacity: disabledMonth ? 0.35 : 1,
                        },
                      ]}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: active ? '800' : '600', fontSize: fontSize.sm }}>
                        {mName}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View>
                {/* Weekday headers */}
                <View style={styles.weekRow}>
                  {WEEKDAYS.map((wd) => (
                    <View key={wd} style={styles.dayCellWrapper}>
                      <Text style={{ fontSize: fontSize.xs, fontWeight: '700', color: colors.textMuted }}>
                        {wd}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Days matrix */}
                <View style={styles.daysGrid}>
                  {calendarCells.map((day, idx) => {
                    if (day === null) {
                      return <View key={`empty-${idx}`} style={styles.dayCellWrapper} />;
                    }
                    const isDisabledDay = isDayDisabled(day);
                    const isSelected =
                      !!selectedDate &&
                      selectedDate.getFullYear() === cursorYear &&
                      selectedDate.getMonth() === cursorMonth &&
                      selectedDate.getDate() === day;
                    const isToday =
                      today.getFullYear() === cursorYear &&
                      today.getMonth() === cursorMonth &&
                      today.getDate() === day;

                    return (
                      <View key={`day-${day}`} style={styles.dayCellWrapper}>
                        <Pressable
                          disabled={isDisabledDay}
                          onPress={() => handleSelectDay(day)}
                          style={[
                            styles.dayButton,
                            isSelected && { backgroundColor: colors.primary },
                            !isSelected && isToday && { borderWidth: 1.5, borderColor: colors.primary },
                            isDisabledDay && { opacity: 0.3 },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: fontSize.sm,
                              fontWeight: isSelected || isToday ? '700' : '500',
                              color: isSelected ? '#FFFFFF' : colors.textPrimary,
                            }}
                          >
                            {day}
                          </Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Footer */}
            <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
              <Text style={{ fontSize: fontSize.xs, color: colors.textMuted }}>
                {viewMode === 'days' ? 'Tap year/month above to jump fast' : 'Select to continue'}
              </Text>
              <Pressable onPress={() => setOpen(false)} style={styles.closeFooterBtn}>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: fontSize.sm }}>
                  Close
                </Text>
              </Pressable>
            </View>
          </AnimatedModalContent>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    borderWidth: 1,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  triggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  calendarIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  triggerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clearChip: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 14,
  },
  backdropDismiss: {
    ...StyleSheet.absoluteFillObject,
  },
  modalCard: {
    borderWidth: 1,
    zIndex: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectorPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnText: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 22,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellWrapper: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  dayButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerScroll: {
    maxHeight: 240,
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 4,
  },
  yearCell: {
    width: '23%',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 6,
  },
  monthCell: {
    width: '31%',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  footerRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeFooterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
