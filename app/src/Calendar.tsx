import { Pressable, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import type { Month } from './api';
import { dayName, formatPeso, formatPesoCell, weekday } from './format';
import { colors, ui } from './theme';

/** Days with spending show it. Days still to come show their share of the amount left. */
export function Calendar({ data, month, today, selected, onSelect }: {
  data: Month; month: string; today: string; selected: string; onSelect: (date: string) => void;
}) {
  const spent = new Map<string, number>();
  for (const s of data.spending) spent.set(s.spent_on, (spent.get(s.spent_on) ?? 0) + s.amount_cents);

  const dates = Array.from({ length: data.summary.days_in_month }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  const small = useWindowDimensions().width < 520; // a cell is only about 40px wide there
  const cell = { width: `${100 / 7}%`, padding: small ? 1 : 2 } as const;
  const filled = { backgroundColor: colors.surface2, borderColor: colors.surface2 };
  const open = { backgroundColor: 'transparent', borderColor: colors.line };
  const amber = { backgroundColor: colors.accent, borderColor: colors.accent };

  return (
    <View style={[ui.card, { padding: small ? 6 : 12 }]}>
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
                accessibilityLabel={`${dayName(date)}, ${formatPeso(amount)} ${past || used ? 'spent' : 'to spend'}`}
                onPress={() => onSelect(date)}
                style={[
                  { height: 56, paddingVertical: 4, paddingHorizontal: small ? 1 : 4, borderRadius: 8, borderWidth: 2, justifyContent: 'space-between' },
                  isToday ? amber : past || used ? filled : open,
                  date === selected && { borderColor: colors.text },
                ]}
              >
                <Text style={{ color: isToday ? colors.onAccent : colors.muted, fontSize: 12 }}>{i + 1}</Text>
                <Text numberOfLines={1} style={{ color, fontSize: !small ? 12 : amount < 100_000_000 ? 11 : 10, fontWeight: '500', fontVariant: ['tabular-nums'] }}>
                  {formatPesoCell(amount, small ? 10_000 : 100_000)}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4, paddingTop: 12, paddingHorizontal: 4 }}>
        {(dates[0] < today || spent.size > 0) && <Legend swatch={filled} text="Spent that day" />}
        {dates.includes(today) && <Legend swatch={amber} text={spent.has(today) ? 'Today: spent so far' : 'Today: you can spend'} />}
        {dates[dates.length - 1] > today && <Legend swatch={open} text="You can spend per day" />}
      </View>
    </View>
  );
}

function Legend({ swatch, text }: { swatch: ViewStyle; text: string }) {
  return (
    <View style={ui.row}>
      <View style={[{ width: 14, height: 14, borderRadius: 4, borderWidth: 2 }, swatch, { borderColor: colors.inputLine }]} />
      <Text style={ui.small}>{text}</Text>
    </View>
  );
}
