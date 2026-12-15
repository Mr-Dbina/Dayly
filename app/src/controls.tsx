import { Fragment, useState, type ReactNode } from 'react';
import { Pressable, Text, TextInput, useWindowDimensions, View, type TextInputProps } from 'react-native';
import { caretBefore, dayText, groupDigits, ordinal } from './format';
import { colors, ui } from './theme';

/** Runs a change on the server, then reloads and shows `done`. Resolves to false when it failed. */
export type Run = (change: () => Promise<unknown>, done?: string) => Promise<boolean>;

/** Computers: room for the sidebar, two columns and one-line rows. */
export const useWide = () => useWindowDimensions().width >= 1024;

/** Cards in two columns on computers, and in the order of `phone` below each other elsewhere. */
export function Columns({ left, right, phone }: { left: ReactNode[]; right: ReactNode[]; phone: ReactNode[] }) {
  const wide = useWide();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16 }}>
      {(wide ? [left, right] : [phone]).map((cards, i) => (
        <View key={i} style={{ flex: 1, minWidth: 0, gap: 16 }}>{cards.map((card, j) => <Fragment key={j}>{card}</Fragment>)}</View>
      ))}
    </View>
  );
}

const KINDS = {
  main: { backgroundColor: colors.accent, borderColor: colors.accent, color: colors.onAccent },
  add: { backgroundColor: colors.amber, borderColor: colors.amber, color: colors.text },
  plain: { backgroundColor: colors.surface, borderColor: colors.accent, color: colors.accent },
  danger: { backgroundColor: colors.surface, borderColor: colors.danger, color: colors.danger },
};

/** As wide as its text on computers, full width on phones. Ignores more taps until `onPress` is done, so a double tap does not save twice. */
export function Button({ text, label, kind = 'main', onPress }: {
  text: string; label?: string; kind?: keyof typeof KINDS; onPress: () => unknown;
}) {
  const [busy, setBusy] = useState(false);
  const wide = useWide();
  const { color, ...box } = KINDS[kind];
  async function press() {
    setBusy(true);
    try {
      await onPress();
    } finally {
      setBusy(false);
    }
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={busy}
      onPress={press}
      style={({ pressed }) => [
        { minHeight: 44, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
        box, wide && { alignSelf: 'flex-start' }, (pressed || busy) && { opacity: 0.7 },
      ]}
    >
      <Text style={{ color, fontSize: 16, fontWeight: '700', textAlign: 'center' }}>{text}</Text>
    </Pressable>
  );
}

/** Asks before deleting, and waits for the answer as long as it takes. */
export function DeleteButton({ name, onDelete }: { name: string; onDelete: () => unknown }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button kind="danger" text="Delete" label={`Delete ${name}`} onPress={() => setAsking(true)} />;
  return (
    <View style={{ width: '100%', gap: 12 }}>
      <Text role="alert" style={ui.strong}>Do you want to delete {name}? You cannot get it back.</Text>
      <View style={ui.wrap}>
        <Button kind="plain" text="No, keep it" onPress={() => setAsking(false)} />
        <Button kind="danger" text="Yes, delete" label={`Yes, delete ${name}`} onPress={onDelete} />
      </View>
    </View>
  );
}

/** Large buttons of which one is picked. */
export function Choices<T extends string>({ options, value, onPick }: {
  options: { value: T; text: string }[]; value: T | null; onPick: (value: T) => void;
}) {
  return (
    <View role="radiogroup" style={ui.wrap}>
      {options.map((o) => {
        const picked = o.value === value;
        return (
          <Pressable
            key={o.value}
            role="radio"
            aria-checked={picked}
            onPress={() => onPick(o.value)}
            style={{
              minHeight: 44, paddingHorizontal: 14, borderRadius: 14, borderWidth: 2, justifyContent: 'center',
              borderColor: picked ? colors.accent : colors.inputLine, backgroundColor: picked ? colors.accent : colors.surface,
            }}
          >
            <Text style={{ color: picked ? colors.onAccent : colors.text, fontSize: 16, fontWeight: '600' }}>{picked ? '✓ ' : ''}{o.text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type FieldProps = Omit<TextInputProps, 'onChangeText'> & { label: string; hint?: string; onChangeText: (text: string) => void };

/** A text box with its label always visible above it. */
export function Field({ label, hint, style, ...props }: FieldProps) {
  return (
    <View style={ui.field}>
      <Text style={ui.strong}>{label}</Text>
      {hint && <Text style={ui.small}>{hint}</Text>}
      <TextInput maxLength={100} placeholderTextColor={colors.text2} {...props} accessibilityLabel={hint ? `${label} ${hint}` : label} style={[ui.input, style]} />
    </View>
  );
}

/** A money box that adds thousands separators while typing and ignores anything that is not an amount. */
export function AmountField({ onChangeText, ...props }: FieldProps) {
  return (
    <Field
      {...props}
      inputMode="decimal"
      maxLength={20}
      onChangeText={() => {}} // onChange does the work: it also needs the caret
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

/** A box for a day of the month, 1 to 31. Empty means no day. Anything else is not let in. */
export function DayField({ label, hint, value, onPick }: {
  label: string; hint: string; value: number | null; onPick: (day: number | null) => void;
}) {
  const [text, setText] = useState(value === null ? '' : String(value));
  return (
    <View style={{ gap: 6 }}>
      <Field
        label={label}
        hint={hint}
        placeholder="Example: 15"
        inputMode="numeric"
        maxLength={2}
        style={{ maxWidth: 160 }} // two digits; a full-width box looks like it wants more
        value={text}
        onChangeText={(typed) => {
          const next = dayText(typed);
          if (next === null) return;
          setText(next);
          onPick(next === '' ? null : Number(next));
        }}
      />
      {value !== null && (
        <Text style={ui.small}>
          Due on the {ordinal(value)} of each month.{value > 28 && ' In shorter months, the last day.'}
        </Text>
      )}
    </View>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" aria-level={2} style={ui.heading}>{children}</Text>;
}

/** Says what is still missing in a form. */
export function Problem({ text }: { text: string }) {
  return text === '' ? null : <Text role="alert" style={ui.danger}>{text}</Text>;
}
