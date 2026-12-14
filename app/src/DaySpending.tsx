import { Text, View } from 'react-native';
import { api, type Month } from './api';
import { AddRow, DeleteButton, type Run } from './controls';
import { dayName, formatPeso } from './format';
import { ui } from './theme';

/** Spending on the day picked in the calendar. */
export function DaySpending({ data, date, run }: { data: Month; date: string; run: Run }) {
  const entries = data.spending.filter((s) => s.spent_on === date);
  return (
    <View style={[ui.card, { gap: 8 }]}>
      <View style={ui.between}>
        <Text accessibilityRole="header" style={ui.title}>{dayName(date)}</Text>
        <Text style={ui.small}>{formatPeso(entries.reduce((sum, e) => sum + e.amount_cents, 0))} spent</Text>
      </View>
      {entries.length === 0 && <Text style={ui.small}>Nothing spent on this day yet. Add lunch or a taxi.</Text>}
      {entries.map((e) => (
        <View key={e.id} style={ui.row}>
          <Text style={[ui.text, { flex: 1 }]}>{e.name}</Text>
          <Text style={ui.text}>{formatPeso(e.amount_cents)}</Text>
          <DeleteButton name={e.name} onDelete={() => run(() => api.deleteSpending(e.id))} />
        </View>
      ))}
      <View style={[ui.row, { flexWrap: 'wrap' }]}>
        <AddRow key={date} namePlaceholder="Lunch, taxi" button="Add spending" add={(name, amount_cents) => run(() => api.addSpending({ spent_on: date, name, amount_cents }))} />
      </View>
    </View>
  );
}
