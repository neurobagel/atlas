// EXPERIMENT: the sites the regional-panels design shows. One site per node plus one per
// onboarding site (24 in all). Onboarding sites are never counted as nodes.
import { COMMUNITIES, NODES } from './constants';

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

// Kinds of the Neurobagel-community nodes that are not platforms
const INSTITUTE_NODES = new Set(['obi']);

export function getNodeSites(): Site[] {
  const nodeSites: Site[] = NODES.map((node) => ({
    id: node.id,
    name: node.name,
    // TODO(confirm): TOSI Neuro is treated as a platform
    kind:
      node.communityId === 'neurobagel' && !INSTITUTE_NODES.has(node.id) ? 'platform' : 'institute',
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
