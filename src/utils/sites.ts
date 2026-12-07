import { COMMUNITIES, NODES } from '~/utils/constants';

// EXPERIMENT: the "site" view of the data used by the design experiments. A site is one point on
// the map: a federated node, or the place where an onboarding community is setting up its first
// node. Onboarding sites are never counted as nodes.
export type SiteKind = 'platform' | 'consortium' | 'institute';

export interface Site {
  id: string;
  name: string;
  kind: SiteKind;
  status: 'active' | 'onboarding';
  communityId: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
}

// Neurobagel-community nodes are platforms, except OBI, which is an institute
const INSTITUTE_NEUROBAGEL_NODES = new Set(['obi']);

// Country names in our data differ from world-atlas in these two cases
const ATLAS_COUNTRY_NAMES: Record<string, string> = {
  USA: 'United States of America',
  UK: 'United Kingdom',
};

export function toAtlasCountryName(country: string): string {
  return ATLAS_COUNTRY_NAMES[country] ?? country;
}

// One site per node plus one per onboarding site (24 in all)
export function getNodeSites(): Site[] {
  const nodeSites: Site[] = NODES.map((node) => ({
    id: node.id,
    name: node.name,
    kind:
      node.communityId === 'neurobagel' && !INSTITUTE_NEUROBAGEL_NODES.has(node.id)
        ? 'platform' // TODO(confirm): TOSI Neuro is treated as a platform
        : 'institute',
    status: 'active',
    communityId: node.communityId,
    city: node.city,
    country: node.country,
    lat: node.lat,
    lng: node.lng,
  }));
  const onboardingSites: Site[] = COMMUNITIES.flatMap((community) =>
    community.status === 'onboarding' && community.onboardingSite
      ? [
          {
            id: community.id,
            name: community.name,
            kind: 'consortium' as const,
            status: 'onboarding' as const,
            communityId: community.id,
            ...community.onboardingSite,
          },
        ]
      : []
  );
  return [...nodeSites, ...onboardingSites];
}
