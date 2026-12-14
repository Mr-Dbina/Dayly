import { useState } from 'react';
import { View } from 'react-native';
import { Button, Field, Heading, Problem } from './controls';
import { colors, ui } from './theme';

/** Asks for the password. `unlock` resolves to an error message, or '' when it worked. */
export function Unlock({ unlock }: { unlock: (password: string) => Promise<string> }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);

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
        secureTextEntry={!visible}
        maxLength={undefined}
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        style={error !== '' && { borderColor: colors.danger }}
      />
      <Problem text={error} />
      <View style={ui.wrap}>
        <Button text="Open my budget" onPress={submit} />
        <Button kind="plain" text={visible ? 'Hide password' : 'Show password'} onPress={() => setVisible(!visible)} />
      </View>
    </View>
  );
}
