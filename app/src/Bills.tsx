import { Text, View } from 'react-native';
import type { Item, Month } from './api';
import { Heading, type Run } from './controls';
import { formatPeso } from './format';
import { AddItem, ItemRow, total } from './ItemList';
import { ui } from './theme';

const bills = (data: Month) => data.items.filter((i) => i.category === 'bill' || i.category === 'debt');

/** Bills and debts still to pay, the soonest due first. Without a due day they come last. */
export function unpaidBills(data: Month): Item[] {
  return bills(data).filter((i) => i.actual_cents === null).sort((a, b) => (a.due_day ?? 99) - (b.due_day ?? 99));
}

export function Bills({ data, month, today, run }: { data: Month; month: string; today: string; run: Run }) {
  const unpaid = unpaidBills(data);
  const paid = bills(data).filter((i) => i.actual_cents !== null);
  return (
    <View style={{ gap: 16 }}>
      <View style={[ui.card, { gap: 16 }]}>
        <View style={ui.between}>
          <Heading>Still to pay</Heading>
          <Text style={ui.heading}>{formatPeso(total(unpaid))}</Text>
        </View>
        {unpaid.length === 0 && <Text style={ui.text}>{paid.length > 0 ? 'All your bills are paid.' : 'No bills yet. Add your rent, electricity or water.'}</Text>}
        {unpaid.map((i) => <ItemRow key={i.id} item={i} month={month} today={today} run={run} />)}
        <AddItem text="Add a bill" categories={['bill', 'debt']} month={month} run={run} />
      </View>
      {paid.length > 0 && (
        <View style={[ui.card, { gap: 16 }]}>
          <View style={ui.between}>
            <Heading>Paid</Heading>
            <Text style={ui.heading}>{formatPeso(total(paid))}</Text>
          </View>
          {paid.map((i) => <ItemRow key={i.id} item={i} month={month} today={today} run={run} />)}
        </View>
      )}
    </View>
  );
}
