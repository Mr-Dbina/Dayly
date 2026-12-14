import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, useWindowDimensions, type StyleProp, type TextInputProps, type TextStyle } from 'react-native';
import { caretBefore, groupDigits, parseMoney, plain } from './format';
import { colors, ui } from './theme';

/** Runs a change on the server, then reloads. Resolves to false when it failed. */
export type Run = (change: () => Promise<unknown>) => Promise<boolean>;

/** A money box that adds thousands separators while typing and ignores anything that is not an amount. */
function AmountInput({ onChangeText, ...props }: Omit<TextInputProps, 'onChangeText'> & { onChangeText: (text: string) => void }) {
  return (
    <TextInput
      {...props}
      inputMode="decimal"
      maxLength={20}
      onChange={(e) => {
        const typed = e.nativeEvent.text;
        const box = e.target as unknown as HTMLInputElement;
        if (typeof box.setSelectionRange === 'function') { // web: React moves the caret to the end when the text is rewritten
          const after = typed.slice(box.selectionStart ?? typed.length).replace(/[\s,₱]/g, '').length;
          queueMicrotask(() => {
            const at = caretBefore(box.value, after);
            box.setSelectionRange(at, at);
          });
        }
        const next = groupDigits(typed);
        if (next !== null) onChangeText(next);
      }}
    />
  );
}

type EditProps = {
  label: string; value: string; placeholder?: string; numeric?: boolean; style?: StyleProp<TextStyle>;
  /** The text to save, or null to ignore what was typed and keep the old value. */
  clean: (text: string) => string | null;
  save: (text: string) => Promise<boolean>;
};

/** A text box that saves when you leave it. A value the server refuses stays, with a red border. */
function EditText({ label, value, placeholder, numeric, style, clean, save }: EditProps) {
  const [text, setText] = useState(value);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    setText(value);
    setBad(false);
  }, [value]);

  async function commit() {
    const next = clean(text) ?? value;
    setText(next);
    if (next === value) return setBad(false);
    setBad(!(await save(next)));
  }

  const Box = numeric ? AmountInput : TextInput;
  return (
    <Box
      accessibilityLabel={bad ? `${label}, not saved, check the value` : label}
      style={[ui.input, numeric && { textAlign: 'right' }, style, bad && { borderColor: colors.danger }]}
      value={text}
      onChangeText={setText}
      onBlur={commit}
      onSubmitEditing={commit}
      placeholder={placeholder}
      placeholderTextColor={colors.muted}
      maxLength={100}
    />
  );
}

export function NameInput(props: { label: string; value: string; style?: StyleProp<TextStyle>; save: (name: string) => Promise<boolean> }) {
  return <EditText {...props} clean={(text) => text.trim() || null} />;
}

/** `value` null shows the placeholder. Emptying the box saves null when `optional`, else the old value stays. */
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
      clean={(text) => {
        if (text === '') return optional ? '' : null;
        const cents = parseMoney(text);
        return cents === null ? null : plain(cents);
      }}
      save={(text) => save(parseMoney(text))}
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
  const phone = useWindowDimensions().width < 640; // the name gets its own line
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
      <TextInput {...input} accessibilityLabel={namePlaceholder} placeholder={namePlaceholder} value={name} onChangeText={setName} maxLength={100} style={[ui.input, phone ? { width: '100%' } : { flex: 1 }]} />
      <AmountInput {...input} accessibilityLabel={`${button} amount`} placeholder="Amount" value={amount} onChangeText={setAmount} style={[ui.input, phone ? { flex: 1 } : { width: 112 }, { textAlign: 'right' }]} />
      <Pressable accessibilityRole="button" accessibilityLabel={button} disabled={!ready} onPress={submit} style={[ui.button, !ready && { backgroundColor: colors.surface2 }]}>
        <Text style={[ui.buttonText, !ready && { color: colors.muted }]}>Add</Text>
      </Pressable>
    </>
  );
}
