import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { colors, ui } from './theme';

/** Asks for the password. `unlock` resolves to an error message, or '' when it worked. */
export function Unlock({ unlock }: { unlock: (password: string) => Promise<string> }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = !busy && text !== '';

  async function submit() {
    if (!ready) return;
    setBusy(true);
    setError(await unlock(text));
    setBusy(false);
  }

  return (
    <View style={[ui.card, { width: '100%', maxWidth: 400, alignSelf: 'center', marginTop: 48, gap: 16 }]}>
      <Text accessibilityRole="header" style={ui.title}>Enter your password</Text>
      <TextInput
        accessibilityLabel="Password"
        autoComplete="current-password"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus
        secureTextEntry
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        style={[ui.input, error !== '' && { borderColor: colors.danger }]}
      />
      {error !== '' && <Text role="alert" style={ui.danger}>{error}</Text>}
      <Pressable accessibilityRole="button" disabled={!ready} onPress={submit} style={[ui.button, !ready && { backgroundColor: colors.surface2 }]}>
        <Text style={[ui.buttonText, !ready && { color: colors.muted }]}>Unlock</Text>
      </Pressable>
    </View>
  );
}
