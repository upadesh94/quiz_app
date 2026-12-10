import React, { useState, createElement } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, ViewStyle } from 'react-native';
import { useResponsive } from '../../utils/responsive';
import { useAppTheme, radii, shadows, touchTargets } from '../../utils/theme';
import { ValidationUtils } from '../../services/utils/ValidationUtils';
import { CalendarDatePicker } from './CalendarDatePicker';

export type SelectOption = {
  label: string;
  value: string | number;
};

export type CustomInputProps = {
  value: string | number;
  onChangeText: (value: string) => void;
  placeholder: string;
  label?: string;
  error?: string;
  helperText?: string;
  secureTextEntry?: boolean;
  type?: 'text' | 'date' | 'time' | 'email' | 'number' | 'phone' | 'password' | 'textarea' | 'select';
  options?: SelectOption[];
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
  maxDate?: Date;
  minYear?: number;
  disabled?: boolean;
  style?: ViewStyle;
};

export function CustomInput({
  value,
  onChangeText,
  placeholder,
  label,
  error,
  helperText,
  secureTextEntry,
  type = 'text',
  options = [],
  multiline = false,
  numberOfLines = 3,
  maxLength,
  maxDate,
  minYear,
  disabled = false,
  style,
}: CustomInputProps) {
  const { fontSize, spacing, inputHeight } = useResponsive();
  const { colors, isDark } = useAppTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [selectOpen, setSelectOpen] = useState(false);

  const isPassword = type === 'password' || secureTextEntry;
  const isPhone = type === 'phone';
  const isTextArea = type === 'textarea' || multiline;
  const hasError = !!error;
  const effectiveMaxLength = isPhone ? (maxLength ?? 10) : maxLength;
  const stringValue = String(value ?? '');

  const handleTextChange = (text: string) => {
    if (isPhone) {
      onChangeText(ValidationUtils.sanitizePhone(text, effectiveMaxLength));
      return;
    }
    if (effectiveMaxLength !== undefined && text.length > effectiveMaxLength) {
      onChangeText(text.slice(0, effectiveMaxLength));
      return;
    }
    onChangeText(text);
  };

  const getBorderColor = () => {
    if (hasError) return colors.error;
    if (isFocused) return colors.primary;
    return colors.border;
  };

  const renderContent = () => {
    if (type === 'date') {
      return (
        <CalendarDatePicker
          value={stringValue}
          onChange={onChangeText}
          placeholder={placeholder}
          disabled={disabled}
          error={hasError}
          maxDate={maxDate}
          minYear={minYear}
        />
      );
    }

    if (type === 'select') {
      if (Platform.OS === 'web') {
        return createElement(
          'select',
          {
            value: stringValue,
            disabled,
            onChange: (e: any) => onChangeText(e.target.value),
            style: {
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: getBorderColor(),
              borderRadius: radii.md,
              paddingLeft: spacing.md,
              paddingRight: spacing.md,
              paddingTop: spacing.sm,
              paddingBottom: spacing.sm,
              backgroundColor: disabled ? (isDark ? '#0F172A' : '#F1F5F9') : colors.card,
              color: colors.textPrimary,
              fontSize: fontSize.base,
              outline: 'none',
              fontFamily: 'inherit',
              width: '100%',
              minHeight: touchTargets.minHeight,
              boxSizing: 'border-box',
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled ? 0.6 : 1,
            },
          },
          [
            createElement('option', { key: '', value: '', disabled: true }, placeholder),
            ...options.map((opt) =>
              createElement('option', { key: String(opt.value), value: String(opt.value) }, opt.label)
            ),
          ]
        );
      }

      const activeOpt = options.find((opt) => String(opt.value) === stringValue);
      return (
        <>
          <Pressable
            disabled={disabled}
            onPress={() => setSelectOpen(true)}
            style={[
              styles.input,
              {
                borderColor: getBorderColor(),
                borderRadius: radii.md,
                paddingHorizontal: spacing.md,
                backgroundColor: disabled ? (isDark ? '#0F172A' : '#F1F5F9') : colors.card,
                minHeight: Math.max(inputHeight, touchTargets.minHeight),
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: disabled ? 0.6 : 1,
              },
            ]}
          >
            <Text style={{ color: activeOpt ? colors.textPrimary : colors.textMuted, fontSize: fontSize.base }} numberOfLines={1}>
              {activeOpt ? activeOpt.label : placeholder}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>▾</Text>
          </Pressable>
          <Modal visible={selectOpen} transparent animationType="fade" onRequestClose={() => setSelectOpen(false)}>
            <Pressable style={styles.selectBackdrop} onPress={() => setSelectOpen(false)}>
              <View style={[styles.selectSheet, { backgroundColor: colors.card, borderColor: colors.border }, shadows.soft]}>
                <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: fontSize.base, marginBottom: 10 }}>
                  {label || placeholder}
                </Text>
                <ScrollView style={{ maxHeight: 280 }}>
                  {options.map((opt) => {
                    const selected = String(opt.value) === stringValue;
                    return (
                      <Pressable
                        key={String(opt.value)}
                        onPress={() => {
                          onChangeText(String(opt.value));
                          setSelectOpen(false);
                        }}
                        style={{
                          paddingVertical: 11,
                          paddingHorizontal: 12,
                          borderRadius: radii.sm,
                          backgroundColor: selected ? colors.primaryLight : 'transparent',
                        }}
                      >
                        <Text style={{ color: selected ? colors.primary : colors.textPrimary, fontWeight: selected ? '700' : '500', fontSize: fontSize.base }}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </Pressable>
          </Modal>
        </>
      );
    }

    const isPhoneComplete = isPhone && stringValue.length === effectiveMaxLength;

    return (
      <View style={styles.inputContainer}>
        <TextInput
          value={stringValue}
          onChangeText={handleTextChange}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isPassword && !showPassword}
          editable={!disabled}
          multiline={isTextArea}
          numberOfLines={isTextArea ? numberOfLines : 1}
          maxLength={effectiveMaxLength}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          keyboardType={
            isPhone
              ? 'number-pad'
              : type === 'number'
              ? 'numeric'
              : type === 'email'
              ? 'email-address'
              : 'default'
          }
          inputMode={
            isPhone || type === 'number'
              ? 'numeric'
              : type === 'email'
              ? 'email'
              : 'text'
          }
          autoComplete={isPhone ? 'tel' : type === 'email' ? 'email' : undefined}
          style={[
            styles.input,
            {
              borderColor: getBorderColor(),
              borderWidth: isFocused ? 1.5 : 1,
              borderRadius: radii.md,
              paddingHorizontal: spacing.md,
              paddingVertical: isTextArea ? spacing.sm : 0,
              backgroundColor: disabled ? (isDark ? '#0F172A' : '#F1F5F9') : colors.card,
              color: colors.textPrimary,
              fontSize: fontSize.base,
              minHeight: isTextArea ? numberOfLines * 24 + 16 : Math.max(inputHeight, touchTargets.minHeight),
            },
            Platform.OS === 'web' ? ({ outlineStyle: 'none', transition: 'border-color 150ms ease' } as any) : null,
            isPassword && { paddingRight: 56 },
            isPhone && { paddingRight: 64 },
            disabled && { opacity: 0.6 },
          ]}
          autoCapitalize="none"
        />

        {isPhone && (
          <View style={styles.rightAccessory} pointerEvents="none">
            <View
              style={[
                styles.counterPill,
                {
                  backgroundColor: isPhoneComplete
                    ? colors.successBg
                    : isDark
                    ? '#1e293b'
                    : '#F1F5F9',
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: isPhoneComplete ? colors.successText : colors.textMuted,
                }}
              >
                {isPhoneComplete ? `✓ ${effectiveMaxLength}` : `${stringValue.length}/${effectiveMaxLength}`}
              </Text>
            </View>
          </View>
        )}

        {isPassword && (
          <Pressable
            onPress={() => setShowPassword(!showPassword)}
            style={styles.eyeButton}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
          >
            <Text style={{ color: colors.primary, fontSize: fontSize.xs, fontWeight: '600' }}>
              {showPassword ? 'HIDE' : 'SHOW'}
            </Text>
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.wrapper, { marginBottom: spacing.md }, style]}>
      {label ? (
        <Text style={[styles.label, { color: colors.textPrimary, fontSize: fontSize.sm, marginBottom: spacing.xs }]}>
          {label}
        </Text>
      ) : null}

      {renderContent()}

      {hasError ? (
        <Text style={[styles.errorText, { color: colors.error, fontSize: fontSize.xs, marginTop: 4 }]}>
          {error}
        </Text>
      ) : helperText ? (
        <Text style={[styles.helperText, { color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 4 }]}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    fontWeight: '600',
  },
  inputContainer: {
    position: 'relative',
    width: '100%',
  },
  input: {
    borderWidth: 1,
    width: '100%',
  },
  rightAccessory: {
    position: 'absolute',
    right: 10,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  counterPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  eyeButton: {
    position: 'absolute',
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  errorText: {
    fontWeight: '500',
  },
  helperText: {
    fontWeight: '400',
  },
  selectBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  selectSheet: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
});
