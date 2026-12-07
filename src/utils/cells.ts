import { avatarColor } from './colors';
import { COMMUNITIES, COMMUNITY_STATS, NODES } from './constants';
import type { CommunityNode, CommunityStatus } from './types';

// EXPERIMENT: the data behind the community-cell arena. Everything comes from the constants.
export interface Cell {
  id: string;
  name: string;
  fullName?: string;
  logoUrl?: string;
  status: CommunityStatus;
  color: string;
  // Only active communities have stats
  subjects?: number;
  datasets?: number;
  nodes: CommunityNode[];
  // Onboarding communities only
  site?: { city: string; country: string };
}

export const CELLS: Cell[] = COMMUNITIES.map((community) => {
  const stats = COMMUNITY_STATS[community.id];
  return {
    id: community.id,
    name: community.name,
    fullName: community.fullName,
    logoUrl: community.logoUrl,
    status: community.status,
    color: avatarColor(community.id),
    subjects: stats?.subjects,
    datasets: stats?.datasets,
    nodes: NODES.filter((node) => node.communityId === community.id),
    site: community.status === 'onboarding' ? community.onboardingSite : undefined,
  };
});

// Cell area is proportional to subjects, so the radius goes with the square root. Communities
// that would come out smaller than minRadius are drawn at minRadius, and the key says so.
export function cellRadius(subjects: number, k: number, minRadius: number) {
  return Math.max(minRadius, k * Math.sqrt(subjects));
}

export interface ArenaStats {
  subjects: number;
  datasets: number;
  communities: number;
  live: number;
  joining: number;
  nodes: number;
  // Reach, not node countries: includes the onboarding sites
  countriesReached: number;
}

export function getArenaStats(): ArenaStats {
  const stats = Object.values(COMMUNITY_STATS);
  const onboardingCountries = CELLS.flatMap((cell) => (cell.site ? [cell.site.country] : []));
  return {
    subjects: stats.reduce((total, { subjects }) => total + (subjects ?? 0), 0),
    datasets: stats.reduce((total, { datasets }) => total + (datasets ?? 0), 0),
    communities: CELLS.length,
    live: CELLS.filter((cell) => cell.status === 'active').length,
    joining: CELLS.filter((cell) => cell.status === 'onboarding').length,
    nodes: NODES.length,
    countriesReached: new Set([...NODES.map((node) => node.country), ...onboardingCountries]).size,
  };
}
