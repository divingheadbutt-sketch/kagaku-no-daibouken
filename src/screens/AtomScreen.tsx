import { useEffect } from 'preact/hooks';
import raw from '../data/elements.json';
import { markSeen } from '../lib/store';
import type { Element } from '../data/types';
import { CATEGORIES } from '../data/categories';
import { hands, ionTendency, neutrons, outerShell } from '../lib/chem/atom';
import { kitColor } from '../lib/chem/colors';
import { BohrModel } from '../components/BohrModel';
import { KitBall } from '../components/KitBall';
import { Ruby } from '../components/Ruby';

const elements = raw as Element[];
const PICKABLE = elements.filter((e) => e.z <= 20);
const PICKER_COLS = [1, 2, 13, 14, 15, 16, 17, 18];

const name = (e: Element) => (e.reading ? `{${e.nameJa}|${e.reading}}` : e.nameJa);

function handsLine(e: Element): { lead: string; result: string; holes: number } {
  const h = hands(e);
  const o = outerShell(e);
  if (h.kind === 'noble')
    return { lead: `${o.name}{殻|かく}はもう{満員|まんいん}。`, result: '{手|て}は0{本|ほん}', holes: 0 };
  if (h.kind === 'metal')
    return {
      lead: '{金属|きんぞく}は{電子|でんし}を{手放|てばな}しやすく、{手|て}をつないで{分子|ぶんし}はつくらない。',
      result: '{手|て}はなし',
      holes: 0,
    };
  if (e.symbol === 'H')
    return { lead: 'K{殻|かく}は2{個|こ}で{満員|まんいん}。あと1{個|こ}。', result: '{手|て}は1{本|ほん}', holes: 1 };
  if (o.count < 4)
    return {
      lead: `${o.count}{個|こ}の{電子|でんし}をそれぞれ{出|だ}し{合|あ}う。`,
      result: `{手|て}は${h.count}{本|ほん}`,
      holes: h.count,
    };
  return {
    lead: `{満員|まんいん}の8{個|こ}まであと${h.count}{個|こ}。`,
    result: `{手|て}は${h.count}{本|ほん}`,
    holes: h.count,
  };
}

function ionLine(e: Element): string {
  const t = ionTendency(e);
  switch (t.kind) {
    case 'lose':
      return `{電子|でんし}を${t.n}{個|こ}{手放|てばな}して、＋のイオン ${t.ion} になりやすい`;
    case 'gain':
      return `{電子|でんし}を${t.n}{個|こ}{受|う}け{取|と}って、－のイオン ${t.ion} になりやすい`;
    case 'noble':
      return '{満員|まんいん}で{安定|あんてい}しているので、イオンにならない';
    case 'hard':
      return 'イオンにはなりにくい';
  }
}

export function AtomScreen({ z }: { z: number }) {
  const e = PICKABLE.find((x) => x.z === z) ?? PICKABLE[7];
  const o = outerShell(e);
  const hl = handsLine(e);
  const nN = neutrons(e);
  useEffect(() => markSeen('atoms', e.z), [e.z]);

  return (
    <section class="atom-screen">
      <div class="atom-left">
        <h1 class="screen-title">
          <Ruby text="{原子|げんし}のしくみ" />
        </h1>
        <div class="mini-table" role="group" aria-label="元素をえらぶ">
          {PICKABLE.map((x) => (
            <a
              key={x.z}
              href={`#/atom/${x.z}`}
              class="mini-tile"
              aria-current={x.z === e.z ? 'true' : undefined}
              aria-label={`${x.z} ${x.nameJa}`}
              style={{
                gridRow: x.period,
                gridColumn: PICKER_COLS.indexOf(x.group!) + 1,
                '--tile': CATEGORIES[x.category].color,
              }}
            >
              <span class="mini-z">{x.z}</span>
              <span class="mini-sym">{x.symbol}</span>
            </a>
          ))}
        </div>

        <div class="chain" aria-live="polite">
          <h2 class="atom-name">
            <Ruby text={name(e)} />
            <span class="atom-sym">{e.symbol}</span>
          </h2>
          <ul class="counts">
            <li>
              <span class="dot proton" />
              <Ruby text="{陽子|ようし}" /> <b>{e.z}</b>
            </li>
            <li>
              <span class="dot neutron" />
              <Ruby text="{中性子|ちゅうせいし}" /> <b>{nN ?? '—'}</b>
            </li>
            <li>
              <span class="dot electron" />
              <Ruby text="{電子|でんし}" /> <b>{e.z}</b>
            </li>
          </ul>

          <ol class="steps">
            <li>
              <Ruby text={`いちばん{外側|そとがわ}（${o.name}{殻|かく}）の{電子|でんし}`} />
              <b class="step-value">
                <Ruby text={`${o.count}{個|こ}`} />
              </b>
            </li>
            <li class="step-hands">
              <KitBall symbol={e.symbol} color={kitColor(e)} holes={hl.holes} size={84} />
              <div>
                <Ruby text={hl.lead} />
                <b class="step-value">
                  <Ruby text={hl.result} />
                </b>
              </div>
            </li>
            <li>
              <Ruby text={ionLine(e)} />
            </li>
          </ol>

          {e.shells.length >= 4 && (
            <p class="note">
              <Ruby text="M{殻|かく}には{本当|ほんとう}は18{個|こ}まで{入|はい}れるけれど、8{個|こ}になると{次|つぎ}のN{殻|かく}に{入|はい}りはじめる。くわしいわけは{高校|こうこう}で{習|なら}うよ。" />
            </p>
          )}
          {nN !== null && e.z > 1 && (
            <p class="note">
              <Ruby text="{中性子|ちゅうせいし}の{数|かず}は、{自然|しぜん}にいちばん{多|おお}い{種類|しゅるい}の{原子|げんし}のもの。" />
            </p>
          )}
        </div>
      </div>

      <div class="atom-right">
        <BohrModel element={e} />
        <p class="legend-note small">
          <span class="dot proton" />
          <Ruby text="{陽子|ようし}（＋）" />
          <span class="dot neutron" />
          <Ruby text="{中性子|ちゅうせいし}" />
          <span class="dot electron" />
          <Ruby text="{電子|でんし}（－）" />
          <span class="dot electron-outer" />
          <Ruby text="いちばん{外側|そとがわ}の{電子|でんし}" />
        </p>
      </div>
    </section>
  );
}
