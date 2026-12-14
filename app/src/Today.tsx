import { Text, View } from 'react-native';
import type { Month } from './api';
import { formatPeso, monthName } from './format';
import { colors, ui } from './theme';

/** The big number: what can be spent today. Never below zero; a message says by how much it is over. */
export function Today({ data, month, today }: { data: Month; month: string; today: string }) {
  const s = data.summary;
  const current = today.startsWith(month);

  let label = 'You can spend today';
  let amount = s.left_today;
  if (s.days_left === 0) [label, amount] = [`Left at the end of ${monthName(month)}`, s.remaining];
  else if (!current) [label, amount] = ['You can spend per day', s.per_day];

  let over = '';
  if (s.remaining < 0) over = `Over budget by ${formatPeso(-s.remaining)}.`;
  else if (current && s.left_today < 0) over = `Over today's amount by ${formatPeso(-s.left_today)}.`;

  const text = formatPeso(Math.max(0, amount));
  // Longer amounts get smaller type, so billions still fit a 360px phone.
  const fontSize = text.length <= 9 ? 56 : text.length <= 13 ? 40 : 24;

  return (
    <View style={ui.card}>
      <Text style={ui.small}>{label}</Text>
      <Text accessibilityRole="header" numberOfLines={1} style={{ color: over ? colors.danger : colors.text, fontSize, lineHeight: 68, fontWeight: '500', fontVariant: ['tabular-nums'] }}>
        {text}
      </Text>
      {over !== '' && <Text style={[ui.danger, { fontWeight: '500', marginBottom: 8 }]}>{over}</Text>}
      {s.days_left > 0 && (
        <Text style={ui.small}>
          {formatPeso(Math.max(0, s.remaining))} left {current ? 'for the rest of the month:' : 'for'} {s.days_left} {s.days_left === 1 ? 'day' : 'days'}{current && ', counting today'}
        </Text>
      )}
      {s.amount_left < 0 && <Text style={[ui.danger, { marginTop: 8 }]}>Your plan is {formatPeso(-s.amount_left)} more than your income.</Text>}
    </View>
  );
}
