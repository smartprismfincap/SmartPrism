import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';
import { COPYRIGHT_TEXT, COMPANY_FULL_NAME } from '../constants/branding';
import { LegalContentKey } from '../constants/legalContent';

type Props = {
  onOpenLegal: (key: LegalContentKey) => void;
  showLinks?: boolean;
};

export default function LegalFooter({ onOpenLegal, showLinks = true }: Props) {
  return (
    <View style={styles.container}>
      {showLinks && (
        <View style={styles.links}>
          <TouchableOpacity onPress={() => onOpenLegal('privacy')} accessibilityRole="button">
            <Text style={styles.link}>Privacy Policy</Text>
          </TouchableOpacity>
          <Text style={styles.sep}>|</Text>
          <TouchableOpacity onPress={() => onOpenLegal('loanExample')} accessibilityRole="button">
            <Text style={styles.link}>Loan Example</Text>
          </TouchableOpacity>
          <Text style={styles.sep}>|</Text>
          <TouchableOpacity onPress={() => onOpenLegal('copyright')} accessibilityRole="button">
            <Text style={styles.link}>Copyright</Text>
          </TouchableOpacity>
        </View>
      )}
      <Text style={styles.company}>{COMPANY_FULL_NAME}</Text>
      <Text style={styles.copyright}>{COPYRIGHT_TEXT}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginTop: 24, gap: 4, paddingHorizontal: 16 },
  links:     { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 6, marginBottom: 8 },
  link:      { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  sep:       { fontSize: 12, color: COLORS.textMuted },
  company:   { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, textAlign: 'center' },
  copyright: { fontSize: 11, color: COLORS.textMuted, textAlign: 'center' },
});
