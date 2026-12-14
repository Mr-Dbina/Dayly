import { Text, useWindowDimensions, View } from 'react-native';
import { api, type Category, type Month } from './api';
import { AddRow, DeleteButton, MoneyInput, NameInput, type Run } from './controls';
import { formatPeso } from './format';
import { colors, ui } from './theme';

const SECTIONS: { category: Category; title: string; example: string; empty: string }[] = [
  { category: 'bill', title: 'Bills', example: 'Rent, internet', empty: 'No bills yet. Add rent or internet.' },
  { category: 'expense', title: 'Expenses', example: 'Groceries, gym', empty: 'No expenses yet. Add groceries or transport.' },
  { category: 'debt', title: 'Debt', example: 'Student loan', empty: 'No debt yet. Add a loan or credit card payment.' },
  { category: 'savings', title: 'Savings', example: 'Emergency fund', empty: 'No savings yet. Add an emergency fund.' },
];

export function Plan({ data, month, run }: { data: Month; month: string; run: Run }) {
  const { income_cents, cushion_cents, items, summary } = data;
  const phone = useWindowDimensions().width < 640; // names get their own line
  const moneyBox = phone ? { flex: 1 } : { width: 112 };
  const saveMonth = (change: Partial<{ income_cents: number; cushion_cents: number }>) =>
    run(() => api.saveMonth(month, { income_cents, cushion_cents, ...change }));

  return (
    <View style={{ gap: 16 }}>
      <View style={[ui.card, { gap: 8 }]}>
        <View style={ui.between}>
          <Text accessibilityRole="header" style={ui.title}>Monthly income</Text>
          <MoneyInput label="Monthly income" value={income_cents} style={{ width: 144 }} save={(c) => saveMonth({ income_cents: c ?? 0 })} />
        </View>
        {SECTIONS.map(({ category, title }) => (
          <Line key={category} label={title} cents={-total(data, category)} />
        ))}
        <View style={ui.between}>
          <Text style={[ui.small, { flex: 1 }]}>Safety cushion, not divided per day</Text>
          <MoneyInput label="Safety cushion" value={cushion_cents} style={{ width: 144 }} save={(c) => saveMonth({ cushion_cents: c ?? 0 })} />
        </View>
        <View style={[ui.between, { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 }]}>
          <Text style={[ui.text, { fontWeight: '500' }]}>Amount left</Text>
          <Text style={{ color: summary.amount_left < 0 ? colors.danger : colors.accent, fontSize: 20, fontWeight: '500' }}>{formatPeso(Math.max(0, summary.amount_left))}</Text>
        </View>
        {summary.amount_left < 0 && <Text style={ui.danger}>Over budget by {formatPeso(-summary.amount_left)}.</Text>}
        <Text style={ui.small}>Average over the whole month: {formatPeso(Math.max(0, summary.amount_left))} ÷ {summary.days_in_month} days = {formatPeso(summary.plan_per_day)} a day</Text>
      </View>

      {SECTIONS.map(({ category, title, example, empty }) => {
        const rows = items.filter((i) => i.category === category);
        return (
          <View key={category} style={[ui.card, { gap: 8 }]}>
            <View style={ui.between}>
              <Text accessibilityRole="header" style={ui.title}>{title}</Text>
              <Text style={ui.small}>{formatPeso(total(data, category))}</Text>
            </View>
            {rows.length === 0 && <Text style={ui.small}>{empty}</Text>}
            {rows.length > 0 && (
              <View style={ui.row}>
                {!phone && <Text style={[ui.small, { flex: 1 }]}>Name</Text>}
                <Text style={[ui.small, moneyBox, { textAlign: 'right' }]}>Budget</Text>
                <Text style={[ui.small, moneyBox, { textAlign: 'right' }]}>Actual</Text>
                <View style={{ width: 44 }} />
              </View>
            )}
            {rows.map((item) => (
              <View key={item.id} style={[ui.row, phone && { flexWrap: 'wrap', marginBottom: 8 }]}>
                <NameInput label={`${title} name`} value={item.name} style={phone ? { width: '100%' } : { flex: 1 }} save={(name) => run(() => api.saveItem({ ...item, name }))} />
                <MoneyInput label={`${item.name} budget`} value={item.budget_cents} style={moneyBox} save={(c) => run(() => api.saveItem({ ...item, budget_cents: c ?? 0 }))} />
                <MoneyInput label={`${item.name} actual`} optional placeholder="Not yet" value={item.actual_cents} style={moneyBox} save={(c) => run(() => api.saveItem({ ...item, actual_cents: c }))} />
                <DeleteButton name={item.name} onDelete={() => run(() => api.deleteItem(item.id))} />
              </View>
            ))}
            <View style={[ui.row, { flexWrap: 'wrap' }]}>
              <AddRow namePlaceholder={example} button={`Add to ${title.toLowerCase()}`} add={(name, budget_cents) => run(() => api.addItem(month, { category, name, budget_cents }))} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** The actual amount counts once it is logged; until then the budget does. Same rule as the API. */
function total(data: Month, category: Category) {
  return data.items.filter((i) => i.category === category).reduce((sum, i) => sum + (i.actual_cents ?? i.budget_cents), 0);
}

function Line({ label, cents }: { label: string; cents: number }) {
  return (
    <View style={ui.between}>
      <Text style={ui.small}>{label}</Text>
      <Text style={ui.text}>{formatPeso(cents)}</Text>
    </View>
  );
}
