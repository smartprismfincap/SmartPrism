import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { APP_BRAND_NAME, LOGO } from '../constants/branding';
import { COLORS } from '../constants/colors';

type Props = {
  logoSize?: number;
  fontSize?: number;
};

export default function BrandHeader({ logoSize = 50, fontSize = 26 }: Props) {
  return (
    <View style={styles.container} accessibilityRole="header">
      <Image
        source={LOGO}
        style={{ width: logoSize, height: logoSize }}
        resizeMode="contain"
        accessibilityLabel={`${APP_BRAND_NAME} logo`}
      />
      <Text style={[styles.brand, { fontSize }]}>{APP_BRAND_NAME}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginBottom: 4 },
  brand:     { fontWeight: '800', color: COLORS.primary, textAlign: 'center', marginTop: 8 },
});
