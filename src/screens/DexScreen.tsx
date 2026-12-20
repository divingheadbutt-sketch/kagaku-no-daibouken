import { useEffect, useMemo, useState } from 'preact/hooks';
import { MoleculeThumb } from '../components/MoleculeThumb';
import { MoleculeViewer } from '../components/MoleculeViewer';
import { Ruby } from '../components/Ruby';
import { dex, NOT_BUILDABLE_TEXT, prettyFormula, type DexMolecule } from '../lib/chem/dex';
import { embed3d } from '../lib/chem/embed';
import { markSeen, removeCustom, useSave, type CustomMolecule } from '../lib/store';

const isOpen = (m: DexMolecule, found: Record<string, string>) => !m.buildable || Boolean(found[m.id]);

export function DexScreen({ openId }: { openId: string | null }) {
  const save = useSave();
  const buildable = dex.filter((m) => m.buildable);
  const foundCount = buildable.filter((m) => save.discovered[m.id]).length;
  const open = openId ? dex.find((m) => m.id === openId) ?? null : null;

  return (
    <section class="dex-screen">
      <header class="dex-head">
        <h1 class="screen-title">
          <Ruby text="{分子|ぶんし}ずかん" />
        </h1>
        <p class="dex-count">
          <Ruby text="{見|み}つけた{分子|ぶんし}" />
          <b>
            {foundCount}
            <span> / {buildable.length}</span>
          </b>
        </p>
      </header>

      <ul class="dex-grid">
        {dex.map((m) => {
          const shown = isOpen(m, save.discovered);
          return (
            <li key={m.id}>
              <a class="dex-card" href={`#/dex/${m.id}`} data-found={shown} aria-label={shown ? m.id : 'まだ見つけていない分子'}>
                <MoleculeThumb atoms={m.atoms} bonds={m.bonds} hidden={!shown} />
                <span class="dex-name">{shown ? <Ruby text={m.name} /> : '？？？'}</span>
                <span class="dex-formula">{prettyFormula(m.formula)}</span>
                {!m.buildable && (
                  <span class="dex-tag">
                    <Ruby text="{知識|ちしき}カード" />
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ul>

      <CustomList customs={save.customs} />

      {open && <DexDetail m={open} found={isOpen(open, save.discovered)} />}
    </section>
  );
}

function CustomList({ customs }: { customs: CustomMolecule[] }) {
  if (customs.length === 0) return null;
  return (
    <section class="customs">
      <h2 class="section-title">
        <Ruby text="まだ{図鑑|ずかん}にない{分子|ぶんし}" />
      </h2>
      <p class="note">
        <Ruby text="ラボで{作|つく}って{保存|ほぞん}した{分子|ぶんし}。{手|て}の{数|かず}は{合|あ}っているけれど、{本当|ほんとう}にある{分子|ぶんし}かどうかはまだわからない。" />
      </p>
      <ul class="dex-grid">
        {customs.map((c) => (
          <CustomCard key={c.key} c={c} />
        ))}
      </ul>
    </section>
  );
}

function CustomCard({ c }: { c: CustomMolecule }) {
  const atoms = useMemo(() => {
    const pts = embed3d(c);
    return pts.map((p) => ({ ...p, symbol: c.atoms.find((a) => a.id === p.id)!.symbol }));
  }, [c.key]);
  return (
    <li>
      <div class="dex-card" data-found="true">
        <MoleculeThumb atoms={atoms} bonds={c.bonds} />
        <span class="dex-formula big">{prettyFormula(c.formula)}</span>
        <button class="link-btn" onClick={() => removeCustom(c.key)}>
          <Ruby text="けす" />
        </button>
      </div>
    </li>
  );
}

function DexDetail({ m, found }: { m: DexMolecule; found: boolean }) {
  const [deep, setDeep] = useState(false);
  const close = () => (location.hash = '#/dex');
  useEffect(() => {
    if (found) markSeen('actions', 'view-3d');
  }, [found, m.id]);
  return (
    <div class="sheet-layer">
      <div class="scrim" onClick={close} />
      <article class="sheet sheet-wide" role="dialog" aria-modal="true" aria-label={found ? m.id : 'まだ見つけていない分子'}>
        <div class="sheet-top">
          <button class="icon-btn close" onClick={close} aria-label="とじる">
            ×
          </button>
        </div>
        {found ? (
          <>
            <h2 class="el-name">
              <Ruby text={m.name} />
              <span class="detail-formula">{prettyFormula(m.formula)}</span>
            </h2>
            <MoleculeViewer atoms={m.atoms} bonds={m.bonds} label={m.id} />
            {(m.shape || m.angle) && (
              <p class="shape-line">
                {m.shape && <Ruby text={m.shape} />}
                {m.angle && (
                  <span>
                    <Ruby text={`${m.angle.atoms.join('−')} の{角度|かくど}`} /> <b>{m.angle.deg}°</b>
                  </span>
                )}
              </p>
            )}
            <div class="story">
              {m.text.hazard && (
                <p class="hazard" role="note">
                  <span class="hazard-mark" aria-label="きけん">
                    !
                  </span>
                  <Ruby text={m.text.hazard} />
                </p>
              )}
              {!m.buildable && m.reason && (
                <p class="not-buildable">
                  <Ruby text={`ラボでは{作|つく}れない{分子|ぶんし}：${NOT_BUILDABLE_TEXT[m.reason]}`} />
                </p>
              )}
              <p class="easy">
                <Ruby text={m.text.easy} />
              </p>
              <button class="why" aria-expanded={deep} onClick={() => setDeep(!deep)}>
                <Ruby text="なぜ？" />
                <span class="why-caret" aria-hidden="true">
                  {deep ? '▴' : '▾'}
                </span>
              </button>
              {deep && (
                <p class="deep">
                  <Ruby text={m.text.deep} />
                </p>
              )}
              <p class="source">
                <Ruby text="{形|かたち}のデータ：" />
                <a href={`https://pubchem.ncbi.nlm.nih.gov/compound/${m.cid}`} target="_blank" rel="noopener">
                  PubChem {m.cid}
                </a>
                {m.angle && <Ruby text="・{角度|かくど}：NIST CCCBDB（{実験値|じっけんち}）" />}
              </p>
            </div>
          </>
        ) : (
          <div class="unfound">
            <h2 class="el-name">？？？</h2>
            <p>
              <Ruby text="まだ{見|み}つけていない{分子|ぶんし}。ヒント：この{原子|げんし}でできている。" />
            </p>
            <p class="unfound-formula">{prettyFormula(m.formula)}</p>
            <a class="btn" href="#/lab">
              <Ruby text="ラボで{作|つく}ってみる" />
            </a>
          </div>
        )}
      </article>
    </div>
  );
}
