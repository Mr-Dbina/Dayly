import { Image, Text, View } from 'react-native';
import { colors, ui } from './theme';

/** The brand icon and name, in the colors of dayly-logo.svg. */
export function Logo() {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Dayly" style={ui.row}>
      <Image source={require('../assets/logo.png')} style={{ width: 40, height: 40 }} />
      <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.8 }}>
        day<Text style={{ color: colors.accent }}>ly</Text>
      </Text>
    </View>
  );
}
