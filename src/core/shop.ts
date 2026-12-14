export type ItemKind = 'theme' | 'frame' | 'sound' | 'avatar' | 'freeze';

export interface ShopItem {
  id: string;
  kind: ItemKind;
  name: string;
  price: number;
  minLevel?: number;
  /** theme: [accent, accent2, bg, bg2]; frame: css class; sound: synth wave; avatar: emoji */
  value: string | string[];
  desc?: string;
}

export const THEMES: ShopItem[] = [
  { id: 'theme:synthwave', kind: 'theme', name: 'Synthwave', price: 0, value: ['#ff4fa3', '#2ef2ff', '#0b0820', '#1a0b3d'] },
  { id: 'theme:matrix', kind: 'theme', name: 'Mainframe', price: 150, value: ['#39ff6a', '#b6ff3d', '#020a04', '#062012'] },
  { id: 'theme:vapor', kind: 'theme', name: 'Vaporwave', price: 200, value: ['#ff8ad8', '#8affef', '#1b1033', '#2d1452'] },
  { id: 'theme:ice', kind: 'theme', name: 'Cryo Lab', price: 250, value: ['#7fe3ff', '#ffffff', '#06121f', '#0c2438'] },
  { id: 'theme:solar', kind: 'theme', name: 'Solar Flare', price: 300, minLevel: 8, value: ['#ffb000', '#ff4d2e', '#170800', '#2e1004'] },
  { id: 'theme:amber', kind: 'theme', name: 'Amber Terminal', price: 300, minLevel: 12, value: ['#ffb347', '#ffd28a', '#0d0900', '#1f1500'] },
  { id: 'theme:plasma', kind: 'theme', name: 'Plasma', price: 450, minLevel: 20, value: ['#c84bff', '#4bffd2', '#0a0014', '#1c0233'] },
  { id: 'theme:gold', kind: 'theme', name: 'Golden Circuit', price: 800, minLevel: 35, value: ['#ffd75e', '#fff3c4', '#0e0b02', '#231c05'] },
];

export const FRAMES: ShopItem[] = [
  { id: 'frame:none', kind: 'frame', name: 'Classic', price: 0, value: 'frame-none' },
  { id: 'frame:neon', kind: 'frame', name: 'Neon Ring', price: 120, value: 'frame-neon' },
  { id: 'frame:pixel', kind: 'frame', name: 'Pixel Border', price: 180, value: 'frame-pixel' },
  { id: 'frame:glitch', kind: 'frame', name: 'Glitch', price: 260, minLevel: 10, value: 'frame-glitch' },
  { id: 'frame:rainbow', kind: 'frame', name: 'Spectrum', price: 400, minLevel: 18, value: 'frame-rainbow' },
  { id: 'frame:gold', kind: 'frame', name: 'Champion Gold', price: 700, minLevel: 30, value: 'frame-gold' },
];

export const SOUNDS: ShopItem[] = [
  { id: 'sound:chip', kind: 'sound', name: 'Chiptune', price: 0, value: 'square' },
  { id: 'sound:soft', kind: 'sound', name: 'Soft Synth', price: 100, value: 'sine' },
  { id: 'sound:laser', kind: 'sound', name: 'Laser Lab', price: 200, value: 'sawtooth' },
  { id: 'sound:retro', kind: 'sound', name: 'Retro Tri', price: 150, value: 'triangle' },
];

const PREMIUM_AVATARS: [string, number, number?][] = [
  ['🦄', 100], ['🐼', 100], ['🦖', 150], ['👽', 150], ['🧙', 200, 5], ['🥷', 200, 5],
  ['🧑‍🚀', 250, 10], ['🐉', 300, 15], ['🦅', 300, 15], ['👑', 600, 30], ['💎', 800, 40], ['🌌', 1000, 60],
];

export const AVATAR_ITEMS: ShopItem[] = PREMIUM_AVATARS.map(([e, price, minLevel]) => ({
  id: `avatar:${e}`,
  kind: 'avatar',
  name: e,
  price,
  minLevel,
  value: e,
}));

export const FREEZE_ITEM: ShopItem = {
  id: 'freeze',
  kind: 'freeze',
  name: 'Streak Freeze',
  price: 60,
  value: '🧊',
  desc: 'Covers one missed day so your streak survives. Hold up to 3.',
};

export const MAX_FREEZES = 3;

export const ALL_ITEMS: ShopItem[] = [...THEMES, ...FRAMES, ...SOUNDS, ...AVATAR_ITEMS];

export function itemById(id: string): ShopItem | undefined {
  return ALL_ITEMS.find((i) => i.id === id);
}
