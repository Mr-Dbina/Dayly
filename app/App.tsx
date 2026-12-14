import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Add } from './src/Add';
import { api, LockedError, setPassword, type Month } from './src/api';
import { Bills } from './src/Bills';
import { Budget } from './src/Budget';
import { Button, type Run } from './src/controls';
import { addMonths, isoDate, monthName } from './src/format';
import { History } from './src/History';
import { Home } from './src/Home';
import { Logo } from './src/Logo';
import { BottomBar, isPage, Sidebar, type Page } from './src/Nav';
import { colors, ui } from './src/theme';
import { Unlock } from './src/Unlock';

const TITLES: Record<Page, string> = { home: 'My money', bills: 'Bills', add: 'Add spending', history: 'History', budget: 'Budget' };

/** On the web the page is in the address, so the browser's Back button works. */
function pageInAddress(): Page {
  const text = Platform.OS === 'web' ? window.location.hash.slice(1) : '';
  return isPage(text) ? text : 'home';
}

export default function App() {
  const wide = useWindowDimensions().width >= 1024;
  const [today, setToday] = useState(() => isoDate(new Date()));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [data, setData] = useState<Month | null>(null);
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
              {error !== '' && (
                <View role="alert" style={[ui.between, { padding: 16, flexWrap: 'wrap', backgroundColor: colors.surface, borderBottomWidth: 3, borderBottomColor: colors.danger }]}>
                  <Text style={[ui.danger, { flex: 1, minWidth: 200 }]}>{error}</Text>
                  <Button kind="danger" text={data ? 'OK' : 'Try again'} onPress={retry} />
                </View>
              )}
              {notice?.page === page && (
                <View role="status" style={{ padding: 16, backgroundColor: colors.tint, borderBottomWidth: 3, borderBottomColor: colors.accent }}>
                  <Text style={ui.strong}>✓ {notice.text}</Text>
                </View>
              )}
              <ScrollView key={page} keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: 1120, alignSelf: 'center', padding: wide ? 32 : 16, paddingBottom: 48, gap: 20 }}>
                {!wide && page === 'home' && <Logo />}
                <Text accessibilityRole="header" style={ui.title}>{TITLES[page]}</Text>
                {page !== 'home' && page !== 'add' && (
                  <View style={[ui.between, { width: '100%', maxWidth: 440 }]}>
                    <Step label="Previous month" text="‹" onPress={() => showMonth(addMonths(month, -1))} />
                    <Text style={[ui.heading, { flexShrink: 1, textAlign: 'center' }]}>{monthName(month)}</Text>
                    <Step label="Next month" text="›" onPress={() => showMonth(addMonths(month, 1))} />
                  </View>
                )}
                {page === 'add' ? (
                  <Add key={addDate} date={addDate} today={isoDate(new Date())} run={run} saved={(message) => open(addDate ? 'history' : 'home', '', message)} />
                ) : data && ready ? (
                  <View key={month}>
                    {page === 'home' && <Home data={data} {...shared} wide={wide} open={open} />}
                    {page === 'bills' && <Bills data={data} {...shared} />}
                    {page === 'history' && <History data={data} {...shared} wide={wide} selected={selected} onSelect={setSelected} addFor={(date) => open('add', date)} />}
                    {page === 'budget' && <Budget data={data} {...shared} />}
                  </View>
                ) : error === '' && (
                  <View style={{ padding: 48, gap: 16 }}>
                    <ActivityIndicator accessibilityLabel="Loading" size="large" color={colors.accent} />
                    <Text style={[ui.text, { textAlign: 'center' }]}>Getting your budget...</Text>
                  </View>
                )}
              </ScrollView>
            </View>
            {!wide && <BottomBar page={page} open={open} />}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Step({ label, text, onPress }: { label: string; text: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 56, height: 56, borderRadius: 14, borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: colors.accent, fontSize: 32, lineHeight: 36, fontWeight: '700' }}>{text}</Text>
    </Pressable>
  );
}
