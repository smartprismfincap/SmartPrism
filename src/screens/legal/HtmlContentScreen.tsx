import React, { useEffect } from 'react';
import { StyleSheet, ActivityIndicator, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LEGAL_CONTENT, LegalContentKey } from '../../constants/legalContent';
import { COLORS } from '../../constants/colors';
import { logScreen } from '../../utils/logger';

export type HtmlContentParams = { contentKey: LegalContentKey };

type Props = NativeStackScreenProps<{ LegalContent: HtmlContentParams }, 'LegalContent'>;

export default function HtmlContentScreen({ route, navigation }: Props) {
  const { contentKey } = route.params;
  const content = LEGAL_CONTENT[contentKey];

  useEffect(() => {
    logScreen(`LegalContent:${contentKey}`);
    navigation.setOptions({ title: content.title });
  }, [contentKey, content.title, navigation]);

  return (
    <View style={styles.container}>
      <WebView
        originWhitelist={['*']}
        source={{ html: content.html }}
        style={styles.webview}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator color={COLORS.primary} size="large" />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  webview:   { flex: 1 },
  loading:   {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },
});
