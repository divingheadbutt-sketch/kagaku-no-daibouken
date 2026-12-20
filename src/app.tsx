import { useEffect, useState } from 'preact/hooks';
import { Ruby } from './components/Ruby';
import { PeriodicTable } from './screens/PeriodicTable';
import { Placeholder } from './screens/Placeholder';

type ScreenId = 'table' | 'atom' | 'lab' | 'dex' | 'quest';

const SCREENS: { id: ScreenId; label: string; ready: boolean }[] = [
  { id: 'table', label: '{周期表|しゅうきひょう}', ready: true },
  { id: 'atom', label: '{原子|げんし}のしくみ', ready: false },
  { id: 'lab', label: '{組|く}み{立|た}てラボ', ready: false },
  { id: 'dex', label: '{分子|ぶんし}ずかん', ready: false },
  { id: 'quest', label: 'クエスト', ready: false },
];

const fromHash = (): ScreenId => {
  const h = location.hash.replace('#/', '') as ScreenId;
  return SCREENS.some((s) => s.id === h) ? h : 'table';
};

export function App() {
  const [screen, setScreen] = useState<ScreenId>(fromHash);

  useEffect(() => {
    const onHash = () => setScreen(fromHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  const current = SCREENS.find((s) => s.id === screen)!;

  return (
    <div class="shell">
      <main class="screen">
        {screen === 'table' ? <PeriodicTable /> : <Placeholder title={current.label} />}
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
