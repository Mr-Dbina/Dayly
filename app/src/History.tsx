import { Text, View } from 'react-native';
import { api, type Month } from './api';
import { Calendar } from './Calendar';
import { Button, DeleteButton, Heading, type Run } from './controls';
import { dayName, formatPeso } from './format';
import { ui } from './theme';

/** The month in a calendar, and what was bought on the picked day. */
export function History({ data, month, today, selected, onSelect, wide, run, addFor }: {
  data: Month; month: string; today: string; selected: string; onSelect: (date: string) => void;
  wide: boolean; run: Run; addFor: (date: string) => void;
}) {
  const entries = data.spending.filter((s) => s.spent_on === selected);
  return (
    <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'flex-start' : 'stretch', gap: 16 }}>
      <View style={[{ gap: 16 }, wide && { flex: 3 }]}>
        <Calendar data={data} month={month} today={today} selected={selected} onSelect={onSelect} />
        <View style={[ui.card, ui.between]}>
          <Text style={[ui.text, { flex: 1 }]}>Spent this month</Text>
          <Text style={ui.heading}>{formatPeso(data.summary.spent)}</Text>
        </View>
      </View>
      <View style={[ui.card, { gap: 16 }, wide && { flex: 2 }]}>
        <Heading>{selected === today ? 'Today' : dayName(selected)}</Heading>
        <Text style={ui.text}>
          {entries.length === 0 ? 'Nothing bought on this day.' : `You spent ${formatPeso(entries.reduce((sum, e) => sum + e.amount_cents, 0))}.`}
        </Text>
        {entries.map((e) => (
          <View key={e.id} style={[ui.divider, { gap: 12 }]}>
            <View style={ui.between}>
              <Text style={[ui.strong, { flex: 1 }]}>{e.name}</Text>
              <Text style={ui.strong}>{formatPeso(e.amount_cents)}</Text>
            </View>
            <View style={ui.wrap}><DeleteButton name={e.name} onDelete={() => run(() => api.deleteSpending(e.id), `${e.name} is deleted.`)} /></View>
          </View>
        ))}
        <Button kind="add" text="Add spending for this day" onPress={() => addFor(selected)} />
      </View>
    </View>
  );
}
