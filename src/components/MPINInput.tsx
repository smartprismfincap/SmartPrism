import React, { useRef, useEffect, useCallback, useImperativeHandle } from 'react';
import {
  View, TextInput, Pressable, StyleSheet, StyleProp, ViewStyle, Platform,
} from 'react-native';
import { COLORS } from '../constants/colors';

export interface MPINInputHandle {
  focus: () => void;
}

interface Props {
  length?: number;
  value: string;
  onChange: (mpin: string) => void;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Dot-grid MPIN input.
 * – Digits never shown; overlay TextInput captures taps on the dot row.
 * – Tapping any dot refocuses the keyboard if it was dismissed.
 */
const MPINInput = React.forwardRef<MPINInputHandle, Props>(({
  length = 4,
  value,
  onChange,
  autoFocus = false,
  style,
  accessibilityLabel = 'MPIN input',
}, ref) => {
  const inputRef = useRef<TextInput>(null);

  const focusInput = useCallback(() => {
    inputRef.current?.focus();
    if (Platform.OS === 'android') {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, []);

  useImperativeHandle(ref, () => ({ focus: focusInput }), [focusInput]);

  useEffect(() => {
    if (autoFocus) {
      const t = setTimeout(focusInput, 150);
      return () => clearTimeout(t);
    }
  }, [autoFocus, focusInput]);

  const handleChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, length);
    onChange(digits);
  };

  return (
    <Pressable
      onPress={focusInput}
      style={[styles.container, style]}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityHint="Tap to enter MPIN"
    >
      <View style={styles.dots} pointerEvents="none">
        {Array.from({ length }, (_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < value.length ? styles.dotFilled : styles.dotEmpty,
              i === value.length && styles.dotActive,
            ]}
          />
        ))}
      </View>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        onPressIn={focusInput}
        keyboardType="number-pad"
        maxLength={length}
        secureTextEntry
        caretHidden
        showSoftInputOnFocus
        blurOnSubmit={false}
        style={styles.overlayInput}
        importantForAutofill="no"
        textContentType="oneTimeCode"
        autoComplete="off"
        accessibilityLabel={accessibilityLabel}
      />
    </Pressable>
  );
});

MPINInput.displayName = 'MPINInput';
export default MPINInput;

const DOT_SIZE = 18;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    minHeight: 56,
    width: '100%',
  },
  overlayInput: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.02,
    fontSize: 16,
    color: 'transparent',
    textAlign: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: 20,
    paddingVertical: 8,
  },
  dot: {
    width:  DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  dotFilled:  { backgroundColor: COLORS.primary },
  dotEmpty:   { backgroundColor: 'transparent' },
  dotActive:  { borderColor: COLORS.primary, transform: [{ scale: 1.08 }] },
});
