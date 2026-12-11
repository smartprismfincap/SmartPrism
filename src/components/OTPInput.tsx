import React, { useRef, useEffect, useCallback, useImperativeHandle } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet, StyleProp, ViewStyle, Platform,
} from 'react-native';
import { COLORS } from '../constants/colors';

export interface OTPInputHandle {
  focus: () => void;
}

interface Props {
  length?: number;
  value: string;
  onChange: (otp: string) => void;
  /** Called when all digits are entered (manual, paste, or SMS autofill). */
  onComplete?: (otp: string) => void;
  /** true on OTP screens (allow SMS autofill); false on MPIN screens */
  allowAutofill?: boolean;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * OTP boxes with a single hidden input for reliable SMS autofill (iOS oneTimeCode / Android sms-otp).
 */
const OTPInput = React.forwardRef<OTPInputHandle, Props>(({
  length = 6,
  value,
  onChange,
  onComplete,
  allowAutofill = true,
  autoFocus = true,
  style,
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

  const handleChange = useCallback((text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, length);
    onChange(digits);
    if (digits.length === length) {
      onComplete?.(digits);
    }
  }, [length, onChange, onComplete]);

  const digits = Array.from({ length }, (_, i) => value[i] ?? '');
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <Pressable
      onPress={focusInput}
      style={[styles.wrapper, style]}
      accessibilityLabel="OTP input"
      accessibilityRole="button"
      accessibilityHint="Tap to enter OTP or use SMS autofill"
    >
      <View style={styles.row} pointerEvents="none">
        {digits.map((digit, i) => (
          <View
            key={i}
            style={[
              styles.box,
              digit ? styles.boxFilled : null,
              i === activeIndex && value.length < length ? styles.boxActive : null,
            ]}
          >
            <Text style={styles.digit}>{digit}</Text>
          </View>
        ))}
      </View>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        onPressIn={focusInput}
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={length}
        caretHidden
        showSoftInputOnFocus
        blurOnSubmit={false}
        style={styles.overlayInput}
        importantForAutofill={allowAutofill ? 'yes' : 'no'}
        textContentType={allowAutofill ? 'oneTimeCode' : 'none'}
        autoComplete={allowAutofill ? 'sms-otp' : 'off'}
        autoCorrect={false}
        spellCheck={false}
        accessibilityLabel="OTP entry field"
      />
    </Pressable>
  );
});

OTPInput.displayName = 'OTPInput';
export default OTPInput;

const styles = StyleSheet.create({
  wrapper: { width: '100%' },
  row:     { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  box: {
    flex: 1,
    height: 52,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: { borderColor: COLORS.primary, backgroundColor: '#eef4ff' },
  boxActive: { borderColor: COLORS.primary },
  digit:     { fontSize: 20, fontWeight: '700', color: COLORS.text },
  overlayInput: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.02,
    fontSize: 16,
    color: 'transparent',
    textAlign: 'center',
  },
});
