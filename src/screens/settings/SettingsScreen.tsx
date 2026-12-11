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
import { REGISTERED_MOBILE_KEY, useAuthStore } from '../../stores/authStore';
import { storageRemove } from '../../utils/storage';
import { COLORS } from '../../constants/colors';
import { APP_BRAND_NAME, COMPANY_FULL_NAME } from '../../constants/branding';
import MPINInput from '../../components/MPINInput';
import { resolveAuthErrorMessage } from '../../utils/errorMessage';

type Props = NativeStackScreenProps<AppStackParamList, 'Settings'>;

export default function SettingsScreen(_props: Props) {
  const { logout: storeLogout } = useAuthStore();
  const privacyUrl: string = (Constants.expoConfig?.extra as any)?.privacyPolicyUrl ?? '';
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteMpin, setDeleteMpin]   = useState('');
  const [deleteMpinErr, setDeleteMpinErr] = useState('');
  const [deleting, setDeleting]       = useState(false);

  const closeDeleteModal = () => {
    setDeleteModal(false);
    setDeleteMpin('');
    setDeleteMpinErr('');
  };

  const handleLogout = async () => {
    try { await logoutApi(); } catch {}
    await storeLogout();
  };

  const handleDeleteAccount = async () => {
    if (deleteMpin.length !== 4) {
      setDeleteMpinErr('Enter your 4-digit MPIN to confirm deletion');
      return;
    }

    setDeleteMpinErr('');
    setDeleting(true);
    const mpinValue = deleteMpin;
    try {
      await deleteProfile(mpinValue);
      closeDeleteModal();
      await storageRemove(REGISTERED_MOBILE_KEY);
      await storeLogout();
      Alert.alert(
        'Account Deleted',
        `Your app account has been deleted. Your loan records remain with ${COMPANY_FULL_NAME}.`,
        [{ text: 'OK' }]
      );
    } catch (e: any) {
      setDeleteMpin('');
      setDeleteMpinErr(resolveAuthErrorMessage(e, 'Failed to delete account. Please try again.'));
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
        onRequestClose={closeDeleteModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Delete App Account?</Text>
            <Text style={styles.modalBody}>
              {`This will permanently delete your ${APP_BRAND_NAME} app account and revoke `}
              all active sessions.{'\n\n'}
              <Text style={{ fontWeight: '700' }}>
                {`Your loan records will remain with ${COMPANY_FULL_NAME}.`}
              </Text>
              {'\n\n'}This action cannot be undone.
            </Text>

            <Text style={styles.mpinLabel}>Enter your MPIN to confirm</Text>
            <MPINInput
              value={deleteMpin}
              onChange={(v) => { setDeleteMpin(v); setDeleteMpinErr(''); }}
              autoFocus={deleteModal}
              accessibilityLabel="Enter MPIN to confirm account deletion"
            />
            {deleteMpinErr ? <Text style={styles.mpinError}>{deleteMpinErr}</Text> : null}

            {deleting ? (
              <ActivityIndicator color={COLORS.danger} style={{ marginTop: 16 }} />
            ) : (
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.cancelBtn]}
                  onPress={closeDeleteModal}
                  accessibilityLabel="Cancel account deletion"
                  accessibilityRole="button"
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalBtn,
                    styles.deleteBtn,
                    deleteMpin.length !== 4 && styles.deleteBtnDisabled,
                  ]}
                  onPress={handleDeleteAccount}
                  disabled={deleteMpin.length !== 4}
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
  mpinLabel:     { fontSize: 13, fontWeight: '600', color: COLORS.text, marginTop: 20, marginBottom: 8, textAlign: 'center' },
  mpinError:     { color: COLORS.danger, fontSize: 12, marginTop: 8, textAlign: 'center' },
  modalActions:  { flexDirection: 'row', gap: 12, marginTop: 24 },
  modalBtn:      { flex: 1, borderRadius: 8, padding: 13, alignItems: 'center' },
  cancelBtn:     { borderWidth: 1.5, borderColor: COLORS.border },
  cancelBtnText: { color: COLORS.text, fontWeight: '600' },
  deleteBtn:     { backgroundColor: COLORS.danger },
  deleteBtnDisabled: { opacity: 0.45 },
  deleteBtnText: { color: COLORS.white, fontWeight: '700' },
});
