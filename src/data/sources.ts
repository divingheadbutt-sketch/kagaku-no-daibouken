// Where the app's data comes from. Shown on the 出典 page; SOURCES.md has the same list with file names.
export interface Source {
  what: string;
  from: string;
  url: string | null;
  note?: string;
}

export const SOURCES: Source[] = [
  {
    what: '{元素|げんそ}の{数字|すうじ}（{原子量|げんしりょう}・{電子|でんし}の{並|なら}び・{電気陰性度|でんきいんせいど}・{溶|と}ける{温度|おんど}・{発見|はっけん}{年|ねん}など）と{分類|ぶんるい}',
    from: 'PubChem Periodic Table（アメリカ{国立|こくりつ}{生物|せいぶつ}{工学|こうがく}{情報|じょうほう}センター NCBI）',
    url: 'https://pubchem.ncbi.nlm.nih.gov/periodic-table/',
    note: '2026{年|ねん}12{月|がつ}20{日|か}に{取|と}りこみ',
  },
  {
    what: '{元素|げんそ}の{日本語|にほんご}の{名前|なまえ}と{読|よ}み',
    from: '{日本|にほん}{化学会|かがくかい}の{元素名|げんそめい}の{表記|ひょうき}（113〜118{番|ばん}は IUPAC が2016{年|ねん}に{決|き}めた{名前|なまえ}）',
    url: 'https://www.chemistry.or.jp/',
  },
  {
    what: '{原子|げんし}のしくみの{中性子|ちゅうせいし}の{数|かず}（1〜20{番|ばん}）',
    from: 'IUPAC {同位体|どういたい}{存在度|そんざいど}・{原子量|げんしりょう}{委員会|いいんかい}（CIAAW）',
    url: 'https://www.ciaaw.org/',
    note: '{自然|しぜん}の{中|なか}でいちばん{多|おお}い{種類|しゅるい}の{原子|げんし}の{値|あたい}',
  },
  {
    what: '{分子|ぶんし}の{原子|げんし}のつながりと{立体|りったい}の{形|かたち}',
    from: 'PubChem Compound（NCBI）',
    url: 'https://pubchem.ncbi.nlm.nih.gov/',
    note: '{図鑑|ずかん}にない{分子|ぶんし}の3Dの{形|かたち}は、{電子|でんし}のペアが{反発|はんぱつ}する{考|かんが}え{方|かた}で{並|なら}べた「おおよその{目安|めやす}」',
  },
  {
    what: '{分子|ぶんし}の{結合角|けつごうかく}',
    from: '{教科書|きょうかしょ}と NIST CCCBDB の{実験|じっけん}{値|ち}',
    url: 'https://cccbdb.nist.gov/',
  },
  {
    what: '{説明文|せつめいぶん}・クエストのヒント・「わかったこと」',
    from: 'このアプリのために{書|か}いた{文章|ぶんしょう}',
    url: null,
    note: '「{下書|したが}き」とあるものは、まだ{確認|かくにん}している{途中|とちゅう}',
  },
];
