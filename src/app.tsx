import { useEffect, useState } from 'preact/hooks';
import { Ruby } from './components/Ruby';
import { PeriodicTable } from './screens/PeriodicTable';
import { AtomScreen } from './screens/AtomScreen';
import { LabScreen } from './screens/LabScreen';
import { DexScreen } from './screens/DexScreen';
import { QuestScreen } from './screens/QuestScreen';
import { QuestToast } from './components/QuestToast';

type ScreenId = 'table' | 'atom' | 'lab' | 'dex' | 'quest';

const SCREENS: { id: ScreenId; label: string; ready: boolean }[] = [
  { id: 'table', label: '{周期表|しゅうきひょう}', ready: true },
  { id: 'atom', label: '{原子|げんし}のしくみ', ready: true },
  { id: 'lab', label: '{組|く}み{立|た}てラボ', ready: true },
  { id: 'dex', label: '{分子|ぶんし}ずかん', ready: true },
  { id: 'quest', label: 'クエスト', ready: true },
];

interface Route {
  screen: ScreenId;
  param: string | null;
}

/** #/table, #/atom/8 ... */
const fromHash = (): Route => {
  const [id, param] = location.hash.replace(/^#\/?/, '').split('/');
  const screen = SCREENS.some((s) => s.id === id) ? (id as ScreenId) : 'table';
  return { screen, param: param ? decodeURIComponent(param) : null };
};

export function App() {
  const [route, setRoute] = useState<Route>(fromHash);
  const screen = route.screen;

  useEffect(() => {
    const onHash = () => setRoute(fromHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  return (
    <div class="shell">
      <main class="screen">
        {/* the lab stays mounted so a half-built molecule survives a trip to the dex */}
        <div class="keep-alive" hidden={screen !== 'lab'}>
          <LabScreen />
        </div>
        {screen === 'table' ? (
          <PeriodicTable />
        ) : screen === 'atom' ? (
          <AtomScreen z={Number(route.param ?? 8)} />
        ) : screen === 'lab' ? null : screen === 'dex' ? (
          <DexScreen openId={route.param} />
        ) : (
          <QuestScreen openId={route.param} />
        )}
      </main>
      <QuestToast />
      <nav class="tabbar" aria-label="画面">
        {SCREENS.map((s) => (
          <a
            key={s.id}
            href={`#/${s.id}`}
            class="tab"
            aria-current={s.id === screen ? 'page' : undefined}
            data-ready={s.ready}
          >
            <Ruby text={s.label} />
          </a>
        ))}
      </nav>
    </div>
  );
}
