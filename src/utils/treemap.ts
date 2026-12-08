import { hierarchy, treemap, treemapSquarify, type HierarchyRectangularNode } from 'd3-hierarchy';
import { COMMUNITIES, COMMUNITY_STATS, NODES } from './constants';

// EXPERIMENT: network treemap helpers (design 5)

export type SizeMode = 'sites' | 'subjects';

export const JOINING_ID = 'joining-now';
export const HEADER_HEIGHT = 22;
// The "Joining now" group has no subject counts, so in subjects mode it gets a fixed small share
const JOINING_SHARE = 0.04;

export interface TileData {
  id: string;
  name: string;
  city: string;
  country: string;
  communityId: string;
  status: 'active' | 'onboarding';
}

export interface GroupData {
  id: string;
  name: string;
  communityId: string | null;
  status: 'active' | 'onboarding';
  subjects?: number;
  datasets?: number;
  tiles: TileData[];
}

interface TreeNode {
  group?: GroupData;
  tile?: TileData;
  value?: number;
  children?: TreeNode[];
}

export interface LaidOutRect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface LaidOutTile extends LaidOutRect {
  tile: TileData;
  group: GroupData;
}
export interface LaidOutGroup extends LaidOutRect {
  group: GroupData;
}
export interface TreemapLayout {
  groups: LaidOutGroup[];
  tiles: LaidOutTile[];
}

export function buildGroups(): GroupData[] {
  const live: GroupData[] = COMMUNITIES.filter((c) => c.status === 'active').map((community) => ({
    id: community.id,
    name: community.name,
    communityId: community.id,
    status: 'active',
    subjects: COMMUNITY_STATS[community.id]?.subjects,
    datasets: COMMUNITY_STATS[community.id]?.datasets,
    tiles: NODES.filter((node) => node.communityId === community.id).map((node) => ({
      id: node.id,
      name: node.name,
      city: node.city,
      country: node.country,
      communityId: community.id,
      status: 'active',
    })),
  }));
  // Onboarding sites are not nodes: one tile per onboarding community, in its own group
  const joining: GroupData = {
    id: JOINING_ID,
    name: 'Joining now',
    communityId: null,
    status: 'onboarding',
    tiles: COMMUNITIES.flatMap((community) =>
      community.status === 'onboarding' && community.onboardingSite
        ? [
            {
              id: community.id,
              name: community.name,
              city: community.onboardingSite.city,
              country: community.onboardingSite.country,
              communityId: community.id,
              status: 'onboarding' as const,
            },
          ]
        : []
    ),
  };
  return [...live, joining];
}

export const GROUPS = buildGroups();

export function layoutTreemap(
  groups: GroupData[],
  mode: SizeMode,
  width: number,
  height: number
): TreemapLayout {
  const liveSubjects = groups.reduce((sum, g) => sum + (g.subjects ?? 0), 0);
  const joiningValue = (liveSubjects * JOINING_SHARE) / (1 - JOINING_SHARE);

  const root: TreeNode = {
    children: groups.map((group) => {
      const leafValue = () => {
        if (mode === 'sites') return 1;
        if (group.communityId === null) return joiningValue / group.tiles.length;
        return (group.subjects ?? 0) / group.tiles.length; // even split, display only
      };
      return {
        group,
        children: group.tiles.map((tile) => ({ tile, value: leafValue() })),
      };
    }),
  };

  const tree = hierarchy<TreeNode>(root)
    .sum((d) => d.value ?? 0)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

  const laid = treemap<TreeNode>()
    .tile(treemapSquarify)
    .size([width, height])
    .paddingOuter(2)
    .paddingInner(1)
    .paddingTop((d) => (d.depth === 1 ? HEADER_HEIGHT : 2))(tree);

  const out: TreemapLayout = { groups: [], tiles: [] };
  for (const g of laid.children ?? []) {
    const rect = (n: HierarchyRectangularNode<TreeNode>) => ({
      x: n.x0,
      y: n.y0,
      w: n.x1 - n.x0,
      h: n.y1 - n.y0,
    });
    const group = g.data.group as GroupData;
    out.groups.push({ group, ...rect(g) });
    for (const t of g.children ?? []) {
      out.tiles.push({ tile: t.data.tile as TileData, group, ...rect(t) });
    }
  }
  return out;
}
