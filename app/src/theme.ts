// Every color, size and shared style of the app. Change the look here.
import { StyleSheet } from 'react-native';

export const colors = {
  bg: '#141414',
  surface: '#1c1c1b',
  surface2: '#262624',
  line: '#33322f',
  inputLine: '#716e67',
  text: '#f1efea',
  text2: '#b5b2ab',
  muted: '#aaa7a0',
  accent: '#fbbf24',
  onAccent: '#0f172a',
  brand: '#34d399',
  danger: '#f2907f',
};

export const ui = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 20, padding: 20 },
  title: { color: colors.text, fontSize: 20, fontWeight: '500' },
  text: { color: colors.text, fontSize: 15 },
  small: { color: colors.text2, fontSize: 14 },
  danger: { color: colors.danger, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  input: {
    minHeight: 44, minWidth: 0, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1,
    borderColor: colors.inputLine, backgroundColor: colors.bg, color: colors.text, fontSize: 16,
  },
  button: {
    minHeight: 44, paddingHorizontal: 16, borderRadius: 10, backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
  buttonText: { color: colors.onAccent, fontSize: 15, fontWeight: '500' },
  iconButton: { minWidth: 44, minHeight: 44, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
});
