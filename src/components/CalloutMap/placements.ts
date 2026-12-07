// EXPERIMENT: hand-tuned card positions, in viewBox units (1200 x 580). The cards sit on the map,
// in empty ocean or over quiet land, close to their sites. `side` is the card edge the leader line
// leaves from; `via` bends the line: the x of the vertical run for left/right sides, or the y of
// the horizontal run for top/bottom sides.
export type CardSide = 'top' | 'bottom' | 'left' | 'right';

export interface Placement {
  siteId: string;
  x: number;
  y: number;
  side: CardSide;
  via?: number;
}

export const CARD_W = 140;
export const CARD_H = 40;

const EAST_X = 850; // the column over Russia and Central Asia

export const PLACEMENTS: Placement[] = [
  // Pacific, just off the US west coast
  { siteId: 'openneuro', x: 70, y: 186, side: 'right' },
  { siteId: 'nemar', x: 70, y: 234, side: 'right' },
  // Over northern Canada, Hudson Bay and Greenland, above Toronto and Montreal
  { siteId: 'obi', x: 190, y: 40, side: 'left', via: 175 },
  { siteId: 'scand', x: 190, y: 96, side: 'bottom' },
  { siteId: 'tosi-neuro', x: 338, y: 96, side: 'bottom' },
  { siteId: 'asmq', x: 338, y: 40, side: 'right', via: 500 },
  // Gulf of Mexico and Caribbean
  { siteId: 'indi', x: 245, y: 252, side: 'top' },
  { siteId: 'enigma-addiction', x: 350, y: 306, side: 'top' },
  // North Atlantic, west of Europe
  { siteId: 'eegmanylabs', x: 430, y: 170, side: 'top', via: 136 },
  { siteId: 'shanoir', x: 430, y: 216, side: 'right' },
  // Over the Sahara and the Mediterranean
  { siteId: 'ebrains', x: 500, y: 300, side: 'top' },
  { siteId: 'anc', x: 648, y: 300, side: 'top' },
  // Over Russia and Central Asia. Lines further down use bends further left so none cross.
  { siteId: 'publicneuro', x: EAST_X, y: 36, side: 'left', via: 800 },
  { siteId: 'npc', x: EAST_X, y: 92, side: 'left', via: 806 },
  { siteId: 'enigma-pd', x: EAST_X, y: 148, side: 'left', via: 830 },
  { siteId: 'enigma-tremor', x: EAST_X, y: 204, side: 'left', via: 824 },
  { siteId: 'nichy', x: EAST_X, y: 260, side: 'left', via: 818 },
  { siteId: 'trr379', x: EAST_X, y: 316, side: 'left', via: 812 },
  // Inside Australia's west, near their cities
  { siteId: 'neuro-ad', x: 930, y: 420, side: 'right' },
  { siteId: 'mnd-network', x: 926, y: 476, side: 'top' },
];
