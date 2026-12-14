import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, type StyleProp, type TextStyle } from 'react-native';
import { parseMoney, plain } from './format';
import { colors, ui } from './theme';

/** Runs a change on the server, then reloads. Resolves to false when it failed. */
export type Run = (change: () => Promise<unknown>) => Promise<boolean>;

type EditProps = { label: string; value: string; placeholder?: string; numeric?: boolean; style?: StyleProp<TextStyle>; save: (text: string) => Promise<boolean> | false };

/** A text box that saves when you leave it. A value that cannot be saved stays, with a red border. */
function EditText({ label, value, placeholder, numeric, style, save }: EditProps) {
  const [text, setText] = useState(value);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    setText(value);
    setBad(false);
  }, [value]);

  async function commit() {
    if (text === value) return setBad(false);
    setBad(!(await save(text)));
  }

  return (
    <TextInput
      accessibilityLabel={bad ? `${label}, not saved, check the value` : label}
      style={[ui.input, numeric && { textAlign: 'right' }, style, bad && { borderColor: colors.danger }]}
      value={text}
      onChangeText={setText}
      onBlur={commit}
      onSubmitEditing={commit}
      placeholder={placeholder}
      placeholderTextColor={colors.muted}
      inputMode={numeric ? 'decimal' : 'text'}
      maxLength={numeric ? 20 : 100}
    />
  );
}

export function NameInput(props: { label: string; value: string; style?: StyleProp<TextStyle>; save: (name: string) => Promise<boolean> }) {
  return <EditText {...props} save={(text) => text.trim() !== '' && props.save(text.trim())} />;
}

/** `value` null shows the placeholder. Emptying the box saves null when `optional`, else 0. */
export function MoneyInput(props: {
  label: string; value: number | null; placeholder?: string; optional?: boolean; style?: StyleProp<TextStyle>;
  save: (cents: number | null) => Promise<boolean>;
}) {
  const { value, optional, save } = props;
  return (
    <EditText
      {...props}
      numeric
      value={value === null ? '' : plain(value)}
      save={(text) => {
        if (text.trim() === '') return save(optional ? null : 0);
        const cents = parseMoney(text);
        return cents !== null && save(cents);
      }}
    />
  );
}

/** Asks for a second tap before deleting. */
export function DeleteButton({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={armed ? `Confirm delete ${name}` : `Delete ${name}`}
      style={ui.iconButton}
      onPress={() => (armed ? onDelete() : setArmed(true))}
    >
      <Text style={armed ? ui.danger : { color: colors.muted, fontSize: 20 }}>{armed ? 'Delete?' : '×'}</Text>
    </Pressable>
  );
}

/** Name and amount boxes with an Add button. Keeps what was typed when saving fails. */
export function AddRow({ namePlaceholder, button, add }: {
  namePlaceholder: string; button: string; add: (name: string, cents: number) => Promise<boolean>;
}) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const cents = parseMoney(amount);
  const ready = !busy && name.trim() !== '' && cents !== null && cents > 0;

  async function submit() {
    if (!ready) return;
    setBusy(true);
    if (await add(name.trim(), cents)) {
      setName('');
      setAmount('');
    }
    setBusy(false);
  }

  const input = { placeholderTextColor: colors.muted, onSubmitEditing: submit };
  return (
    <>
      <TextInput {...input} accessibilityLabel={namePlaceholder} placeholder={namePlaceholder} value={name} onChangeText={setName} maxLength={100} style={[ui.input, { flex: 1 }]} />
      <TextInput {...input} accessibilityLabel={`${button} amount`} placeholder="Amount" value={amount} onChangeText={setAmount} inputMode="decimal" maxLength={20} style={[ui.input, { width: 96, textAlign: 'right' }]} />
      <Pressable accessibilityRole="button" accessibilityLabel={button} disabled={!ready} onPress={submit} style={[ui.button, !ready && { backgroundColor: colors.surface2 }]}>
        <Text style={[ui.buttonText, !ready && { color: colors.muted }]}>Add</Text>
      </Pressable>
    </>
  );
}
