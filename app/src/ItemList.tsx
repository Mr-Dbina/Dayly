import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api, type Category, type Item } from './api';
import { AmountField, Button, Choices, DeleteButton, Field, Problem, useWide, type Run } from './controls';
import { dueIn, dueText, formatPeso, parseMoney, plain } from './format';
import { colors, ui } from './theme';

const DONE: Record<Category, string> = { bill: 'paid', debt: 'paid', expense: 'spent', savings: 'saved' };
const hasDueDay = (category: Category) => category === 'bill' || category === 'debt';

/** The real amount counts once it is known; until then the plan does. Same rule as the API. */
const cost = (item: Item) => item.actual_cents ?? item.budget_cents;
export const total = (items: Item[]) => items.reduce((sum, i) => sum + cost(i), 0);

/** One bill, expense or saving: name, amount and one main button. */
export function ItemRow({ item, month, today, run, canChange = true }: {
  item: Item; month: string; today: string; run: Run; canChange?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wide = useWide();
  const word = DONE[item.category];
  const done = item.actual_cents !== null;
  const days = done || item.due_day === null ? null : dueIn(item.due_day, month, today);
  const mark = () => run(
    () => api.saveItem({ ...item, actual_cents: done ? null : item.budget_cents, done_on: done ? null : today }),
    done ? `${item.name} is not ${word} yet.` : `${item.name} is marked as ${word}.`,
  );

  if (open) return <View style={ui.divider}><ItemForm categories={[item.category]} item={item} month={month} run={run} close={() => setOpen(false)} /></View>;
  return (
    <View style={[ui.divider, { gap: 12 }, wide && { flexDirection: 'row', alignItems: 'center', gap: 20 }]}>
      <View style={[ui.between, wide && { flex: 1 }]}>
        <View style={{ flex: 1, gap: 4, alignItems: 'flex-start' }}>
          <Text style={ui.strong}>{item.name}</Text>
          {done && <Text style={[ui.small, { color: colors.accent, fontWeight: '700' }]}>✓ {word[0].toUpperCase() + word.slice(1)}</Text>}
          {days !== null && (
            <Text style={[ui.small, days <= 3 && { color: colors.text, fontWeight: '700', backgroundColor: colors.amber, paddingHorizontal: 10, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' }]}>
              {dueText(days, item.due_day!, month)}
            </Text>
          )}
        </View>
        <Text style={[ui.strong, { fontSize: 20 }]}>{formatPeso(cost(item))}</Text>
      </View>
      <View style={ui.wrap}>
        <Button kind={done ? 'plain' : 'main'} text={done ? 'Undo' : `Mark as ${word}`} label={done ? `Undo, ${item.name} is not ${word}` : `Mark ${item.name} as ${word}`} onPress={mark} />
        {canChange && <Button kind="plain" text="Change" label={`Change ${item.name}`} onPress={() => setOpen(true)} />}
      </View>
    </View>
  );
}

/** Adds an item, or changes `item`. */
function ItemForm({ categories, item, month, run, close }: {
  categories: Category[]; item?: Item; month: string; run: Run; close: () => void;
}) {
  const [category, setCategory] = useState(categories[0]);
  const [name, setName] = useState(item?.name ?? '');
  const [amount, setAmount] = useState(item ? plain(item.budget_cents) : '');
  const [real, setReal] = useState(item?.actual_cents == null ? '' : plain(item.actual_cents));
  const [dueDay, setDueDay] = useState(item?.due_day?.toString() ?? '');
  const [problem, setProblem] = useState('');
  const done = item !== undefined && item.actual_cents !== null;
  useEffect(() => setProblem(''), [name, amount, real, dueDay]);

  async function save() {
    const budget_cents = parseMoney(amount);
    const actual_cents = done ? parseMoney(real) : null;
    const due_day = dueDay.trim() === '' ? null : Number(dueDay);
    if (name.trim() === '') return setProblem('Please type a name.');
    if (budget_cents === null) return setProblem('Please type the amount.');
    if (done && actual_cents === null) return setProblem(`Please type how much you really ${DONE[category]}.`);
    if (due_day !== null && !(Number.isInteger(due_day) && due_day >= 1 && due_day <= 31)) return setProblem('The due day must be a number from 1 to 31.');
    setProblem('');
    const body = { name: name.trim(), budget_cents, due_day };
    const saved = await run(
      () => (item ? api.saveItem({ ...item, ...body, actual_cents }) : api.addItem(month, { ...body, category })),
      `${body.name} is saved.`,
    );
    if (saved) close();
  }

  return (
    <View style={{ gap: 16 }}>
      {categories.length > 1 && <Choices options={categories.map((c) => ({ value: c, text: c === 'debt' ? 'Loan or debt' : 'Bill' }))} value={category} onPick={setCategory} />}
      <Field label="Name" value={name} onChangeText={setName} />
      <AmountField label="How much each month?" value={amount} onChangeText={setAmount} />
      {done && <AmountField label={`How much you really ${DONE[category]}`} value={real} onChangeText={setReal} />}
      {hasDueDay(category) && <Field label="Which day of the month is it due?" hint="A number from 1 to 31. You can leave this empty." inputMode="numeric" maxLength={2} value={dueDay} onChangeText={setDueDay} />}
      <Problem text={problem} />
      <View style={ui.wrap}>
        <Button text="Save" onPress={save} />
        <Button kind="plain" text="Cancel" onPress={close} />
        {item && <DeleteButton name={item.name} onDelete={() => run(() => api.deleteItem(item.id), `${item.name} is deleted.`)} />}
      </View>
    </View>
  );
}

/** A button that opens the form for a new item. */
export function AddItem({ text, categories, month, run }: { text: string; categories: Category[]; month: string; run: Run }) {
  const [open, setOpen] = useState(false);
  return open
    ? <View style={ui.divider}><ItemForm categories={categories} month={month} run={run} close={() => setOpen(false)} /></View>
    : <Button kind="plain" text={text} onPress={() => setOpen(true)} />;
}
