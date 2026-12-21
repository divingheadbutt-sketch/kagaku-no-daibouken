import { useEffect, useRef, useState } from 'preact/hooks';
import type { Element } from '../data/types';
import { CATEGORIES, STATE_LABEL } from '../data/categories';
import { Ruby } from './Ruby';

interface Props {
  element: Element;
  onClose: () => void;
  onStep: (delta: number) => void;
}

const discovered = (y: string) =>
  y === 'Ancient' ? '{大昔|おおむかし}から{知|し}られていた' : /^\d+$/.test(y) ? `${y}{年|ねん}` : '—';

export function ElementSheet({ element: e, onClose, onStep }: Props) {
  const [deep, setDeep] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setDeep(false), [e.z]);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
      if (ev.key === 'ArrowRight') onStep(1);
      if (ev.key === 'ArrowLeft') onStep(-1);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onClose, onStep]);

  const cat = CATEGORIES[e.category];
  const t = e.text;

  return (
    <div class="sheet-layer">
      <div class="scrim" onClick={onClose} />
      <article class="sheet" role="dialog" aria-modal="true" aria-label={e.nameJa} style={{ '--tile': cat.color }}>
        <div class="sheet-top">
          <button class="icon-btn" onClick={() => onStep(-1)} aria-label="前の元素">
            ←
          </button>
          <button class="icon-btn" onClick={() => onStep(1)} aria-label="次の元素">
            →
          </button>
          <button ref={closeRef} class="icon-btn close" onClick={onClose} aria-label="とじる">
            ×
          </button>
        </div>

        <header class="sheet-head">
          <div class="big-tile" aria-hidden="true">
            <span class="big-z">{e.z}</span>
            <span class="big-sym">{e.symbol}</span>
          </div>
          <div>
            <h2 class="el-name">{e.reading ? <Ruby text={`{${e.nameJa}|${e.reading}}`} /> : e.nameJa}</h2>
            <p class="el-en">{e.nameEn}</p>
            <p class="chip static">
              <Ruby text={cat.label} />
            </p>
          </div>
        </header>

        <dl class="facts">
          <div>
            <dt>
              <Ruby text="{原子|げんし}{番号|ばんごう}" />
            </dt>
            <dd>{e.z}</dd>
          </div>
          <div>
            <dt>
              <Ruby text="{原子量|げんしりょう}" />
            </dt>
            <dd>{e.atomicWeight}</dd>
          </div>
          <div>
            <dt>
              <Ruby text="{場所|ばしょ}" />
            </dt>
            <dd>
              <Ruby text={`${e.group ? `${e.group}{族|ぞく}・` : ''}{第|だい}${e.period}{周期|しゅうき}`} />
            </dd>
          </div>
          <div>
            <dt>
              <Ruby text="ふだんのすがた" />
            </dt>
            <dd>{e.state ? <Ruby text={STATE_LABEL[e.state]} /> : <Ruby text="わかっていない" />}</dd>
          </div>
          <div class="fact-wide">
            <dt>
              <Ruby text="{発見|はっけん}" />
            </dt>
            <dd>
              <Ruby text={discovered(e.yearDiscovered)} />
            </dd>
          </div>
        </dl>

        {e.z <= 20 && (
          <a class="btn btn-small" href={`#/atom/${e.z}`}>
            <Ruby text="{原子|げんし}のしくみを{見|み}る →" />
          </a>
        )}

        {t ? (
          <div class="story">
            {t.hazard && (
              <p class="hazard" role="note">
                <span class="hazard-mark" aria-label="きけん">
                  !
                </span>
                <Ruby text={t.hazard} />
              </p>
            )}
            <p class="use">
              <span class="label">
                <Ruby text="{身|み}のまわりでは" />
              </span>
              <Ruby text={t.use} />
            </p>
            <p class="easy">
              <Ruby text={t.easy} />
            </p>
            <button class="why" aria-expanded={deep} onClick={() => setDeep(!deep)}>
              <Ruby text="なぜ？" />
              <span class="why-caret" aria-hidden="true">
                {deep ? '▴' : '▾'}
              </span>
            </button>
            {deep && (
              <p class="deep">
                <Ruby text={t.deep} />
              </p>
            )}
            {t.status === 'draft' && <p class="draft-tag">下書き（確認中）</p>}
          </div>
        ) : (
          <p class="story empty">
            <Ruby text="この{元素|げんそ}のお{話|はなし}は、これから{書|か}くよ。" />
          </p>
        )}
      </article>
    </div>
  );
}
