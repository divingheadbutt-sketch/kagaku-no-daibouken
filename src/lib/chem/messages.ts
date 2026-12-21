// Words for the rule engine's answers. First line = the quick, intuitive reply;
// `why` = the deeper layer opened by 「なぜ？」. Strings use {漢字|よみ} ruby markup.

import raw from '../../data/elements.json';
import type { Element } from '../../data/types';
import type { Analysis } from './graph';
import type { Refusal } from './molecule';

const elements = raw as Element[];
const bySymbol = new Map(elements.map((e) => [e.symbol, e]));

/** Element name with ruby when it is written in kanji. */
export function elName(symbol: string): string {
  const e = bySymbol.get(symbol);
  if (!e) return symbol;
  return e.reading ? `{${e.nameJa}|${e.reading}}` : e.nameJa;
}

const SHELL = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];
const outer = (symbol: string) => {
  const e = bySymbol.get(symbol)!;
  const i = e.shells.length - 1;
  return { shell: SHELL[i], count: e.shells[i] };
};

export interface Message {
  text: string;
  why: string | null;
}

export function refusalMessage(r: Refusal): Message {
  switch (r.kind) {
    case 'self':
      return { text: '{同|おな}じ{原子|げんし}どうしはつなげないよ。{別|べつ}の{原子|げんし}にのばしてみよう。', why: null };

    case 'noble': {
      const o = outer(r.symbol);
      return {
        text: `${elName(r.symbol)}の{手|て}は0{本|ほん}。だれともつながらないよ。`,
        why: `${elName(r.symbol)}のいちばん{外側|そとがわ}の${o.shell}{殻|かく}には{電子|でんし}が${o.count}{個|こ}で、もう{満員|まんいん}。{満員|まんいん}の{原子|げんし}はそれだけで{安定|あんてい}しているから、{電子|でんし}を{出|だ}し{合|あ}う{必要|ひつよう}がない。こういう{仲間|なかま}を{貴|き}ガスという。`,
      };
    }

    case 'ionic':
      return {
        text: `${elName(r.metal)}は{金属|きんぞく}。${elName(r.nonmetal)}とは{手|て}をつなぐのではなく、イオンになって{引|ひ}き{合|あ}うよ。`,
        why: `${elName(r.metal)}は{電子|でんし}を{手放|てばな}して＋のイオンに、${elName(r.nonmetal)}は{電子|でんし}を{受|う}け{取|と}って－のイオンになる。＋と－が{引|ひ}き{合|あ}うつながりを「イオン{結合|けつごう}」という。たくさんのイオンが{規則|きそく}{正|ただ}しく{並|なら}んだ{結晶|けっしょう}になるので、{食塩|しょくえん}（NaCl）のようなものは「{分子|ぶんし}」とは{呼|よ}ばない。イオンのモードはあとで{作|つく}るよ。`,
      };

    case 'metallic':
      return {
        text: `${elName(r.a)}も${elName(r.b)}も{金属|きんぞく}。{金属|きんぞく}どうしは{分子|ぶんし}をつくらないよ。`,
        why: '{金属|きんぞく}の{原子|げんし}は、いちばん{外側|そとがわ}の{電子|でんし}をみんなで{共有|きょうゆう}して、{自由|じゆう}に{動|うご}きまわる{電子|でんし}（{自由電子|じゆうでんし}）でつながっている（{金属結合|きんぞくけつごう}）。{金属|きんぞく}が{電気|でんき}を{通|とお}したり、ピカピカ{光|ひか}ったりするのはこの{電子|でんし}のおかげ。',
      };

    case 'full': {
      const o = outer(r.symbol);
      const free = r.valence - r.used;
      const text =
        free === 0
          ? `${elName(r.symbol)}の{手|て}は${hon(r.valence)}。もう{全部|ぜんぶ}つながっているよ。`
          : `${elName(r.symbol)}の{手|て}はあと${hon(free)}だけ。そんなにたくさんはつなげないよ。`;
      const why =
        r.symbol === 'H'
          ? '{水素|すいそ}の{電子|でんし}は1{個|こ}で、K{殻|かく}（{定員|ていいん}2{個|こ}）まであと1{個|こ}。だから{電子|でんし}を1{個|こ}だけ{出|だ}し{合|あ}って、{手|て}は1{本|ぽん}。'
          : `${elName(r.symbol)}のいちばん{外側|そとがわ}の${o.shell}{殻|かく}には{電子|でんし}が${o.count}{個|こ}。{満員|まんいん}の8{個|こ}まであと${8 - o.count}{個|こ}だから、{手|て}は${hon(r.valence)}。`;
      return { text, why };
    }

    case 'expanded':
      return {
        text: `${elName(r.symbol)}の{手|て}は、ふつうは${hon(r.valence)}。`,
        why: `じつは${elName(r.symbol)}は、{手|て}を{増|ふ}やしてもっとたくさんつながることもある{元素|げんそ}。どうしてそうなれるのかは、{高校|こうこう}で{習|なら}うよ。ここではふつうの${hon(r.valence)}で{組|く}み{立|た}ててみよう。`,
      };

  }
}

/** What the board needs next, or null when it is complete or empty. */
/** 「本」 read the way it is said after a number: 1ぽん, 3ぼん, 4ほん ... */
export const hon = (n: number) =>
  `${n}{本|${[1, 6, 8, 10].includes(n) ? 'ぽん' : n === 3 ? 'ぼん' : 'ほん'}}`;

export function statusMessage(a: Analysis): Message | null {
  if (a.atomCount === 0 || a.complete) return null;
  if (a.loners.length > 0) {
    return {
      text: `${elName(a.loners[0])}は、ここではほかの{原子|げんし}とつながらないよ。`,
      why: null,
    };
  }
  // separate pieces first: "add 4 more hydrogens" is wrong advice when the atoms just are not joined yet
  if (a.pieces > 1) {
    return {
      text:
        a.bondCount === 0
          ? 'まだどの{原子|げんし}もつながっていないね。{原子|げんし}を{別|べつ}の{原子|げんし}に{近|ちか}づけると、{手|て}がつながるよ。'
          : `ばらばらのかたまりが${a.pieces}つあるよ。{原子|げんし}を{近|ちか}づけて、1つにつなげてみよう。`,
      why: null,
    };
  }
  if (a.totalFree > 0) {
    const first = a.open[0];
    const hands =
      a.open.length === 1
        ? `${elName(first.symbol)}の{手|て}があと${hon(first.free)}あいているね。`
        : `あいている{手|て}が、あわせて${hon(a.totalFree)}あるね。`;
    if (a.upgradable.length > 0) {
      const next = a.upgradable[0].order === 1 ? '{二重結合|にじゅうけつごう}' : '{三重結合|さんじゅうけつごう}';
      return {
        text: `${hands}{光|ひか}っている{線|せん}をタップすると、${next}にできるよ。{水素|すいそ}などをつなげてもいいね。`,
        why:
          'となりどうしの{原子|げんし}は、{手|て}を1{本|ぽん}ずつではなく、2{本|ほん}ずつ{出|だ}し{合|あ}ってつながることもできる。これが{二重結合|にじゅうけつごう}。3{本|ぼん}ずつなら{三重結合|さんじゅうけつごう}。{線|せん}の{数|かず}が、つないでいる{手|て}の{数|かず}。{二酸化炭素|にさんかたんそ}は、{炭素|たんそ}の4{本|ほん}の{手|て}を2つの{酸素|さんそ}が2{本|ほん}ずつ{使|つか}っている。',
      };
    }
    return { text: `${hands}たとえば{水素|すいそ}があと${a.totalFree}つ{要|い}るね。`, why: null };
  }
  return null;
}
