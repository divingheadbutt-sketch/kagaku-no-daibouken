import { useEffect, useState } from 'preact/hooks';
import { Ruby } from './components/Ruby';
import { PeriodicTable } from './screens/PeriodicTable';
import { AtomScreen } from './screens/AtomScreen';
import { Placeholder } from './screens/Placeholder';

type ScreenId = 'table' | 'atom' | 'lab' | 'dex' | 'quest';

const SCREENS: { id: ScreenId; label: string; ready: boolean }[] = [
  { id: 'table', label: '{周期表|しゅうきひょう}', ready: true },
  { id: 'atom', label: '{原子|げんし}のしくみ', ready: true },
  { id: 'lab', label: '{組|く}み{立|た}てラボ', ready: false },
  { id: 'dex', label: '{分子|ぶんし}ずかん', ready: false },
  { id: 'quest', label: 'クエスト', ready: false },
];

interface Route {
  screen: ScreenId;
  param: number | null;
}

/** #/table, #/atom/8 ... */
const fromHash = (): Route => {
  const [id, param] = location.hash.replace(/^#\/?/, '').split('/');
  const screen = SCREENS.some((s) => s.id === id) ? (id as ScreenId) : 'table';
  return { screen, param: param ? Number(param) : null };
};

export function App() {
  const [route, setRoute] = useState<Route>(fromHash);
  const screen = route.screen;

  useEffect(() => {
    const onHash = () => setRoute(fromHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  const current = SCREENS.find((s) => s.id === screen)!;

  return (
    <div class="shell">
      <main class="screen">
        {screen === 'table' ? (
          <PeriodicTable />
        ) : screen === 'atom' ? (
          <AtomScreen z={route.param ?? 8} />
        ) : (
          <Placeholder title={current.label} />
        )}
      </main>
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
