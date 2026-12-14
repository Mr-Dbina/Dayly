import { Text, View } from 'react-native';
import { api, type DayTotal, type Month } from './api';
import { unpaidBills } from './Bills';
import { Button, Columns, Heading, type Run } from './controls';
import { addDays, dayName, formatPeso } from './format';
import { ItemRow } from './ItemList';
import type { Page } from './Nav';
import { colors, ui } from './theme';
import { Totals } from './Totals';

/** The dashboard. Always shows the current month. */
export function Home({ data, totals, month, today, run, open }: {
  data: Month; totals: DayTotal[]; month: string; today: string; run: Run; open: (page: Page) => void;
}) {
  const bills = unpaidBills(data);
  const latest = data.spending.slice(-3).reverse();
  const when = (date: string) => (date === today ? 'Today' : date === addDays(today, -1) ? 'Yesterday' : dayName(date));
  const bought = (
    <View style={ui.card}>
      <Heading>Last things you bought</Heading>
      {latest.length === 0 && <Text style={ui.text}>Nothing bought yet this month.</Text>}
      {latest.map((s) => (
        <View key={s.id} style={[ui.between, ui.divider]}>
          <View style={{ flex: 1 }}>
            <Text style={ui.strong}>{s.name}</Text>
            <Text style={ui.small}>{when(s.spent_on)}</Text>
          </View>
          <Text style={ui.strong}>{formatPeso(s.amount_cents)}</Text>
        </View>
      ))}
    </View>
  );

  const start = data.income_cents === 0;
  const guide = start || totals.some((t) => t.bought > 0) ? null : <NextStep hasBills={data.items.some((i) => i.category === 'bill' || i.category === 'debt')} open={open} />;
  const first = start ? <Start data={data} month={month} run={run} open={open} /> : <TodayCard data={data} open={open} />;
  const left = start ? null : <MonthLeft data={data} />;
  const sums = <Totals rows={totals} today={today} />;
  const toPay = (
    <View style={[ui.card, { gap: 16 }]}>
      <Heading>Bills to pay</Heading>
      {bills.length === 0 && <Text style={ui.text}>No bills to pay right now.</Text>}
      {bills.slice(0, 3).map((i) => <ItemRow key={i.id} item={i} month={month} today={today} run={run} canChange={false} />)}
      <Button kind="plain" text={bills.length > 3 ? `See all ${bills.length} bills to pay` : 'See all bills'} onPress={() => open('bills')} />
    </View>
  );
  return <Columns left={[first, guide, left, toPay]} right={[sums, bought]} phone={[first, guide, sums, left, toPay, bought]} />;
}

/** The big number. Never below zero; the sentence says by how much it is over. */
function TodayCard({ data, open }: { data: Month; open: (page: Page) => void }) {
  const { remaining, left_today } = data.summary;
  const over = remaining < 0 || left_today < 0;
  let message = 'You are doing well.';
  if (remaining < 0) message = `You are over this month's budget by ${formatPeso(-remaining)}.`;
  else if (left_today < 0) message = `You are over today's amount by ${formatPeso(-left_today)}.`;
  else if (left_today < 100) message = 'You have no more money to spend today.';

  const text = formatPeso(Math.max(0, Math.floor(left_today / 100) * 100)); // whole pesos are easier to read
  // Longer amounts get smaller type, so billions still fit a 360px phone.
  const fontSize = text.length <= 7 ? 48 : text.length <= 11 ? 36 : 24;
  const white = { color: colors.onAccent };
  return (
    <View style={[ui.card, { borderWidth: 0, padding: 24, backgroundColor: over ? colors.danger : colors.accent }]}>
      <Text accessibilityRole="header" aria-level={2} style={[ui.heading, white]}>You can spend today</Text>
      <Text numberOfLines={1} style={[white, { fontSize, lineHeight: 58, fontWeight: '800', fontVariant: ['tabular-nums'] }]}>{text}</Text>
      <Text style={[ui.text, white, { marginBottom: 8 }]}>{message}</Text>
      <Button kind="add" text="Add spending" onPress={() => open('add')} />
    </View>
  );
}

function MonthLeft({ data }: { data: Month }) {
  const { remaining, amount_left, days_left } = data.summary;
  const share = amount_left > 0 ? Math.max(0, Math.min(1, remaining / amount_left)) : 0;
  return (
    <View style={ui.card}>
      <Heading>Money left this month</Heading>
      <Text style={{ color: remaining < 0 ? colors.danger : colors.text, fontSize: 24, fontWeight: '700' }}>{formatPeso(Math.max(0, remaining))}</Text>
      <View aria-hidden style={{ height: 18, borderRadius: 9, backgroundColor: colors.tint, overflow: 'hidden' }}>
        <View style={{ width: `${share * 100}%`, height: 18, borderRadius: 9, backgroundColor: colors.mint }} />
      </View>
      {amount_left < 0
        ? <Text style={ui.danger}>Your plan is {formatPeso(-amount_left)} more than your money in.</Text>
        : <Text style={ui.text}>You started with {formatPeso(amount_left)}. {days_left === 1 ? 'Today is the last day of the month.' : `This must last ${days_left} days, counting today.`}</Text>}
    </View>
  );
}

/** Leads a new user from the budget to the first thing bought. */
function NextStep({ hasBills, open }: { hasBills: boolean; open: (page: Page) => void }) {
  return (
    <View style={[ui.card, { gap: 16 }]}>
      <Heading>{hasBills ? 'Step 3 of 3: Add what you buy' : 'Step 2 of 3: Add your bills'}</Heading>
      <Text style={ui.text}>
        {hasBills
          ? 'Each time you buy something, tap the yellow "Add spending" button. The app then tells you how much you can still spend.'
          : 'Add what you pay every month, like electricity, water or rent. No bills? Tap "Add spending" when you buy something.'}
      </Text>
      {!hasBills && <Button text="Add my bills" onPress={() => open('bills')} />}
    </View>
  );
}

function Start({ data, month, run, open }: { data: Month; month: string; run: Run; open: (page: Page) => void }) {
  return (
    <View style={[ui.card, { gap: 16 }]}>
      <Heading>Start here</Heading>
      <Text style={ui.text}>
        {data.can_copy
          ? 'A new month has started. Use the same budget as last month, or make a new one.'
          : 'Step 1 of 3: Tell us how much money you get this month. Then you will see how much you can spend each day.'}
      </Text>
      {data.can_copy && <Button text="Copy last month" onPress={() => run(() => api.copyLastMonth(month), 'Your budget is copied from last month.')} />}
      <Button kind={data.can_copy ? 'plain' : 'main'} text="Set up my budget" onPress={() => open('budget')} />
    </View>
  );
}
