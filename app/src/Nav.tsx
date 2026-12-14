import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Logo } from './Logo';
import { colors } from './theme';

export type Page = 'home' | 'bills' | 'add' | 'history' | 'budget';

const LINKS: { page: Page; text: string; icon: string }[] = [
  { page: 'home', text: 'Home', icon: 'M3 11.5 12 4l9 7.5M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5' },
  { page: 'bills', text: 'Bills', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9.5 8h5M9.5 12h5' },
  { page: 'add', text: 'Add', icon: 'M12 4v16M4 12h16' },
  { page: 'history', text: 'History', icon: 'M4 6h16v15H4zM4 10.5h16M8.5 3v5M15.5 3v5' },
  { page: 'budget', text: 'Budget', icon: 'M3.5 7h17v13h-17zM3.5 7 16 3.5V7M20.5 11.5H16v4h4.5' },
];

export const isPage = (text: string): text is Page => LINKS.some((l) => l.page === text);

type Props = { page: Page; open: (page: Page) => void };

export function Icon({ path, color, size = 28 }: { path: string; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={path} />
    </Svg>
  );
}

/** Phones and tablets: icon and word for every page, with a raised + in the middle. */
export function BottomBar({ page, open }: Props) {
  return (
    <View role="navigation" style={{ flexDirection: 'row', backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line, paddingHorizontal: 4 }}>
      {LINKS.map((l) => {
        const here = l.page === page;
        const add = l.page === 'add';
        const color = here ? colors.accent : colors.text2;
        return (
          <Pressable
            key={l.page}
            accessibilityRole="button"
            accessibilityLabel={add ? 'Add spending' : l.text}
            {...{ 'aria-current': here ? 'page' : undefined }}
            onPress={() => open(l.page)}
            style={{ flex: 1, height: 76, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 10, gap: 4 }}
          >
            {add ? (
              <View style={{ position: 'absolute', top: -24, width: 68, height: 68, borderRadius: 34, borderWidth: 5, borderColor: colors.surface, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' }}>
                <Icon path={l.icon} color={colors.text} size={32} />
              </View>
            ) : (
              <View style={{ paddingHorizontal: 14, paddingVertical: 3, borderRadius: 18, backgroundColor: here ? colors.tint : 'transparent' }}>
                <Icon path={l.icon} color={color} />
              </View>
            )}
            <Text numberOfLines={1} style={{ color, fontSize: 13, fontWeight: here ? '700' : '600' }}>{l.text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Computers: the same pages in a column on the left. */
export function Sidebar({ page, open }: Props) {
  return (
    <View role="navigation" style={{ width: 264, backgroundColor: colors.surface, borderRightWidth: 1, borderRightColor: colors.line, padding: 20, gap: 8 }}>
      <View style={{ marginBottom: 24, marginTop: 8, marginLeft: 8 }}><Logo /></View>
      {LINKS.map((l) => {
        const here = l.page === page;
        const add = l.page === 'add';
        const color = add ? colors.text : here ? colors.accent : colors.text2;
        return (
          <Pressable
            key={l.page}
            accessibilityRole="button"
            {...{ 'aria-current': here ? 'page' : undefined }}
            onPress={() => open(l.page)}
            style={{
              minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, borderRadius: 14,
              backgroundColor: add ? colors.amber : here ? colors.tint : 'transparent',
            }}
          >
            <Icon path={l.icon} color={color} />
            <Text style={{ color, fontSize: 16, fontWeight: here || add ? '700' : '600' }}>{add ? 'Add spending' : l.text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
