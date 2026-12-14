// Every color, size and shared style of the app. Change the look here. The colors come from the logo.
import { StyleSheet } from 'react-native';

export const colors = {
  bg: '#f2f8f6',
  surface: '#ffffff',
  tint: '#def3ec', // soft mint: the active page, filled calendar days
  line: '#d3e2dd',
  inputLine: '#5f7a73',
  text: '#0f172a',
  text2: '#3f4c5c',
  accent: '#0f766e',
  onAccent: '#ffffff',
  mint: '#34d399',
  amber: '#fbbf24', // adding spending, today, and bills due soon
  danger: '#b42318',
};

export const ui = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 20, padding: 20, gap: 12 },
  title: { color: colors.text, fontSize: 24, fontWeight: '700' },
  heading: { color: colors.text, fontSize: 18, fontWeight: '700' },
  text: { color: colors.text, fontSize: 16, lineHeight: 23 },
  strong: { color: colors.text, fontSize: 16, lineHeight: 23, fontWeight: '700' },
  small: { color: colors.text2, fontSize: 14, lineHeight: 20 },
  danger: { color: colors.danger, fontSize: 16, lineHeight: 23, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  field: { gap: 6, width: '100%', maxWidth: 400 }, // boxes and the due-day calendar line up
  divider: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 16 },
  input: {
    minHeight: 44, minWidth: 0, paddingHorizontal: 12, borderRadius: 12, borderWidth: 2,
    borderColor: colors.inputLine, backgroundColor: colors.surface, color: colors.text, fontSize: 16, // iPhone browsers zoom in on smaller boxes
  },
});
