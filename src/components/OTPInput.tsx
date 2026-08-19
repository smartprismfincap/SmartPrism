import React, { useRef, useState, useCallback } from 'react';
import {
  View, TextInput, StyleSheet, NativeSyntheticEvent,
  TextInputKeyPressEventData, StyleProp, ViewStyle,
} from 'react-native';
import { COLORS } from '../constants/colors';

interface Props {
  length?: number;
  value: string;
  onChange: (otp: string) => void;
  /** true on OTP screens (allow SMS autofill); false on MPIN screens */
  allowAutofill?: boolean;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * N individual boxes (default 6).
 * – Auto-advances focus on digit entry.
 * – Backspaces to prior box when current box is empty.
 * – secureTextEntry always on.
 */
const OTPInput = React.forwardRef<View, Props>(({
  length = 6,
  value,
  onChange,
  allowAutofill = true,
  autoFocus = true,
  style,
}, _ref) => {
  const inputs = useRef<(TextInput | null)[]>([]);
  const digits  = Array.from({ length }, (_, i) => value[i] ?? '');

  const focus = useCallback((i: number) => {
    inputs.current[Math.max(0, Math.min(i, length - 1))]?.focus();
  }, [length]);

  const handleChange = useCallback((text: string, index: number) => {
    // Accept only single digit
    const digit = text.replace(/\D/g, '').slice(-1);
    const arr   = Array.from({ length }, (_, i) => value[i] ?? '');
    arr[index]  = digit;
    const next  = arr.join('');
    onChange(next);
    if (digit && index < length - 1) focus(index + 1);
  }, [value, length, onChange, focus]);

  const handleKeyPress = useCallback((
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number
  ) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      // Clear previous box and move focus back
      const arr  = Array.from({ length }, (_, i) => value[i] ?? '');
      arr[index - 1] = '';
      onChange(arr.join(''));
      focus(index - 1);
    }
  }, [digits, value, length, onChange, focus]);

  return (
    <View style={[styles.row, style]} accessibilityLabel="OTP input">
      {digits.map((digit, i) => (
        <TextInput
          key={i}
          ref={(el) => { inputs.current[i] = el; }}
          style={[styles.box, digit ? styles.boxFilled : null]}
          value={digit}
          onChangeText={(t) => handleChange(t, i)}
          onKeyPress={(e) => handleKeyPress(e, i)}
          keyboardType="number-pad"
          maxLength={1}
          secureTextEntry
          autoFocus={autoFocus && i === 0}
          selectTextOnFocus
          // Play Store: allow SMS autofill on OTP screens, block on MPIN screens
          importantForAutofill={allowAutofill ? 'yes' : 'no'}
          textContentType={allowAutofill ? 'oneTimeCode' : 'none'}
          accessibilityLabel={`OTP digit ${i + 1}`}
          caretHidden
        />
      ))}
    </View>
  );
});

OTPInput.displayName = 'OTPInput';
export default OTPInput;

const styles = StyleSheet.create({
  row:      { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  box:      {
    flex: 1,
    height: 52,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    backgroundColor: COLORS.white,
  },
  boxFilled: { borderColor: COLORS.primary, backgroundColor: '#eef4ff' },
});
