import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { getTouchHitSlop } from '@/constants/customerTheme';

function CustomerInput({
  name,
  label,
  value,
  onChangeText,
  placeholder,
  helperText,
  errorMessage,
  fieldErrors,
  keyboardType,
  autoCapitalize = 'sentences',
  autoCorrect = true,
  autoComplete,
  textContentType,
  returnKeyType,
  blurOnSubmit,
  onSubmitEditing,
  maxLength,
  inputRef,
  secureTextEntry = false,
  multiline = false,
  numberOfLines = 1,
  editable = true,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  onRightIconPress,
  style,
}) {
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();
  const [focused, setFocused] = useState(false);
  const [revealSecret, setRevealSecret] = useState(false);

  const resolvedError =
    errorMessage || (name && fieldErrors && fieldErrors[name]) || null;

  const borderColor = resolvedError
    ? colors.bad
    : focused
      ? colors.accent
      : colors.edge;

  return (
    <View style={[styles.container, { gap: spacing.xs + 2 }, style]}>
      {label ? (
        <Text
          style={[
            typography.ui,
            { color: colors.sub, includeFontPadding: false },
          ]}
        >
          {label}
        </Text>
      ) : null}

      <View
        style={[
          styles.inputWrapper,
          {
            minHeight: multiline
              ? Math.max(96, numberOfLines * 24)
              : Math.max(50, accessibility.minTouchTarget),
            borderRadius: radii.control,
            borderColor,
            backgroundColor: editable ? colors.paper : colors.soft,
            paddingHorizontal: spacing.lg,
            alignItems: multiline ? 'flex-start' : 'center',
            paddingVertical: multiline ? spacing.md : 0,
            gap: spacing.sm,
          },
        ]}
      >
        {LeftIcon ? (
          <LeftIcon size={19} color={colors.sub} strokeWidth={1.85} />
        ) : null}

        <TextInput
          ref={inputRef}
          accessibilityLabel={label || placeholder || name}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.sub}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={secureTextEntry ? false : autoCorrect}
          autoComplete={autoComplete}
          textContentType={textContentType}
          returnKeyType={returnKeyType}
          blurOnSubmit={blurOnSubmit}
          onSubmitEditing={onSubmitEditing}
          maxLength={maxLength}
          secureTextEntry={secureTextEntry && !revealSecret}
          multiline={multiline}
          numberOfLines={numberOfLines}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[
            typography.body,
            styles.input,
            {
              color: colors.ink,
              includeFontPadding: false,
            },
          ]}
        />

        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealSecret ? 'Hide password' : 'Show password'}
            hitSlop={getTouchHitSlop(28)}
            onPress={() => setRevealSecret((prev) => !prev)}
            style={styles.trailingButton}
          >
            {revealSecret ? (
              <EyeOff size={19} color={colors.sub} strokeWidth={1.85} />
            ) : (
              <Eye size={19} color={colors.sub} strokeWidth={1.85} />
            )}
          </Pressable>
        ) : RightIcon ? (
          <Pressable
            accessibilityRole={onRightIconPress ? 'button' : undefined}
            disabled={!onRightIconPress}
            hitSlop={getTouchHitSlop(28)}
            onPress={onRightIconPress}
            style={styles.trailingButton}
          >
            <RightIcon size={19} color={colors.sub} strokeWidth={1.85} />
          </Pressable>
        ) : null}
      </View>

      {resolvedError ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[
            typography.meta,
            { color: colors.bad, includeFontPadding: false },
          ]}
        >
          {resolvedError}
        </Text>
      ) : helperText ? (
        <Text
          style={[
            typography.meta,
            { color: colors.sub, includeFontPadding: false },
          ]}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

export default CustomerInput;

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  inputWrapper: {
    borderWidth: 1,
    flexDirection: 'row',
  },
  input: {
    flex: 1,
    paddingVertical: 0,
  },
  trailingButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
