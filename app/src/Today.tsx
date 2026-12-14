import { Text, View } from 'react-native';
import type { Month } from './api';
import { money, monthName } from './format';
import { colors, ui } from './theme';

/** The big number: what can be spent today. */
export function Today({ data, month, today }: { data: Month; month: string; today: string }) {
  const s = data.summary;
  const current = today.startsWith(month);
  const over = current && s.left_today < 0;

  let label = 'You can spend today';
  let amount = s.left_today;
  if (s.days_left === 0) [label, amount] = [`Left at the end of ${monthName(month)}`, s.remaining];
  else if (!current) [label, amount] = ['You can spend per day', s.per_day];
  else if (over) [label, amount] = ['Over today by', -s.left_today];

  return (
    <View style={ui.card}>
      <Text style={ui.small}>{label}</Text>
      <Text accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1} style={{ color: over || amount < 0 ? colors.danger : colors.text, fontSize: 56, fontWeight: '500', fontVariant: ['tabular-nums'] }}>
        {money(amount)}
      </Text>
      {s.days_left > 0 && (
        <Text style={ui.small}>
          {money(s.remaining)} left for {s.days_left} {s.days_left === 1 ? 'day' : 'days'}{current && ', counting today'}
        </Text>
      )}
      {s.amount_left < 0 && <Text style={[ui.danger, { marginTop: 8 }]}>Your plan is {money(-s.amount_left)} more than your income.</Text>}
      {s.amount_left >= 0 && s.remaining < 0 && <Text style={[ui.danger, { marginTop: 8 }]}>You spent {money(-s.remaining)} more than the amount left.</Text>}
    </View>
  );
}
