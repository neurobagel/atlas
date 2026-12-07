// EXPERIMENT: geo helpers for the regional panels (countries, regions, grouping by location)
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { geoBounds } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology } from 'topojson-specification';
import countries110 from 'world-atlas/countries-110m.json';
import countries50 from 'world-atlas/countries-50m.json';
import { getNodeSites } from './sites';
import type { Site } from './sites';

export type CountryFeature = Feature<Geometry, { name: string }>;
type Bbox = [west: number, south: number, east: number, north: number];

function toFeatures(topology: unknown): CountryFeature[] {
  const topo = topology as Topology;
  const collection = feature(topo, topo.objects.countries) as FeatureCollection<
    Geometry,
    { name: string }
  >;
  return collection.features.filter((country) => country.properties.name !== 'Antarctica');
}

export const WORLD_FEATURES = toFeatures(countries110);
const COUNTRIES_50M = toFeatures(countries50);

// Country names in our data versus world-atlas
const ATLAS_COUNTRY_NAMES: Record<string, string> = {
  USA: 'United States of America',
  UK: 'United Kingdom',
};
export const toAtlasCountry = (country: string) => ATLAS_COUNTRY_NAMES[country] ?? country;

export type RegionId = 'europe' | 'north-america' | 'australia';

export interface Region {
  id: RegionId;
  name: string;
  // Map extent as [west, south, east, north], tuned so the sites fill the panel with room for labels
  bbox: Bbox;
  // A tighter extent for narrow panels (phones), where the pins are numbered instead of labelled
  compactBbox: Bbox;
  contains: (site: Site) => boolean;
}

export const REGIONS: Region[] = [
  {
    id: 'europe',
    name: 'Europe',
    bbox: [-6, 47, 16, 56.2],
    compactBbox: [-3, 47, 16, 56.2],
    contains: (site) => site.lng > -30 && site.lng < 60,
  },
  {
    id: 'north-america',
    name: 'North America',
    bbox: [-125, 32, -57, 47.5],
    compactBbox: [-125, 31, -66, 48],
    contains: (site) => site.lng < -30,
  },
  {
    id: 'australia',
    name: 'Australia',
    bbox: [128, -38, 168, -22],
    compactBbox: [134, -38, 163, -24],
    contains: (site) => site.lng > 100,
  },
];

export function getRegionSites(region: Region, sites: Site[] = getNodeSites()): Site[] {
  return sites.filter(region.contains);
}

export interface SiteGroup {
  key: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  sites: Site[];
}

// Sites at identical coordinates share one pin. The key is the city, which is what the label
// placements are configured by.
export function groupSitesByLocation(sites: Site[]): SiteGroup[] {
  const groups = new Map<string, SiteGroup>();
  sites.forEach((site) => {
    const coordinates = `${site.lat},${site.lng}`;
    const group = groups.get(coordinates);
    if (group) {
      group.sites.push(site);
    } else {
      groups.set(coordinates, {
        key: site.city,
        city: site.city,
        country: site.country,
        lat: site.lat,
        lng: site.lng,
        sites: [site],
      });
    }
  });
  return [...groups.values()];
}

// The countries that have at least one site
export const SITE_COUNTRIES = new Set(getNodeSites().map((site) => toAtlasCountry(site.country)));

// Only the 50m countries that can show up in a region, so the panels stay light to draw
export function getRegionFeatures(region: Region): CountryFeature[] {
  const [west, south, east, north] = region.bbox;
  const pad = 15;
  return COUNTRIES_50M.filter((country) => {
    const [[w, s], [e, n]] = geoBounds(country);
    // Countries crossing the antimeridian (Russia, Fiji) report west > east: always keep them
    const lngOverlaps = w > e || (e >= west - pad && w <= east + pad);
    return lngOverlaps && n >= south - pad && s <= north + pad;
  });
}

export interface RegionSummary {
  sites: number;
  countries: number;
  live: number;
  onboarding: number;
}

export function summarizeSites(sites: Site[]): RegionSummary {
  return {
    sites: sites.length,
    countries: new Set(sites.map((site) => site.country)).size,
    live: sites.filter((site) => site.status === 'active').length,
    onboarding: sites.filter((site) => site.status === 'onboarding').length,
  };
}
