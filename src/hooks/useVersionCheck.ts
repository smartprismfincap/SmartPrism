import { useCallback, useEffect, useRef } from 'react';
import { Alert, AppState, AppStateStatus, Linking } from 'react-native';
import Constants from 'expo-constants';
import { checkAppVersion } from '../api/paymentApi';
import { storageGet, storageSet } from '../utils/storage';
import { logAction, logError } from '../utils/logger';

const LAST_CHECK_KEY = 'spf_last_ver_check_dt';

function todayIsoDate(): string {
  return new Date().toISOString().split('T')[0];
}

function openDownloadLink(url: string | undefined | null): void {
  const link = (url ?? '').trim();
  if (link === '') return;
  Linking.openURL(link).catch((err) => logError(err, 'useVersionCheck.openURL'));
}

/**
 * Database-managed app version gate (Collection parity).
 * Runs on mount and when the app returns from background, including before login.
 * Network errors fail open so the user can continue.
 */
export function useVersionCheck(): void {
  const appState = useRef(AppState.currentState);
  const checkingRef = useRef(false);
  const alertOpenRef = useRef(false);

  const checkVersion = useCallback(async () => {
    if (checkingRef.current || alertOpenRef.current) return;

    const version = Constants.expoConfig?.version;
    if (!version) {
      logError(new Error('expoConfig.version missing'), 'useVersionCheck');
      return;
    }

    checkingRef.current = true;
    try {
      const lastCheckDt = await storageGet(LAST_CHECK_KEY);
      const { data } = await checkAppVersion(version);
      const updateData = data?.data;
      if (!updateData) return;

      logAction('VERSION_CHECK', {
        version,
        upd_required: updateData.upd_required,
        upd_request: updateData.upd_request,
        ver_upd: updateData.ver_upd,
      });

      if (updateData.upd_required === 1) {
        alertOpenRef.current = true;
        Alert.alert(
          'Update Required',
          'A mandatory update is available. Please update the application to continue.',
          [
            {
              text: 'Update Now',
              onPress: () => {
                openDownloadLink(updateData.download_link);
                alertOpenRef.current = false;
                setTimeout(() => {
                  void checkVersion();
                }, 1000);
              },
            },
          ],
          { cancelable: false },
        );
        return;
      }

      if (updateData.upd_request === 1 && lastCheckDt !== todayIsoDate()) {
        await storageSet(LAST_CHECK_KEY, todayIsoDate());
        alertOpenRef.current = true;
        Alert.alert(
          'New Version Available',
          'A new version of the app is available. Would you like to update?',
          [
            {
              text: 'Later',
              style: 'cancel',
              onPress: () => {
                alertOpenRef.current = false;
              },
            },
            {
              text: 'Update',
              onPress: () => {
                openDownloadLink(updateData.download_link);
                alertOpenRef.current = false;
              },
            },
          ],
          { onDismiss: () => { alertOpenRef.current = false; } },
        );
      }
    } catch (error) {
      logError(error, 'useVersionCheck');
    } finally {
      checkingRef.current = false;
    }
  }, []);

  useEffect(() => {
    void checkVersion();
  }, [checkVersion]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        void checkVersion();
      }
      appState.current = nextAppState;
    });
    return () => sub.remove();
  }, [checkVersion]);
}
