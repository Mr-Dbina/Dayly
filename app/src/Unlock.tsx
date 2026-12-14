import { useState } from 'react';
import { View } from 'react-native';
import { Button, Field, Heading, Problem } from './controls';
import { colors, ui } from './theme';

/** Asks for the password. `unlock` resolves to an error message, or '' when it worked. */
export function Unlock({ unlock }: { unlock: (password: string) => Promise<string> }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  async function submit() {
    setError(text === '' ? 'Please type your password.' : await unlock(text));
  }

  return (
    <View style={[ui.card, { width: '100%', maxWidth: 440, alignSelf: 'center', marginTop: 32, gap: 16 }]}>
      <Heading>Welcome</Heading>
      <Field
        label="Password"
        autoComplete="current-password"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus
        secureTextEntry
        maxLength={undefined}
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        style={error !== '' && { borderColor: colors.danger }}
      />
      <Problem text={error} />
      <Button text="Open my budget" onPress={submit} />
    </View>
  );
}
