import { useEffect, useState } from 'preact/hooks';
import { Ruby } from './components/Ruby';
import { PeriodicTable } from './screens/PeriodicTable';
import { AtomScreen } from './screens/AtomScreen';
import { LabScreen } from './screens/LabScreen';
import { DexScreen } from './screens/DexScreen';
import { QuestScreen } from './screens/QuestScreen';
import { QuestToast } from './components/QuestToast';
import { AboutScreen } from './screens/AboutScreen';
import { setSound, useSave } from './lib/store';
import { play } from './lib/sound';

type ScreenId = 'table' | 'atom' | 'lab' | 'dex' | 'quest' | 'about';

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
  const screen = id === 'about' || SCREENS.some((s) => s.id === id) ? (id as ScreenId) : 'table';
  return { screen, param: param ? decodeURIComponent(param) : null };
};

export function App() {
  const [route, setRoute] = useState<Route>(fromHash);
  const screen = route.screen;

  useEffect(() => {
    const onHash = () => setRoute(fromHash());
    addEventListener('hashchange', onHash);
    // the hash may have changed between the first render and this effect (effects run after paint)
    onHash();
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
        ) : screen === 'quest' ? (
          <QuestScreen openId={route.param} />
        ) : (
          <AboutScreen />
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
        <div class="tab-tools">
          <SoundButton />
          <a href="#/about" class="tabtool" aria-current={screen === 'about' ? 'page' : undefined}>
            <Ruby text="{出典|しゅってん}" />
          </a>
        </div>
      </nav>
    </div>
  );
}

/** Quick on/off for the sound effects; the 出典 page has the same switch with words. */
function SoundButton() {
  const on = useSave().settings.sound;
  return (
    <button
      type="button"
      class="tabtool sound-tool"
      aria-pressed={on}
      aria-label={on ? '効果音：オン（押すとオフ）' : '効果音：オフ（押すとオン）'}
      onClick={() => {
        setSound(!on);
        if (!on) play('snap');
      }}
    >
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
        {on ? (
          <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M16 9.2a4 4 0 0 1 0 5.6" />
            <path d="M18.6 6.6a7.6 7.6 0 0 1 0 10.8" />
          </g>
        ) : (
          <path d="M16.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        )}
      </svg>
    </button>
  );
}
