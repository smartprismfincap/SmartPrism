import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';

interface Props {
  value:       string;
  onChange:    (raw: string) => void;
  minAmount?:  number;
  maxAmount?:  number;
  disabled?:   boolean;
  hint?:       string;
  label?:      string;
}

function toInr(raw: string): string {
  const n = parseFloat(raw);
  if (isNaN(n)) return '';
  return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function strip(val: string): string {
  return val.replace(/[₹,\s]/g, '');
}

export default function AmountInput({
  value, onChange, minAmount = 1, maxAmount, disabled = false, hint, label,
}: Props) {
  const [focused, setFocused] = useState(false);

  const numVal   = parseFloat(value);
  const tooLow   = !isNaN(numVal) && numVal < minAmount;
  const tooHigh  = !isNaN(numVal) && maxAmount !== undefined && maxAmount > 0 && numVal > maxAmount;
  const isError  = (tooLow || tooHigh) && !focused && !disabled;

  const handleChange = (text: string) => {
    // Allow digits + single decimal point only
    const clean = text.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
    onChange(clean);
  };

  const handleFocus = () => setFocused(true);

  const handleBlur = () => {
    setFocused(false);
    const cleaned = strip(value);
    if (cleaned && !isNaN(parseFloat(cleaned))) {
      onChange(cleaned);
    }
  };

  const displayValue = focused ? value : (value ? toInr(value) : '');

  return (
    <View style={styles.wrapper}>
      {label && <Text style={styles.label}>{label}</Text>}

      <TextInput
        style={[
          styles.input,
          isError   && styles.inputError,
          disabled  && styles.inputDisabled,
        ]}
        value={displayValue}
        onChangeText={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        keyboardType="decimal-pad"
        editable={!disabled}
        placeholder="0.00"
        placeholderTextColor={COLORS.textMuted}
        secureTextEntry={false}
        importantForAutofill="no"
        accessibilityLabel={label ?? 'Payment amount'}
        accessibilityRole="none"
      />

      {hint && <Text style={styles.hint}>{hint}</Text>}

      {isError && (
        <Text style={styles.errorText}>
          {tooLow
            ? `Minimum amount is ₹${minAmount.toLocaleString('en-IN')}`
            : `Amount cannot exceed ₹${maxAmount?.toLocaleString('en-IN')}`
          }
        </Text>
      )}

      {disabled && (
        <Text style={styles.hint}>Partial payments are disabled — amount locked to full EMI</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper:      { width: '100%', marginBottom: 4 },
  label:        { fontSize: 13, color: COLORS.textMuted, marginBottom: 6, fontWeight: '500' },
  input:        {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    backgroundColor: COLORS.white,
    textAlign: 'center',
  },
  inputError:   { borderColor: COLORS.overdue },
  inputDisabled:{ backgroundColor: '#f7f7f7', color: COLORS.textMuted },
  hint:         { fontSize: 12, color: COLORS.textMuted, marginTop: 5, textAlign: 'center' },
  errorText:    { fontSize: 12, color: COLORS.overdue, marginTop: 5, textAlign: 'center' },
});
