import React, { useRef, useEffect } from 'react';
import {
  View, TextInput, TouchableOpacity, StyleSheet, StyleProp, ViewStyle,
} from 'react-native';
import { COLORS } from '../constants/colors';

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
 * – Shows filled/empty dots — never the actual digit, even briefly.
 * – Single hidden TextInput captures all keypresses.
 * – secureTextEntry + number-pad + importantForAutofill="no".
 */
const MPINInput = React.forwardRef<View, Props>(({
  length = 4,
  value,
  onChange,
  autoFocus = false,
  style,
  accessibilityLabel = 'MPIN input',
}, _ref) => {
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (autoFocus) {
      const t = setTimeout(() => inputRef.current?.focus(), 150);
      return () => clearTimeout(t);
    }
  }, [autoFocus]);

  const handleChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, length);
    onChange(digits);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => inputRef.current?.focus()}
      style={[styles.container, style]}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityHint="Tap to enter MPIN"
    >
      {/* Hidden real input — captures digits, never visible */}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        keyboardType="number-pad"
        maxLength={length}
        secureTextEntry
        caretHidden
        style={styles.hiddenInput}
        importantForAutofill="no"
        textContentType="none"
        autoComplete="off"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />

      {/* Visible dot indicators */}
      <View style={styles.dots}>
        {Array.from({ length }, (_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < value.length ? styles.dotFilled : styles.dotEmpty,
            ]}
          />
        ))}
      </View>
    </TouchableOpacity>
  );
});

MPINInput.displayName = 'MPINInput';
export default MPINInput;

const DOT_SIZE = 18;

const styles = StyleSheet.create({
  container:   {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    top: 0,
    left: 0,
  },
  dots:       { flexDirection: 'row', gap: 20 },
  dot:        {
    width:  DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  dotFilled:  { backgroundColor: COLORS.primary },
  dotEmpty:   { backgroundColor: 'transparent' },
});
