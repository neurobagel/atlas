const AVATAR_COLORS = [
  '#D9748D',
  '#4F7CAC',
  '#5B9A8B',
  '#C08A3E',
  '#7A6BB0',
  '#B35C44',
  '#5E8C3A',
  '#9B5A8E',
  '#5A6B7B',
];

// Picks a stable colour per community so the fallback avatar doesn't change between renders.
// Multiplying by 31 makes each character's position count, so similar ids spread out.
export function avatarColor(id: string) {
  const hash = [...id].reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) >>> 0, 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

// Moves a hex colour towards white (amount > 0) or black (amount < 0); amount is -1..1
export function shade(hex: string, amount: number) {
  const target = amount < 0 ? 0 : 255;
  const t = Math.abs(amount);
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mixed = channels.map((c) => Math.round(c + (target - c) * t));
  return `#${mixed.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}
