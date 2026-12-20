import type { Category } from './types';

export interface CategoryInfo {
  label: string; // ruby markup allowed
  short: string; // one-line description for the legend sheet
  color: string;
}

export const CATEGORIES: Record<Category, CategoryInfo> = {
  alkali: { label: 'アルカリ{金属|きんぞく}', short: '1{族|ぞく}の{金属|きんぞく}。とても{反応|はんのう}しやすい', color: '#F4A98F' },
  'alkaline-earth': { label: 'アルカリ{土類|どるい}{金属|きんぞく}', short: '2{族|ぞく}の{金属|きんぞく}', color: '#F6CF8A' },
  transition: { label: '{遷移|せんい}{金属|きんぞく}', short: '3〜12{族|ぞく}。{鉄|てつ}・{銅|どう}・{金|きん}など', color: '#BCCBE0' },
  'post-transition': { label: 'その{他|ほか}の{金属|きんぞく}', short: 'アルミニウムやスズなど', color: '#A9CFC6' },
  lanthanide: { label: 'ランタノイド', short: '{性質|せいしつ}のよく{似|に}た15{種類|しゅるい}の{金属|きんぞく}', color: '#DDBEE3' },
  actinide: { label: 'アクチノイド', short: 'ウランなど。{放射線|ほうしゃせん}を{出|だ}す{金属|きんぞく}', color: '#C9AFC9' },
  metalloid: { label: '{半金属|はんきんぞく}', short: '{金属|きんぞく}と{非金属|ひきんぞく}の{中間|ちゅうかん}の{性質|せいしつ}', color: '#D3DE96' },
  nonmetal: { label: '{非金属|ひきんぞく}', short: '{生|い}きものの{体|からだ}をつくる{元素|げんそ}が{多|おお}い', color: '#93D3A6' },
  halogen: { label: 'ハロゲン', short: '17{族|ぞく}。{塩素|えんそ}など', color: '#EEDD73' },
  'noble-gas': { label: '{貴|き}ガス', short: '18{族|ぞく}。ほとんど{反応|はんのう}しない', color: '#A9CCF2' },
};

export const METAL_COLOR = '#BCC6D2';
export const NONMETAL_COLOR = '#F2D27A';

export const STATE_LABEL = {
  gas: '{気体|きたい}',
  liquid: '{液体|えきたい}',
  solid: '{固体|こたい}',
} as const;
