// EXPERIMENT: shared map helpers for the SVG (d3-geo) designs.
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import type { GeoPermissibleObjects } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import worldData from 'world-atlas/countries-110m.json';
import type { Site } from './sites';

export const MAP_WIDTH = 1200;
export const MAP_HEIGHT = 580;

const topology = worldData as unknown as Topology<{
  countries: GeometryCollection<{ name: string }>;
}>;
const allCountries = feature(topology, topology.objects.countries).features;

// Antarctica is cropped out so the map is not squashed
export const COUNTRIES = allCountries.filter(
  (country) => country.properties?.name !== 'Antarctica'
);

const land: GeoPermissibleObjects = { type: 'FeatureCollection', features: COUNTRIES };

export const projection = geoNaturalEarth1().fitExtent(
  [
    [20, 20],
    [MAP_WIDTH - 20, MAP_HEIGHT - 10],
  ],
  land
);
const pathGenerator = geoPath(projection);

export const countryPath = (country: (typeof COUNTRIES)[number]) => pathGenerator(country) ?? '';

// Our names differ from world-atlas for these two
const ATLAS_NAMES: Record<string, string> = {
  USA: 'United States of America',
  UK: 'United Kingdom',
};
export const atlasName = (country: string) => ATLAS_NAMES[country] ?? country;

export const siteCountries = (sites: Site[]) =>
  new Set(sites.map((site) => atlasName(site.country)));

export function project(site: Pick<Site, 'lat' | 'lng'>): [number, number] {
  return projection([site.lng, site.lat]) ?? [0, 0];
}
