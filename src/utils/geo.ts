import { geoEqualEarth, geoPath } from 'd3-geo';
import type { GeoPermissibleObjects } from 'd3-geo';
import type { FeatureCollection, Geometry } from 'geojson';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import countries110m from 'world-atlas/countries-110m.json';

export const MAP_WIDTH = 1200;
export const MAP_HEIGHT = 600;

const topology = countries110m as unknown as Topology;
const countries = feature(
  topology,
  topology.objects.countries as GeometryCollection<{ name: string }>
) as FeatureCollection<Geometry, { name: string }>;

// Antarctica is left out so the world fills the frame
const land = {
  ...countries,
  features: countries.features.filter(({ properties }) => properties.name !== 'Antarctica'),
};

export const projection = geoEqualEarth().fitExtent(
  [
    [8, 8],
    [MAP_WIDTH - 8, MAP_HEIGHT - 8],
  ],
  land
);

export interface Dot {
  x: number;
  y: number;
  highlighted: boolean;
}

/**
 * Samples a regular grid over the world and keeps the points that fall on land.
 *
 * @remarks
 * The land (and, separately, the highlighted countries) are drawn into offscreen canvases and the
 * pixel alpha is read at each grid point. This is much faster than `geoContains` per point.
 *
 * @param spacing - Distance between grid points, in viewBox units
 * @param highlightedCountries - world-atlas names of the countries whose dots are highlighted
 */
export function getDotGrid(spacing: number, highlightedCountries: Set<string>): Dot[] {
  const draw = (features: typeof land.features) => {
    const canvas = document.createElement('canvas');
    canvas.width = MAP_WIDTH;
    canvas.height = MAP_HEIGHT;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      return null;
    }
    context.fillStyle = '#000';
    context.beginPath();
    geoPath(projection, context)({ type: 'FeatureCollection', features } as GeoPermissibleObjects);
    context.fill();
    return context;
  };
  const landContext = draw(land.features);
  const highlightContext = draw(
    land.features.filter(({ properties }) => highlightedCountries.has(properties.name))
  );
  if (!landContext || !highlightContext) {
    return [];
  }

  const isOn = (context: CanvasRenderingContext2D, x: number, y: number) =>
    context.getImageData(x, y, 1, 1).data[3] > 127;
  const dots: Dot[] = [];
  for (let y = spacing / 2; y < MAP_HEIGHT; y += spacing) {
    // Offset every other row by half a step, so the grid reads as a hex-ish dot matrix
    const rowShift = Math.round(y / spacing) % 2 === 0 ? 0 : spacing / 2;
    for (let x = spacing / 2 + rowShift; x < MAP_WIDTH; x += spacing) {
      if (isOn(landContext, x, y)) {
        dots.push({ x, y, highlighted: isOn(highlightContext, x, y) });
      }
    }
  }
  return dots;
}
