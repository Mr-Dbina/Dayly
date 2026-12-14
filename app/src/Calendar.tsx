import { Pressable, Text, View } from 'react-native';
import type { Month } from './api';
import { dayName, money, weekday } from './format';
import { colors, ui } from './theme';

/** Days with spending show it. Days still to come show their share of the amount left. */
export function Calendar({ data, month, today, selected, onSelect }: {
  data: Month; month: string; today: string; selected: string; onSelect: (date: string) => void;
}) {
  const spent = new Map<string, number>();
  for (const s of data.spending) spent.set(s.spent_on, (spent.get(s.spent_on) ?? 0) + s.amount_cents);

  const dates = Array.from({ length: data.summary.days_in_month }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  const cell = { width: `${100 / 7}%`, padding: 2 } as const;

  return (
    <View style={[ui.card, { padding: 12 }]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <View key={d} style={cell}><Text style={{ color: colors.muted, fontSize: 12, paddingLeft: 4 }}>{d}</Text></View>
        ))}
        {Array.from({ length: weekday(dates[0]) }, (_, i) => <View key={i} style={cell} />)}
        {dates.map((date, i) => {
          const isToday = date === today;
          const past = date < today;
          const used = spent.get(date);
          const amount = used ?? (past ? 0 : data.summary.per_day);
          const color = isToday ? colors.onAccent : past || used ? colors.text : colors.muted;
          return (
            <View key={date} style={cell}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: date === selected }}
                accessibilityLabel={`${dayName(date)}, ${money(amount)} ${past || used ? 'spent' : 'to spend'}`}
                onPress={() => onSelect(date)}
                style={{
                  height: 56, padding: 4, borderRadius: 8, borderWidth: 2, justifyContent: 'space-between',
                  backgroundColor: isToday ? colors.accent : past || used ? colors.surface2 : 'transparent',
                  borderColor: date === selected ? colors.text : isToday ? colors.accent : past || used ? colors.surface2 : colors.line,
                }}
              >
                <Text style={{ color: isToday ? colors.onAccent : colors.muted, fontSize: 12 }}>{i + 1}</Text>
                <Text numberOfLines={1} style={{ color, fontSize: 12, fontWeight: '500', fontVariant: ['tabular-nums'] }}>
                  {money(Math.round(amount / 100) * 100)}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}
