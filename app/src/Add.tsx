import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { api } from './api';
import { AmountField, Button, Choices, Field, Heading, Problem, type Run } from './controls';
import { addDays, dayName, formatPeso, parseMoney } from './format';
import { colors, ui } from './theme';

const OTHER = 'Other';
const NAMES = ['Food', 'Groceries', 'Transport', 'Medicine', 'Load', OTHER].map((n) => ({ value: n, text: n }));

/** Adds one thing that was bought. `date` is the day picked in History, or '' for today. */
export function Add({ date, today, run, saved }: { date: string; today: string; run: Run; saved: (message: string) => void }) {
  const [amount, setAmount] = useState('');
  const [pick, setPick] = useState<string | null>(null);
  const [other, setOther] = useState('');
  const [day, setDay] = useState(date || today);
  const [problem, setProblem] = useState('');
  useEffect(() => setProblem(''), [amount, pick, other]);

  const yesterday = addDays(today, -1);
  const days = [{ value: today, text: 'Today' }, { value: yesterday, text: 'Yesterday' }];
  if (date && date !== today && date !== yesterday) days.push({ value: date, text: dayName(date) });

  async function save() {
    const amount_cents = parseMoney(amount);
    const name = pick === OTHER ? other.trim() : pick;
    if (!amount_cents) return setProblem('Please type how much you spent.');
    if (name === null) return setProblem('Please choose what it was for.');
    if (name === '') return setProblem('Please type what it was for.');
    setProblem('');
    if (await run(() => api.addSpending({ spent_on: day, name, amount_cents }))) saved(`Saved: ${name}, ${formatPeso(amount_cents)}.`);
  }

  return (
    <View style={[ui.card, { gap: 28, maxWidth: 640 }]}>
      <AmountField label="1. How much did you spend?" placeholder="₱0" placeholderTextColor={colors.text2} value={amount} onChangeText={setAmount} style={{ fontSize: 32, minHeight: 72, fontWeight: '700' }} />
      <View style={{ gap: 12 }}>
        <Heading>2. What was it for?</Heading>
        <Choices options={NAMES} value={pick} onPick={setPick} />
        {pick === OTHER && <Field label="Type what it was" autoFocus value={other} onChangeText={setOther} />}
      </View>
      <View style={{ gap: 12 }}>
        <Heading>3. When?</Heading>
        <Choices options={days} value={day} onPick={setDay} />
      </View>
      <View style={{ gap: 12 }}>
        <Problem text={problem} />
        <Button text="Save" onPress={save} />
      </View>
    </View>
  );
}
