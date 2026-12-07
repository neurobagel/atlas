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

// Darkens a #RRGGBB colour by the given fraction (0.15 = 15% darker)
export function darken(hex: string, amount: number) {
  const channel = (start: number) =>
    Math.round(parseInt(hex.slice(start, start + 2), 16) * (1 - amount))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}
