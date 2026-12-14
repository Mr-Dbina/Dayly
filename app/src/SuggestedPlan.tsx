import { useState } from 'react';
import { Text, View } from 'react-native';
import { api, type Category, type Month } from './api';
import { AmountField, Button, Heading, Problem, type Run } from './controls';
import { formatPeso, parseMoney, plain } from './format';
import { total } from './ItemList';
import type { Page } from './Nav';
import { suggestSavings } from './plan';
import { ui } from './theme';

/** Suggests how to split the month's money. Saving it adds one savings item. */
export function SuggestedPlan({ data, month, run, open }: { data: Month; month: string; run: Run; open: (page: Page) => void }) {
  const { income_cents, cushion_cents } = data;
  const { remaining, days_left } = data.summary;
  const of = (...categories: Category[]) => data.items.filter((i) => categories.includes(i.category));
  const needs = total(of('bill', 'debt', 'expense'));
  const savings = of('savings');
  const suggested = suggestSavings(income_cents, cushion_cents, remaining);
  const canSave = savings.length === 0 && suggested > 0;

  const [typed, setTyped] = useState<string | null>(null); // null until the suggestion is changed
  const [problem, setProblem] = useState('');
  const amount = typed ?? plain(suggested);
  const cents = parseMoney(amount);
  const daily = Math.max(0, remaining - (canSave ? cents ?? 0 : 0));
  const half = income_cents / 2;

  async function save() {
    if (!cents) return setProblem('Please type how much you want to save.');
    if (cents > remaining) return setProblem(`You have only ${formatPeso(remaining)} left this month. Please type a smaller amount.`);
    await run(() => api.addItem(month, { category: 'savings', name: 'Savings', budget_cents: cents, due_day: null }), 'Your plan is saved.');
  }

  let note = '';
  if (savings.length > 0) note = 'You can change your savings in the Savings box on this page.';
  else if (remaining <= 0) note = 'There is no money left to save this month.';
  else if (suggested === 0) note = cushion_cents >= income_cents * 0.2 ? `You already keep ${formatPeso(cushion_cents)} aside. That is enough for this plan.` : 'There is too little money left to save this month.';

  return (
    <View style={[ui.card, { gap: 16 }]}>
      <Heading>Your suggested plan</Heading>
      <Text style={ui.small}>A simple rule: up to half for bills and needs, about 20% for savings, the rest for every day.</Text>
      <Row text="Bills and needs" cents={needs}>
        {needs === 0 ? 'Add your bills first, so the plan is right.'
          : needs > half ? `This is more than half of your money (${formatPeso(half)}). See if you can lower something.`
          : `Good: this is not more than half of your money (${formatPeso(half)}).`}
      </Row>
      {needs === 0 && <Button kind="plain" text="Add my bills" onPress={() => open('bills')} />}
      {canSave
        ? <AmountField label="Savings each month" hint="You can change this." value={amount} onChangeText={(text) => { setTyped(text); setProblem(''); }} />
        : <Row text="Savings each month" cents={total(savings)}>{note}</Row>}
      <Row text="Every day spending" cents={daily}>
        {days_left > 0 && daily > 0 ? `About ${formatPeso(Math.floor(daily / days_left / 100) * 100)} a day for the ${days_left === 1 ? 'last day' : `${days_left} days left`}.` : ''}
      </Row>
      <Problem text={problem} />
      {canSave && <Button text="Save this plan" onPress={save} />}
    </View>
  );
}

function Row({ text, cents, children }: { text: string; cents: number; children: string }) {
  return (
    <View style={{ gap: 4 }}>
      <View style={ui.between}>
        <Text style={[ui.strong, { flex: 1 }]}>{text}</Text>
        <Text style={ui.strong}>{formatPeso(cents)}</Text>
      </View>
      {children !== '' && <Text style={ui.small}>{children}</Text>}
    </View>
  );
}
