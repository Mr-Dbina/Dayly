import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api, type Category, type Month } from './api';
import { AmountField, Button, Columns, Heading, Problem, type Run } from './controls';
import { formatPeso, parseMoney, plain } from './format';
import { AddItem, ItemRow, total } from './ItemList';
import type { Page } from './Nav';
import { SuggestedPlan } from './SuggestedPlan';
import { colors, ui } from './theme';

const SECTIONS: { category: Category; title: string; about: string; add: string }[] = [
  { category: 'expense', title: 'Regular expenses', about: 'Money you set aside every month, like groceries or medicine. It is already taken out of your daily amount, so do not add it again as spending.', add: 'Add a regular expense' },
  { category: 'savings', title: 'Savings', about: 'Money you want to save every month.', add: 'Add savings' },
];

export function Budget({ data, month, today, run, open }: { data: Month; month: string; today: string; run: Run; open: (page: Page) => void }) {
  const of = (...categories: Category[]) => data.items.filter((i) => categories.includes(i.category));
  const { summary } = data;
  const income = <Income data={data} month={month} run={run} />;
  const plan = data.income_cents > 0 && month >= today.slice(0, 7) ? <SuggestedPlan data={data} month={month} run={run} open={open} /> : null;
  const sections = SECTIONS.map(({ category, title, about, add }) => (
    <View style={[ui.card, { gap: 16 }]}>
      <View style={ui.between}>
        <Heading>{title}</Heading>
        <Text style={ui.heading}>{formatPeso(total(of(category)))}</Text>
      </View>
      <Text style={ui.small}>{about}</Text>
      {of(category).map((i) => <ItemRow key={i.id} item={i} month={month} today={today} run={run} />)}
      <AddItem text={add} categories={[category]} month={month} run={run} />
    </View>
  ));
  const sum = (
    <View style={ui.card}>
      <Heading>How your daily money is worked out</Heading>
      <Line text="Money in" cents={data.income_cents} />
      <Line text="Bills and debts" cents={-total(of('bill', 'debt'))} />
      <Line text="Regular expenses" cents={-total(of('expense'))} />
      <Line text="Savings" cents={-total(of('savings'))} />
      <Line text="Kept aside" cents={-data.cushion_cents} />
      <View style={[ui.between, ui.divider]}>
        <Text style={ui.strong}>Left to spend</Text>
        <Text style={[ui.heading, { color: summary.amount_left < 0 ? colors.danger : colors.accent }]}>{formatPeso(Math.max(0, summary.amount_left))}</Text>
      </View>
      {summary.amount_left < 0
        ? <Text style={ui.danger}>Your plan is {formatPeso(-summary.amount_left)} more than your money in.</Text>
        : <Text style={ui.text}>Shared over {summary.days_in_month} days, that is about {formatPeso(summary.plan_per_day)} a day.</Text>}
    </View>
  );
  return <Columns left={[income, plan, sum]} right={sections} phone={[income, plan, ...sections, sum]} />;
}

function Income({ data, month, run }: { data: Month; month: string; run: Run }) {
  const { income_cents, cushion_cents } = data;
  const [open, setOpen] = useState(income_cents === 0);
  const [income, setIncome] = useState(income_cents ? plain(income_cents) : '');
  const [cushion, setCushion] = useState(cushion_cents ? plain(cushion_cents) : '');
  const [problem, setProblem] = useState('');
  useEffect(() => setProblem(''), [income, cushion]);

  async function save() {
    const cents = parseMoney(income);
    const aside = cushion === '' ? 0 : parseMoney(cushion);
    if (cents === null) return setProblem('Please type how much money you get.');
    if (aside === null) return setProblem('Please check the money to keep aside.');
    setProblem('');
    if (await run(() => api.saveMonth(month, { income_cents: cents, cushion_cents: aside }), 'Your money in is saved. Open Home to see how much you can spend.')) setOpen(false);
  }

  return (
    <View style={[ui.card, { gap: 16 }]}>
      <Heading>Money in</Heading>
      {open ? (
        <>
          <AmountField label="How much money do you get this month?" hint="Your salary, pension or allowance, all together." placeholder="Example: 15,000" value={income} onChangeText={setIncome} />
          <AmountField label="Money to keep aside" hint="For emergencies. You can leave this empty." placeholder="Example: 500" value={cushion} onChangeText={setCushion} />
          <Problem text={problem} />
          <View style={ui.wrap}>
            <Button text="Save" onPress={save} />
            {income_cents > 0 && <Button kind="plain" text="Cancel" onPress={() => setOpen(false)} />}
          </View>
        </>
      ) : (
        <>
          <Line text="You get this month" cents={income_cents} />
          <Line text="Kept aside for emergencies" cents={cushion_cents} />
          <View style={ui.wrap}><Button kind="plain" text="Change" label="Change money in" onPress={() => setOpen(true)} /></View>
        </>
      )}
    </View>
  );
}

function Line({ text, cents }: { text: string; cents: number }) {
  return (
    <View style={ui.between}>
      <Text style={[ui.text, { flex: 1 }]}>{text}</Text>
      <Text style={ui.strong}>{formatPeso(cents)}</Text>
    </View>
  );
}
