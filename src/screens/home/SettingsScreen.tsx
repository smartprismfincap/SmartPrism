import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert,
  Modal, ActivityIndicator, ScrollView, Linking, Switch,
} from 'react-native';
import Constants from 'expo-constants';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { logoutApi, updateBiometricEnabled } from '../../api/authApi';
import { deleteProfile } from '../../api/paymentApi';
import { REGISTERED_MOBILE_KEY, useAuthStore } from '../../stores/authStore';
import { useBiometricPermission } from '../../hooks/usePermission';
import { logBiometricServer } from '../../utils/biometricServerLog';
import { storageRemove } from '../../utils/storage';
import { maskMobile } from '../../utils/maskMobile';
import { useConfigStore } from '../../stores/configStore';
import { COLORS } from '../../constants/colors';
import { APP_BRAND_NAME, COMPANY_FULL_NAME } from '../../constants/branding';
import { LegalContentKey } from '../../constants/legalContent';
import LegalFooter from '../../components/LegalFooter';
import MPINInput from '../../components/MPINInput';
import { logScreen, logAction } from '../../utils/logger';
import { resolveAuthErrorMessage } from '../../utils/errorMessage';

type Props = NativeStackScreenProps<AppStackParamList, 'Settings'>;

export default function SettingsScreen({ navigation }: Props) {
  const {
    logout: storeLogout, registeredMobile, customer,
    biometricOptedIn, setBiometricOptedIn,
  } = useAuthStore();
  const {
    companyContactName, companyEmail, companyPhone,
  } = useConfigStore();
  const appVersion = Constants.expoConfig?.version ?? '—';

  // ── Biometric toggle state ───────────────────────────────────────────────
  const { check: checkBiometric, authenticate } = useBiometricPermission();
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricToggling, setBiometricToggling]   = useState(false);

  useEffect(() => {
    checkBiometric().then(setBiometricSupported);
  }, []);

  const handleBiometricToggle = async (val: boolean) => {
    if (biometricToggling) return;
    setBiometricToggling(true);
    try {
      void logBiometricServer('settings_toggle', 'START', val ? 'enable' : 'disable');
      if (val) {
        // Require the user to verify their fingerprint before enabling
        const ok = await authenticate('Confirm fingerprint to enable biometric login');
        if (!ok) {
          void logBiometricServer('settings_toggle', 'FAIL', 'local_auth_rejected');
          Alert.alert('Not Verified', 'Fingerprint verification failed. Biometric login was not enabled.');
          return;
        }
      }
      await updateBiometricEnabled(val);
      await setBiometricOptedIn(val);
      void logBiometricServer('settings_toggle', 'OK', val ? 'enabled' : 'disabled');
    } catch (e) {
      void logBiometricServer('settings_toggle', 'FAIL', String((e as Error)?.message ?? e));
      Alert.alert('Error', 'Could not update biometric setting. Please try again.');
    } finally {
      setBiometricToggling(false);
    }
  };

  const contactName  = companyContactName || COMPANY_FULL_NAME;
  const contactEmail = companyEmail;
  const contactPhone = companyPhone;

  const openLegal = (contentKey: LegalContentKey) => {
    navigation.navigate('LegalContent', { contentKey });
  };

  React.useEffect(() => { logScreen('SettingsScreen'); }, []);

  // Delete account modal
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
    logAction('LOGOUT');
    try { await logoutApi(); } catch {}
    try { await storageRemove('spf_last_ver_check_dt'); } catch {}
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
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>

      {/* ── Account info ── */}
      <Text style={styles.sectionLabel}>ACCOUNT</Text>
      <View style={styles.card}>
        <InfoRow
          label="Mobile"
          value={maskMobile(registeredMobile ?? customer?.phone ?? '')}
          last={!biometricSupported}
        />
        {biometricSupported && (
          <View style={styles.biometricRow}>
            <View style={styles.biometricLeft}>
              <Text style={styles.biometricLabel}>Fingerprint Login</Text>
              <Text style={styles.biometricHint}>Log in without typing your MPIN</Text>
            </View>
            <Switch
              value={biometricOptedIn}
              onValueChange={handleBiometricToggle}
              disabled={biometricToggling}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={biometricOptedIn ? COLORS.white : '#f4f3f4'}
            />
          </View>
        )}
      </View>

      {/* ── Contact ── */}
      <Text style={styles.sectionLabel}>CONTACT</Text>
      <View style={styles.card}>
        <InfoRow label="Company" value={contactName} />
        <ContactRow
          label="Email"
          value={contactEmail}
          onPress={contactEmail ? () => Linking.openURL(`mailto:${contactEmail}`) : undefined}
        />
        <ContactRow
          label="Phone"
          value={contactPhone}
          onPress={contactPhone ? () => Linking.openURL(`tel:${contactPhone.replace(/\s/g, '')}`) : undefined}
          last
        />
      </View>

      {/* ── Legal & Compliance ── */}
      <Text style={styles.sectionLabel}>LEGAL & COMPLIANCE</Text>
      <View style={styles.card}>
        <LegalRow
          label="Privacy Policy"
          onPress={() => openLegal('privacy')}
        />
        <LegalRow
          label="Loan Example"
          onPress={() => openLegal('loanExample')}
        />
        <LegalRow
          label="Copyright"
          onPress={() => openLegal('copyright')}
          last
        />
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
        onPress={() => { logAction('DELETE_ACCOUNT_MODAL_OPEN'); setDeleteModal(true); }}
        accessibilityLabel="Delete Account"
        accessibilityRole="button"
      >
        <Text style={styles.deleteBtnText}>Delete Account</Text>
      </TouchableOpacity>

      <LegalFooter onOpenLegal={openLegal} showLinks={false} />
      <Text style={styles.versionText}>Version {appVersion}</Text>

      {/* ── Delete Confirmation Modal ── */}
      <Modal
        visible={deleteModal}
        transparent
        animationType="fade"
        onRequestClose={closeDeleteModal}
      >
        <View style={styles.overlay}>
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
              <ActivityIndicator color={COLORS.danger} style={{ marginTop: 20 }} />
            ) : (
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.cancelBtn]}
                  onPress={closeDeleteModal}
                  accessibilityLabel="Cancel"
                  accessibilityRole="button"
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalBtn,
                    styles.confirmDeleteBtn,
                    deleteMpin.length !== 4 && styles.confirmDeleteBtnDisabled,
                  ]}
                  onPress={handleDeleteAccount}
                  disabled={deleteMpin.length !== 4}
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

function ContactRow({
  label, value, onPress, last,
}: {
  label: string; value: string; onPress?: () => void; last?: boolean;
}) {
  const display = value?.trim() || '—';
  const isLink  = Boolean(onPress && value?.trim());

  if (!isLink) {
    return <InfoRow label={label} value={display} last={last} />;
  }

  return (
    <TouchableOpacity
      style={[styles.row, !last && styles.rowBorder]}
      onPress={onPress}
      accessibilityLabel={`${label}: ${display}`}
      accessibilityRole="link"
    >
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, styles.contactLink]}>{display}</Text>
    </TouchableOpacity>
  );
}

function LegalRow({ label, onPress, last }: { label: string; onPress: () => void; last?: boolean }) {
  return (
    <TouchableOpacity
      style={[styles.row, !last && styles.rowBorder]}
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityRole="button"
    >
      <Text style={styles.rowText}>{label}</Text>
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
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
  contactLink: { color: COLORS.primary },

  biometricRow:  {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.border,
  },
  biometricLeft:  { flex: 1, marginRight: 12 },
  biometricLabel: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  biometricHint:  { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },

  logoutBtn:   { backgroundColor: COLORS.white, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 24, borderWidth: 1, borderColor: COLORS.border },
  logoutBtnText:{ fontSize: 15, fontWeight: '600', color: COLORS.text },

  deleteBtn:    { borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 10, borderWidth: 1.5, borderColor: COLORS.danger },
  deleteBtnText:{ fontSize: 15, fontWeight: '600', color: COLORS.danger },

  versionText:  { fontSize: 11, color: COLORS.textMuted, textAlign: 'center', marginBottom: 8 },

  // Modal
  overlay:          { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalBox:         { backgroundColor: COLORS.white, borderRadius: 14, padding: 24, width: '100%' },
  modalTitle:       { fontSize: 18, fontWeight: '700', color: COLORS.danger, marginBottom: 12 },
  modalBody:        { fontSize: 14, color: COLORS.text, lineHeight: 22 },
  mpinLabel:        { fontSize: 13, fontWeight: '600', color: COLORS.text, marginTop: 20, marginBottom: 8, textAlign: 'center' },
  mpinError:        { color: COLORS.danger, fontSize: 12, marginTop: 8, textAlign: 'center' },
  modalActions:     { flexDirection: 'row', gap: 12, marginTop: 24 },
  modalBtn:         { flex: 1, borderRadius: 8, padding: 13, alignItems: 'center' },
  cancelBtn:        { borderWidth: 1.5, borderColor: COLORS.border },
  cancelText:       { color: COLORS.text, fontWeight: '600' },
  confirmDeleteBtn: { backgroundColor: COLORS.danger },
  confirmDeleteBtnDisabled: { opacity: 0.45 },
  confirmDeleteText:{ color: COLORS.white, fontWeight: '700' },
});
