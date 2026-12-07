// EXPERIMENT: hand-tuned card positions, in viewBox units (1200 x 580). Placed by eye in empty
// ocean near each region, never over a pin or another card. `side` is the card edge the leader line
// leaves from; `via` bends the line: the x of the vertical run for left/right sides, or the y of
// the horizontal corridor for top/bottom sides.
export type CardSide = 'top' | 'bottom' | 'left' | 'right';

export interface Placement {
  siteId: string;
  x: number;
  y: number;
  side: CardSide;
  via?: number;
}

export const CARD_W = 124;
export const CARD_H = 38;

const ROW_Y = 8; // the cards along the top
const COL_X = 452; // the Atlantic column
const colY = (index: number) => 84 + index * 48;
const STACK_X = 1048; // east of Europe

export const PLACEMENTS: Placement[] = [
  // Pacific, west of the US
  { siteId: 'openneuro', x: 28, y: 151, side: 'right' },
  { siteId: 'nemar', x: 28, y: 234, side: 'right' },
  // Along the top, north of North America
  { siteId: 'obi', x: 150, y: ROW_Y, side: 'bottom', via: 64 },
  { siteId: 'scand', x: 282, y: ROW_Y, side: 'bottom', via: 56 },
  { siteId: 'tosi-neuro', x: 414, y: ROW_Y, side: 'bottom', via: 60 },
  { siteId: 'asmq', x: 546, y: ROW_Y, side: 'bottom', via: 68 },
  // North Atlantic column, between the two continents
  { siteId: 'eegmanylabs', x: COL_X, y: colY(0), side: 'right' },
  { siteId: 'enigma-addiction', x: COL_X, y: colY(1), side: 'left' },
  { siteId: 'indi', x: COL_X, y: colY(2), side: 'left' },
  { siteId: 'shanoir', x: COL_X, y: colY(3), side: 'right' },
  { siteId: 'ebrains', x: COL_X, y: colY(4), side: 'right' },
  // Along the top, above Europe. Farther cards go to the pins farther east so lines never cross.
  { siteId: 'enigma-pd', x: 690, y: ROW_Y, side: 'bottom', via: 58 },
  { siteId: 'npc', x: 822, y: ROW_Y, side: 'bottom', via: 66 },
  { siteId: 'publicneuro', x: 954, y: ROW_Y, side: 'bottom', via: 74 },
  // East of Europe, over Russia and Central Asia
  { siteId: 'enigma-tremor', x: STACK_X, y: 134, side: 'left', via: 1030 },
  { siteId: 'nichy', x: STACK_X, y: 180, side: 'left', via: 1030 },
  { siteId: 'trr379', x: STACK_X, y: 226, side: 'left', via: 1020 },
  { siteId: 'anc', x: STACK_X, y: 272, side: 'left', via: 1010 },
  // East of Australia, in the Pacific
  { siteId: 'neuro-ad', x: 1060, y: 370, side: 'bottom' },
  { siteId: 'mnd-network', x: 1060, y: 500, side: 'top' },
];
