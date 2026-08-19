import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert,
  Linking, Modal, ActivityIndicator, Switch, ScrollView,
} from 'react-native';
import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { logoutApi } from '../../api/authApi';
import { deleteProfile, updateProfile } from '../../api/paymentApi';
import { useAuthStore } from '../../stores/authStore';
import { maskMobile } from '../../utils/maskMobile';
import { COLORS } from '../../constants/colors';

type Props = NativeStackScreenProps<AppStackParamList, 'Settings'>;

const BIOMETRIC_KEY = 'spf_biometric_enabled';

export default function SettingsScreen(_props: Props) {
  const { logout: storeLogout, customerName } = useAuthStore();
  const [mobile, setMobile]         = useState('');
  const privacyUrl                  = (Constants.expoConfig?.extra as any)?.privacyPolicyUrl ?? '';
  const appVersion                  = Constants.expoConfig?.version ?? '—';

  // Biometric state
  const [bioSupported, setBioSupported]   = useState(false);
  const [bioEnabled, setBioEnabled]       = useState(false);
  const [bioToggling, setBioToggling]     = useState(false);

  // Delete account modal
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleting, setDeleting]       = useState(false);

  useEffect(() => {
    // Load persisted biometric preference from SecureStore
    SecureStore.getItemAsync(BIOMETRIC_KEY).then((val) => {
      setBioEnabled(val === 'true');
    });

    // Check hardware availability
    Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]).then(([hw, enrolled]) => setBioSupported(hw && enrolled));
  }, []);

  const handleBiometricToggle = async (value: boolean) => {
    setBioToggling(true);
    try {
      await SecureStore.setItemAsync(BIOMETRIC_KEY, String(value));
      await updateProfile({ biometric_enabled: value });
      setBioEnabled(value);
    } catch {
      Alert.alert('Error', 'Failed to update biometric preference. Please try again.');
    } finally {
      setBioToggling(false);
    }
  };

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
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>

      {/* ── Account info ── */}
      <Text style={styles.sectionLabel}>ACCOUNT</Text>
      <View style={styles.card}>
        <InfoRow label="Name"   value={customerName ?? '—'} />
        <InfoRow label="Mobile" value={maskMobile(mobile || '')} last />
      </View>

      {/* ── Security ── */}
      <Text style={styles.sectionLabel}>SECURITY</Text>
      <View style={styles.card}>
        {bioSupported && (
          <View style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowText}>Biometric Login</Text>
              <Text style={styles.rowSub}>Use fingerprint / Face ID to log in</Text>
            </View>
            {bioToggling
              ? <ActivityIndicator size="small" color={COLORS.primary} style={{ marginLeft: 8 }} />
              : (
                <Switch
                  value={bioEnabled}
                  onValueChange={handleBiometricToggle}
                  trackColor={{ false: COLORS.border, true: COLORS.primary }}
                  thumbColor={COLORS.white}
                  accessibilityLabel="Toggle biometric login"
                  accessibilityRole="switch"
                  accessibilityState={{ checked: bioEnabled }}
                />
              )}
          </View>
        )}
        <TouchableOpacity
          style={styles.row}
          onPress={() => Linking.openURL(privacyUrl)}
          accessibilityLabel="Privacy Policy"
          accessibilityRole="button"
        >
          <Text style={styles.rowText}>Privacy Policy</Text>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      </View>

      {/* ── App info ── */}
      <Text style={styles.sectionLabel}>APP</Text>
      <View style={styles.card}>
        <InfoRow label="Version" value={appVersion} last />
      </View>

      {/* ── Actions ── */}
      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={handleLogout}
        accessibilityLabel="Logout"
        accessibilityRole="button"
      >
        <Text style={styles.logoutBtnText}>Logout</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.deleteBtn}
        onPress={() => setDeleteModal(true)}
        accessibilityLabel="Delete Account"
        accessibilityRole="button"
      >
        <Text style={styles.deleteBtnText}>Delete Account</Text>
      </TouchableOpacity>

      {/* ── Delete Confirmation Modal ── */}
      <Modal
        visible={deleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModal(false)}
      >
        <View style={styles.overlay}>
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
              <ActivityIndicator color={COLORS.danger} style={{ marginTop: 20 }} />
            ) : (
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.cancelBtn]}
                  onPress={() => setDeleteModal(false)}
                  accessibilityLabel="Cancel"
                  accessibilityRole="button"
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.confirmDeleteBtn]}
                  onPress={handleDeleteAccount}
                  accessibilityLabel="Confirm delete account"
                  accessibilityRole="button"
                >
                  <Text style={styles.confirmDeleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

// ── Small helper ──────────────────────────────────────────────────────────────
function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll:      { flex: 1, backgroundColor: COLORS.background },
  container:   { padding: 16, paddingBottom: 40 },
  sectionLabel:{ fontSize: 11, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 0.8, marginTop: 20, marginBottom: 6, marginLeft: 4 },
  card:        { backgroundColor: COLORS.white, borderRadius: 12, overflow: 'hidden', elevation: 1 },

  row:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  rowBorder:   { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border },
  rowText:     { fontSize: 15, color: COLORS.text },
  rowSub:      { fontSize: 11, color: COLORS.textMuted, marginTop: 1 },
  chevron:     { fontSize: 20, color: COLORS.textMuted },
  infoLabel:   { fontSize: 13, color: COLORS.textMuted },
  infoValue:   { fontSize: 14, fontWeight: '600', color: COLORS.text },

  logoutBtn:   { backgroundColor: COLORS.white, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 24, borderWidth: 1, borderColor: COLORS.border },
  logoutBtnText:{ fontSize: 15, fontWeight: '600', color: COLORS.text },

  deleteBtn:   { borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 10, borderWidth: 1.5, borderColor: COLORS.danger },
  deleteBtnText:{ fontSize: 15, fontWeight: '600', color: COLORS.danger },

  // Modal
  overlay:          { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalBox:         { backgroundColor: COLORS.white, borderRadius: 14, padding: 24, width: '100%' },
  modalTitle:       { fontSize: 18, fontWeight: '700', color: COLORS.danger, marginBottom: 12 },
  modalBody:        { fontSize: 14, color: COLORS.text, lineHeight: 22 },
  modalActions:     { flexDirection: 'row', gap: 12, marginTop: 24 },
  modalBtn:         { flex: 1, borderRadius: 8, padding: 13, alignItems: 'center' },
  cancelBtn:        { borderWidth: 1.5, borderColor: COLORS.border },
  cancelText:       { color: COLORS.text, fontWeight: '600' },
  confirmDeleteBtn: { backgroundColor: COLORS.danger },
  confirmDeleteText:{ color: COLORS.white, fontWeight: '700' },
});
