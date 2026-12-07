// EXPERIMENT: hand-tuned label placements, in CSS pixels relative to the pin. The label block is
// centred vertically on (pin.y + dy). Tuned for panels of about 600-800px wide; narrower panels
// number their pins instead of labelling them. Groups not listed here get the default.
export interface LabelPlacement {
  groupKey: string;
  dx: number;
  dy: number;
  anchor: 'start' | 'end';
  // Draws a short line from the pin to the label, for labels moved away from a crowded spot
  leader?: boolean;
}

export const DEFAULT_PLACEMENT = { dx: 10, dy: 0, anchor: 'start' } as const;

export const LABEL_PLACEMENTS: LabelPlacement[] = [
  // Europe
  { groupKey: 'Leeds', dx: -10, dy: 0, anchor: 'end' },
  { groupKey: 'Rennes', dx: -10, dy: 0, anchor: 'end' },
  { groupKey: 'Brussels', dx: -34, dy: 26, anchor: 'end', leader: true },
  { groupKey: 'Amsterdam', dx: -40, dy: -40, anchor: 'end', leader: true },
  { groupKey: 'Groningen', dx: 30, dy: -34, anchor: 'start', leader: true },
  { groupKey: 'Nijmegen', dx: 40, dy: 4, anchor: 'start', leader: true },
  { groupKey: 'Duesseldorf', dx: 34, dy: 30, anchor: 'start', leader: true },
  { groupKey: 'Copenhagen', dx: 10, dy: 0, anchor: 'start' },
  { groupKey: 'Salzburg', dx: 10, dy: 0, anchor: 'start' },
  // North America
  { groupKey: 'Stanford', dx: 10, dy: 0, anchor: 'start' },
  { groupKey: 'San Diego', dx: 10, dy: 0, anchor: 'start' },
  { groupKey: 'Toronto', dx: -30, dy: -20, anchor: 'end', leader: true },
  { groupKey: 'Montreal', dx: 24, dy: -36, anchor: 'start', leader: true },
  { groupKey: 'Burlington', dx: 26, dy: 10, anchor: 'start', leader: true },
  { groupKey: 'New York City', dx: 24, dy: 22, anchor: 'start', leader: true },
  // Australia
  { groupKey: 'Brisbane', dx: 10, dy: 0, anchor: 'start' },
  { groupKey: 'Sydney', dx: 10, dy: 0, anchor: 'start' },
];
