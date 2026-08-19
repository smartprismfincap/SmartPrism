import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert,
  Linking, Modal, ActivityIndicator,
} from 'react-native';
import Constants from 'expo-constants';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { logoutApi } from '../../api/authApi';
import { deleteProfile } from '../../api/paymentApi';
import { useAuthStore } from '../../stores/authStore';
import { COLORS } from '../../constants/colors';

type Props = NativeStackScreenProps<AppStackParamList, 'Settings'>;

export default function SettingsScreen(_props: Props) {
  const { logout: storeLogout } = useAuthStore();
  const privacyUrl: string = (Constants.expoConfig?.extra as any)?.privacyPolicyUrl ?? '';
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleting, setDeleting]       = useState(false);

  const handleLogout = async () => {
    try { await logoutApi(); } catch {}
    await storeLogout();
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteProfile();
      setDeleteModal(false);
      await storeLogout();
      // Toast won't show after logout clears state, use Alert instead
      Alert.alert(
        'Account Deleted',
        'Your app account has been deleted. Your loan records remain with SPF Finance.',
        [{ text: 'OK' }]
      );
    } catch (e: any) {
      setDeleteModal(false);
      Alert.alert('Error', e?.response?.data?.message ?? 'Failed to delete account. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.row}
        onPress={() => Linking.openURL(privacyUrl)}
        accessibilityLabel="Privacy Policy"
        accessibilityRole="button"
      >
        <Text style={styles.rowText}>Privacy Policy</Text>
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.row}
        onPress={handleLogout}
        accessibilityLabel="Logout"
        accessibilityRole="button"
      >
        <Text style={styles.rowText}>Logout</Text>
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.row, styles.dangerRow]}
        onPress={() => setDeleteModal(true)}
        accessibilityLabel="Delete Account"
        accessibilityRole="button"
      >
        <Text style={[styles.rowText, { color: COLORS.danger }]}>Delete Account</Text>
        <Text style={[styles.chevron, { color: COLORS.danger }]}>›</Text>
      </TouchableOpacity>

      {/* ── Delete Confirmation Modal ── */}
      <Modal
        visible={deleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Delete App Account?</Text>
            <Text style={styles.modalBody}>
              This will permanently delete your SPF Finance app account and revoke
              all active sessions.{'\n\n'}
              <Text style={{ fontWeight: '700' }}>
                Your loan records will remain with SPF Finance.
              </Text>
              {'\n\n'}This action cannot be undone.
            </Text>

            {deleting ? (
              <ActivityIndicator color={COLORS.danger} style={{ marginTop: 16 }} />
            ) : (
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.cancelBtn]}
                  onPress={() => setDeleteModal(false)}
                  accessibilityLabel="Cancel account deletion"
                  accessibilityRole="button"
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.deleteBtn]}
                  onPress={handleDeleteAccount}
                  accessibilityLabel="Confirm delete account"
                  accessibilityRole="button"
                >
                  <Text style={styles.deleteBtnText}>Delete Account</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  row:           { backgroundColor: COLORS.white, borderRadius: 8, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, elevation: 1 },
  dangerRow:     { borderWidth: 1, borderColor: COLORS.danger },
  rowText:       { fontSize: 15, color: COLORS.text },
  chevron:       { fontSize: 20, color: COLORS.textMuted },

  // Modal
  modalOverlay:  { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalBox:      { backgroundColor: COLORS.white, borderRadius: 14, padding: 24, width: '100%' },
  modalTitle:    { fontSize: 18, fontWeight: '700', color: COLORS.danger, marginBottom: 12 },
  modalBody:     { fontSize: 14, color: COLORS.text, lineHeight: 22 },
  modalActions:  { flexDirection: 'row', gap: 12, marginTop: 24 },
  modalBtn:      { flex: 1, borderRadius: 8, padding: 13, alignItems: 'center' },
  cancelBtn:     { borderWidth: 1.5, borderColor: COLORS.border },
  cancelBtnText: { color: COLORS.text, fontWeight: '600' },
  deleteBtn:     { backgroundColor: COLORS.danger },
  deleteBtnText: { color: COLORS.white, fontWeight: '700' },
});
