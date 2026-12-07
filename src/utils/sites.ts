// EXPERIMENT: a flat list of "sites" for the design demos, built only from constants.ts.
import { COMMUNITIES, NODES } from './constants';
import type { CommunityNode } from './types';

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

// "ANC (Austrian NeuroCloud)" -> "ANC"; the long name stays on the community cards
const shortName = (name: string) => name.split(' (')[0];

function nodeKind(node: CommunityNode): SiteKind {
  if (node.communityId !== 'neurobagel') return 'institute';
  if (node.id === 'obi') return 'institute';
  // TODO(confirm): TOSI Neuro is a platform
  return 'platform';
}

function nodeToSite(node: CommunityNode): Site {
  return {
    id: node.id,
    name: shortName(node.name),
    kind: nodeKind(node),
    status: 'active',
    communityId: node.communityId,
    city: node.city,
    country: node.country,
    lat: node.lat,
    lng: node.lng,
  };
}

function onboardingSites(): Site[] {
  return COMMUNITIES.flatMap((community) =>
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
}

// One site per node plus one per onboarding site (24). Onboarding sites are not nodes.
export function getNodeSites(): Site[] {
  return [...NODES.map(nodeToSite), ...onboardingSites()];
}

// One site per participant (20): each Neurobagel-community node, and every other community as a
// single consortium site at its first node (or at its onboarding site).
export function getCalloutSites(): Site[] {
  const neurobagelNodes = NODES.filter((node) => node.communityId === 'neurobagel').map(nodeToSite);
  const otherActive = COMMUNITIES.filter(
    (community) => community.status === 'active' && community.id !== 'neurobagel'
  ).flatMap((community) => {
    const first = NODES.find((node) => node.communityId === community.id);
    return first
      ? [
          {
            id: community.id,
            name: community.name,
            kind: 'consortium' as const,
            status: 'active' as const,
            communityId: community.id,
            city: first.city,
            country: first.country,
            lat: first.lat,
            lng: first.lng,
          },
        ]
      : [];
  });
  return [...neurobagelNodes, ...otherActive, ...onboardingSites()];
}
