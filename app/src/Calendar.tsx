import { Pressable, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import type { Month } from './api';
import { dayName, formatPeso, formatPesoCell, weekday } from './format';
import { colors, ui } from './theme';

/** Days with spending are filled, and show how much where there is room to read it. */
export function Calendar({ data, month, today, selected, onSelect }: {
  data: Month; month: string; today: string; selected: string; onSelect: (date: string) => void;
}) {
  const spent = new Map<string, number>();
  for (const s of data.spending) spent.set(s.spent_on, (spent.get(s.spent_on) ?? 0) + s.amount_cents);

  const dates = Array.from({ length: data.summary.days_in_month }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  const small = useWindowDimensions().width < 520; // a cell is only about 40px wide there
  const cell = { width: `${100 / 7}%`, padding: small ? 1 : 2 } as const;
  const filled = { backgroundColor: colors.tint, borderColor: colors.tint };
  const empty = { backgroundColor: 'transparent', borderColor: 'transparent' };
  const amber = { backgroundColor: colors.amber, borderColor: colors.amber };

  return (
    <View style={[ui.card, { padding: small ? 6 : 12 }]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <View key={d} style={cell}><Text style={{ color: colors.text2, fontSize: small ? 14 : 16, textAlign: 'center' }}>{d}</Text></View>
        ))}
        {Array.from({ length: weekday(dates[0]) }, (_, i) => <View key={i} style={cell} />)}
        {dates.map((date, i) => {
          const isToday = date === today;
          const used = spent.get(date);
          return (
            <View key={date} style={cell}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: date === selected }}
                accessibilityLabel={`${dayName(date)}, ${used ? `${formatPeso(used)} spent` : 'nothing spent'}`}
                onPress={() => onSelect(date)}
                style={[
                  { height: small ? 56 : 68, borderRadius: 10, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
                  isToday ? amber : used ? filled : empty,
                  date === selected && { borderColor: colors.text },
                ]}
              >
                <Text style={{ color: colors.text, fontSize: 18, fontWeight: isToday ? '800' : '500' }}>{i + 1}</Text>
                {used !== undefined && !small && (
                  <Text numberOfLines={1} style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
                    {formatPesoCell(used, 100_000)}
                  </Text>
                )}
              </Pressable>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4, paddingTop: 12, paddingHorizontal: 4 }}>
        {spent.size > 0 && <Legend swatch={filled} text="You spent money" />}
        {dates.includes(today) && <Legend swatch={amber} text="Today" />}
      </View>
    </View>
  );
}

function Legend({ swatch, text }: { swatch: ViewStyle; text: string }) {
  return (
    <View style={ui.row}>
      <View style={[{ width: 18, height: 18, borderRadius: 4, borderWidth: 2 }, swatch]} />
      <Text style={ui.small}>{text}</Text>
    </View>
  );
}
