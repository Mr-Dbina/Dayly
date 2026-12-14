import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import type { Month } from './api';
import { addMonths, dayName, formatPeso, formatPesoCell, monthName, ordinal, weekday } from './format';
import { Button } from './controls';
import { Icon } from './Nav';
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
        <WeekStart month={month} cell={cell} />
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
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: isToday ? '800' : '500' }}>{i + 1}</Text>
                {used !== undefined && !small && (
                  <Text numberOfLines={1} style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>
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

/** The names of the weekdays, and the empty cells before day 1. */
function WeekStart({ month, cell }: { month: string; cell: ViewStyle }) {
  return (
    <>
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
        <View key={d} style={cell}><Text style={{ color: colors.text2, fontSize: 14, textAlign: 'center' }}>{d}</Text></View>
      ))}
      {Array.from({ length: weekday(`${month}-01`) }, (_, i) => <View key={i} style={cell} />)}
    </>
  );
}

/** One day or month to tap. */
function Cell({ text, label, picked, idle = 'transparent', onPress }: { text: string; label: string; picked: boolean; idle?: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: picked }}
      accessibilityLabel={picked ? `${label}, picked` : label}
      onPress={onPress}
      style={{ height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: picked ? colors.accent : idle }}
    >
      <Text style={{ color: picked ? colors.onAccent : colors.text, fontSize: 16, fontWeight: picked ? '700' : '500' }}>{text}</Text>
    </Pressable>
  );
}

const PANEL = { borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.surface, padding: 8 } as const;

/** A box that opens the days 1 to 31. The picked day repeats every month. */
export function DayPicker({ label, hint, value, onPick }: {
  label: string; hint: string; value: number | null; onPick: (day: number | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<ComponentRef<typeof View>>(null);
  const text = value === null ? 'Pick a day' : `${ordinal(value)} of each month`;
  function pick(day: number | null) {
    onPick(day);
    setOpen(false);
    box.current?.focus(); // the tapped day is gone now, so keyboards would lose their place
  }
  return (
    <View style={ui.field}>
      <Text style={ui.strong}>{label}</Text>
      <Text style={ui.small}>{hint}</Text>
      <Pressable
        ref={box}
        accessibilityRole="button"
        accessibilityLabel={`${label} ${hint} ${text}`}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={[ui.input, ui.row, open && { borderColor: colors.accent }]}
      >
        <Icon path="M4 6h16v15H4zM4 10.5h16M8.5 3v5M15.5 3v5" color={colors.accent} size={22} />
        <Text style={{ flex: 1, color: value === null ? colors.text2 : colors.text, fontSize: 18 }}>{text}</Text>
        <Icon path={open ? UP : DOWN} color={colors.accent} size={20} />
      </Pressable>
      {open && (
        <View style={[PANEL, { maxWidth: 480, gap: 8 }]}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
              <View key={day} style={{ width: `${100 / 7}%`, padding: 3 }}>
                <Cell text={String(day)} label={`Day ${day}`} picked={day === value} idle={colors.tint} onPress={() => pick(day)} />
              </View>
            ))}
          </View>
          <Text style={[ui.small, { paddingHorizontal: 4 }]}>In shorter months, 29 to 31 mean the last day.</Text>
          {value !== null && <Button kind="plain" text="No due day" onPress={() => pick(null)} />}
        </View>
      )}
    </View>
  );
}

/** The month shown, with arrows. Tapping its name opens all months of a year. */
export function MonthBar({ month, now, onPick }: { month: string; now: string; onPick: (month: string) => void }) {
  const [year, setYear] = useState<number | null>(null); // the year in the open panel, or null when closed
  const open = year !== null;
  return (
    <View style={{ width: 280, alignSelf: 'center', gap: 8 }}>
      <View style={[PANEL, { padding: 0, flexDirection: 'row', alignItems: 'center' }]}>
        <Step label="Previous month" icon={LEFT} onPress={() => { setYear(null); onPick(addMonths(month, -1)); }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${monthName(month)}, pick another month`}
          aria-expanded={open}
          onPress={() => setYear(open ? null : Number(month.slice(0, 4)))}
          style={[ui.row, { flex: 1, minHeight: 44, justifyContent: 'center', gap: 4 }]}
        >
          <Text style={ui.heading}>{monthName(month)}</Text>
          <Icon path={open ? UP : DOWN} color={colors.accent} size={18} />
        </Pressable>
        <Step label="Next month" icon={RIGHT} onPress={() => { setYear(null); onPick(addMonths(month, 1)); }} />
      </View>
      {year !== null && (
        <View style={PANEL}>
          <View style={ui.between}>
            <Step label="Previous year" icon={LEFT} onPress={() => setYear(year - 1)} />
            <Text style={ui.strong}>{year}</Text>
            <Step label="Next year" icon={RIGHT} onPress={() => setYear(year + 1)} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`).map((m) => (
              <View key={m} style={{ width: `${100 / 3}%`, padding: 2 }}>
                <Cell text={monthName(m).slice(0, 3)} label={monthName(m)} picked={m === month} onPress={() => { setYear(null); onPick(m); }} />
              </View>
            ))}
          </View>
        </View>
      )}
      {month !== now && <Button kind="plain" text={`Go back to ${monthName(now)}`} onPress={() => { setYear(null); onPick(now); }} />}
    </View>
  );
}

const LEFT = 'M15 5l-7 7 7 7';
const RIGHT = 'M9 5l7 7-7 7';
const UP = 'M6 15l6-6 6 6';
const DOWN = 'M6 9l6 6 6-6';

function Step({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Icon path={icon} color={colors.accent} size={22} />
    </Pressable>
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
