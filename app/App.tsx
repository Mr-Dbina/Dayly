import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { api, LockedError, setPassword, type Month } from './src/api';
import { Calendar } from './src/Calendar';
import type { Run } from './src/controls';
import { DaySpending } from './src/DaySpending';
import { addMonths, isoDate, monthName } from './src/format';
import { Logo } from './src/Logo';
import { Plan } from './src/Plan';
import { colors, ui } from './src/theme';
import { Today } from './src/Today';
import { Unlock } from './src/Unlock';

export default function App() {
  const wide = useWindowDimensions().width >= 1024;
  const [today, setToday] = useState(() => isoDate(new Date()));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [data, setData] = useState<Month | null>(null);
  const [error, setError] = useState('');
  const [locked, setLocked] = useState(false);
  const latest = useRef(0);

  function fail(e: unknown) {
    if (e instanceof LockedError) setLocked(true);
    else setError((e as Error).message);
  }

  const load = useCallback(async () => {
    const id = ++latest.current; // ignore replies that arrive after a newer request
    const now = isoDate(new Date());
    try {
      const fresh = await api.month(month, now);
      if (id !== latest.current) return;
      setToday(now);
      setData(fresh);
      setError('');
    } catch (e) {
      if (id === latest.current) fail(e);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  function retry() {
    setError(''); // shows the loading state again
    load();
  }

  const run: Run = async (change) => {
    try {
      await change();
    } catch (e) {
      fail(e);
      return false;
    }
    await load();
    return true;
  };

  async function unlock(password: string) {
    setPassword(password);
    try {
      await api.month(month, today);
    } catch (e) {
      return (e as Error).message;
    }
    setLocked(false);
    load();
    return '';
  }

  function go(step: number) {
    const next = addMonths(month, step);
    setData(null);
    setMonth(next);
    setSelected(today.startsWith(next) ? today : `${next}-01`);
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        {locked ? <View style={{ padding: 16 }}><View style={{ alignItems: 'center', marginTop: 48 }}><Logo /></View><Unlock unlock={unlock} /></View> : <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: 1200, alignSelf: 'center', padding: wide ? 32 : 16, gap: 16 }}>
          <Logo />
          <View style={ui.between}>
            <Text accessibilityRole="header" style={[ui.title, { fontSize: 24 }]}>{monthName(month)}</Text>
            <View style={ui.row}>
              <Step label="Previous month" text="‹" onPress={() => go(-1)} />
              <Step label="Next month" text="›" onPress={() => go(1)} />
            </View>
          </View>

          {error !== '' && (
            <View role="alert" style={[ui.card, ui.between, { borderColor: colors.danger }]}>
              <Text style={[ui.danger, { flex: 1 }]}>{error}</Text>
              <Pressable accessibilityRole="button" style={ui.iconButton} onPress={retry}><Text style={ui.text}>Try again</Text></Pressable>
            </View>
          )}

          {!data && error === '' && (
            <View style={{ padding: 48, gap: 16 }}>
              <ActivityIndicator accessibilityLabel="Loading" color={colors.accent} />
              <Text style={[ui.small, { textAlign: 'center' }]}>Loading your budget...</Text>
            </View>
          )}
          {data && (
            <View key={month} style={{ flexDirection: wide ? 'row' : 'column', gap: 16 }}>
              <View style={[{ gap: 16 }, wide && { flex: 1 }]}>
                <Today data={data} month={month} today={today} />
                <Calendar data={data} month={month} today={today} selected={selected} onSelect={setSelected} />
                <DaySpending data={data} date={selected} run={run} />
              </View>
              <View style={wide && { flex: 1 }}>
                <Plan data={data} month={month} run={run} />
              </View>
            </View>
          )}
        </ScrollView>}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Step({ label, text, onPress }: { label: string; text: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[ui.iconButton, { borderRadius: 10, backgroundColor: colors.surface2 }]}>
      <Text style={{ color: colors.text, fontSize: 24, lineHeight: 28 }}>{text}</Text>
    </Pressable>
  );
}
