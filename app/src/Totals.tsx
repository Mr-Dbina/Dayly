import { useState } from 'react';
import { Text, View } from 'react-native';
import type { DayTotal } from './api';
import { Choices, Heading } from './controls';
import { formatPeso } from './format';
import { colors, ui } from './theme';
import { totalsFor, type Period } from './periods';

const PERIODS: { value: Period; text: string }[] = [
  { value: 'day', text: 'Today' },
  { value: 'week', text: 'This week' },
  { value: 'month', text: 'This month' },
  { value: 'year', text: 'This year' },
];
const EACH: Record<Period, string> = { day: '', week: 'each day', month: 'each week', year: 'each month' };

/** How much was spent and saved per day, week, month and year. */
export function Totals({ rows, today }: { rows: DayTotal[]; today: string }) {
  const [period, setPeriod] = useState<Period>('week');
  const { bought, paid, spent, saved, bars } = totalsFor(rows, period, today);
  const most = Math.max(...bars.map((b) => b.cents), 1);
  return (
    <View style={[ui.card, { gap: 16 }]}>
      <Heading>Spent and saved</Heading>
      <Choices options={PERIODS} value={period} onPick={setPeriod} />
      <View style={[ui.wrap, { columnGap: 32 }]}>
        <Amount text="You spent" cents={spent} />
        <Amount text="You saved" cents={saved} />
      </View>
      {saved === 0 && <Text style={ui.small}>Savings count here after you tap "Mark as saved" on the Budget page.</Text>}
      {spent > 0 && (
        <View style={[ui.divider, { gap: 4 }]}>
          <Line text="Things you bought" cents={bought} />
          <Line text="Bills and expenses paid" cents={paid} />
        </View>
      )}
      {spent > 0 && bars.length > 0 && (
        <View style={[ui.divider, { gap: 10 }]}>
          <Text style={ui.strong}>How much you spent {EACH[period]}</Text>
          {bars.map((b) => (
            <View key={b.label} accessible accessibilityLabel={`${b.label}: ${formatPeso(b.cents)}`} style={[ui.row, { gap: 12 }]}>
              <Text numberOfLines={1} style={[ui.small, { width: period === 'month' ? 92 : 40 }, b.now && { color: colors.text, fontWeight: '700' }]}>{b.label}</Text>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flexGrow: 0, flexShrink: 1, flexBasis: `${(b.cents / most) * 100}%`, minWidth: b.cents > 0 ? 4 : 0, height: 18, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: colors.accent }} />
                <Text style={[ui.small, { color: colors.text, fontWeight: b.now ? '700' : '400' }]}>{formatPeso(b.cents)}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function Amount({ text, cents }: { text: string; cents: number }) {
  return (
    <View>
      <Text style={ui.text}>{text}</Text>
      <Text style={ui.title}>{formatPeso(cents)}</Text>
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
