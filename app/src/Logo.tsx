import { Image, Text, View } from 'react-native';
import { colors, ui } from './theme';

/** The brand icon with the name as text: the navy letters of dayly-logo.svg cannot be read on the dark background. */
export function Logo() {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Dayly" style={ui.row}>
      <Image source={require('../assets/logo.png')} style={{ width: 32, height: 32 }} />
      <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.7 }}>
        day<Text style={{ color: colors.brand }}>ly</Text>
      </Text>
    </View>
  );
}
