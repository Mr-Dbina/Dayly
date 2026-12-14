import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Add } from './src/Add';
import { api, LockedError, setPassword, type DayTotal, type Month } from './src/api';
import { Bills } from './src/Bills';
import { Budget } from './src/Budget';
import { Button, useWide, type Run } from './src/controls';
import { addMonths, isoDate, monthName } from './src/format';
import { History } from './src/History';
import { Home } from './src/Home';
import { Logo } from './src/Logo';
import { BottomBar, Icon, isPage, Sidebar, type Page } from './src/Nav';
import { colors, ui } from './src/theme';
import { Unlock } from './src/Unlock';

const TITLES: Record<Page, string> = { home: 'My money', bills: 'Bills', add: 'Add spending', history: 'History', budget: 'Budget' };

/** On the web the page is in the address, so the browser's Back button works. */
function pageInAddress(): Page {
  const text = Platform.OS === 'web' ? window.location.hash.slice(1) : '';
  return isPage(text) ? text : 'home';
}

export default function App() {
  const wide = useWide();
  const [today, setToday] = useState(() => isoDate(new Date()));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [data, setData] = useState<Month | null>(null);
  const [totals, setTotals] = useState<DayTotal[]>([]);
  const [error, setError] = useState('');
  const [locked, setLocked] = useState(false);
  const [page, setPage] = useState(pageInAddress);
  const [addDate, setAddDate] = useState(''); // the day picked in History, or '' for today
  const [notice, setNotice] = useState<{ page: Page; text: string } | null>(null);
  const latest = useRef(0);

  function fail(e: unknown) {
    if (e instanceof LockedError) setLocked(true);
    else setError((e as Error).message);
  }

  const load = useCallback(async () => {
    const id = ++latest.current; // ignore replies that arrive after a newer request
    const now = isoDate(new Date());
    try {
      const [fresh, freshTotals] = await Promise.all([api.month(month, now), api.totals(now)]);
      if (id !== latest.current) return;
      setToday(now);
      setData(fresh);
      setTotals(freshTotals);
      setError('');
    } catch (e) {
      if (id === latest.current) fail(e);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const follow = () => setPage(pageInAddress());
      window.addEventListener('hashchange', follow);
      return () => window.removeEventListener('hashchange', follow);
    }
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page === 'home') return false; // leaves the app
      open('home');
      return true;
    });
    return () => back.remove();
  }, [page]);

  // Home is always about today. Coming back to the app the next day must not show yesterday's amount.
  useEffect(() => {
    const showToday = () => {
      if (page === 'home') showMonth(isoDate(new Date()).slice(0, 7));
    };
    showToday();
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      showToday();
      load();
    });
    return () => listener.remove();
  }, [page, load]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  function open(next: Page, date = '', message = '') {
    setAddDate(date);
    setNotice(message ? { page: next, text: message } : null);
    if (data) setError(''); // without data the error has to stay: there is nothing else to show
    if (Platform.OS === 'web') window.location.hash = next;
    setPage(next);
  }

  function showMonth(next: string) {
    if (next === month) return;
    const now = isoDate(new Date());
    setData(null);
    setNotice(null);
    setError('');
    setMonth(next);
    setSelected(now.startsWith(next) ? now : `${next}-01`);
  }

  function retry() {
    setError(''); // shows the loading state again
    load();
  }

  const run: Run = async (change, done) => {
    setNotice(null);
    try {
      await change();
    } catch (e) {
      fail(e);
      return false;
    }
    if (done) setNotice({ page, text: done });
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

  const ready = page !== 'home' || month === today.slice(0, 7);
  const shared = { month, today, run };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        {locked ? (
          <View style={{ padding: 16 }}>
            <View style={{ alignItems: 'center', marginTop: 48 }}><Logo /></View>
            <Unlock unlock={unlock} />
          </View>
        ) : (
          <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
            {wide && <Sidebar page={page} open={open} />}
            <View style={{ flex: 1 }}>
              <ScrollView key={page} keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: wide ? 1280 : undefined, padding: wide ? 32 : 16, paddingBottom: 120, gap: 16 }}>
                {!wide && page === 'home' && <Logo />}
                <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'stretch', justifyContent: 'space-between', minHeight: wide ? 58 : undefined, gap: 12 }}>
                  <Text accessibilityRole="header" style={ui.title}>{TITLES[page]}</Text>
                  {page !== 'home' && page !== 'add' && (
                    <View style={[ui.row, { alignSelf: wide ? 'auto' : 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 16 }]}>
                      <Step label="Previous month" icon="M15 5l-7 7 7 7" onPress={() => showMonth(addMonths(month, -1))} />
                      <Text style={[ui.heading, { minWidth: 184, textAlign: 'center' }]}>{monthName(month)}</Text>
                      <Step label="Next month" icon="M9 5l7 7-7 7" onPress={() => showMonth(addMonths(month, 1))} />
                    </View>
                  )}
                </View>
                {page === 'add' ? (
                  <Add key={addDate} date={addDate} today={isoDate(new Date())} run={run} saved={(message) => open(addDate ? 'history' : 'home', '', message)} />
                ) : data && ready ? (
                  <View key={month}>
                    {page === 'home' && <Home data={data} totals={totals} {...shared} open={open} />}
                    {page === 'bills' && <Bills data={data} {...shared} />}
                    {page === 'history' && <History data={data} {...shared} selected={selected} onSelect={setSelected} addFor={(date) => open('add', date)} />}
                    {page === 'budget' && <Budget data={data} {...shared} />}
                  </View>
                ) : error === '' && (
                  <View style={{ padding: 48, gap: 16 }}>
                    <ActivityIndicator accessibilityLabel="Loading" size="large" color={colors.accent} />
                    <Text style={[ui.text, { textAlign: 'center' }]}>Getting your budget...</Text>
                  </View>
                )}
              </ScrollView>
              <View style={{ position: 'absolute', left: 16, right: 16, bottom: wide ? 24 : 36, alignItems: 'center', gap: 8, pointerEvents: 'box-none' }}>
                {error !== '' && <Message role="alert" color={colors.danger} text={error} button={data ? 'OK' : 'Try again'} onPress={retry} />}
                {notice?.page === page && <Message role="status" color={colors.accent} text={`✓ ${notice.text}`} button="Close" onPress={() => setNotice(null)} />}
              </View>
            </View>
            {!wide && <BottomBar page={page} open={open} />}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

/** Floats over the page, so nothing moves when it comes or goes. */
function Message({ role, color, text, button, onPress }: { role: 'alert' | 'status'; color: string; text: string; button: string; onPress: () => void }) {
  return (
    <View role={role} style={[ui.between, { maxWidth: 560, paddingVertical: 10, paddingLeft: 20, paddingRight: 10, borderRadius: 18, borderWidth: 2, borderColor: color, backgroundColor: colors.surface, boxShadow: '0 6px 20px rgba(15, 23, 42, 0.2)' }]}>
      <Text style={[ui.strong, { flexShrink: 1, color }]}>{text}</Text>
      <Pressable accessibilityRole="button" onPress={onPress} style={{ minWidth: 56, minHeight: 56, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={[ui.strong, { textDecorationLine: 'underline' }]}>{button}</Text>
      </Pressable>
    </View>
  );
}

function Step({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
      <Icon path={icon} color={colors.accent} />
    </Pressable>
  );
}
