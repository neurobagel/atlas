import { useState } from 'react';
import Button from '@mui/material/Button';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { COMMUNITIES, COMMUNITY_STATS, NODES } from '~/utils/constants';
import { GRADIENT_FROM, GRADIENT_TO, layoutRing } from '~/utils/ring';
import { CommunityDetails, NetworkRing } from './NetworkRing';

interface RingHeroProps {
  selectedCommunityId: string | null;
  onSelectCommunity: (communityId: string) => void;
}

const GRADIENT_TEXT = {
  backgroundImage: `linear-gradient(90deg, ${GRADIENT_FROM}, ${GRADIENT_TO})`,
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
} as const;

const ENTRIES = layoutRing(COMMUNITIES, NODES, COMMUNITY_STATS);
const TOTALS = {
  subjects: Object.values(COMMUNITY_STATS).reduce((sum, { subjects }) => sum + (subjects ?? 0), 0),
  datasets: Object.values(COMMUNITY_STATS).reduce((sum, { datasets }) => sum + (datasets ?? 0), 0),
};
const LIVE_COUNT = COMMUNITIES.filter(({ status }) => status === 'active').length;
// Reach includes onboarding sites, so it is not the number of countries with a node
const REACH_COUNTRIES = [
  ...new Set([
    ...NODES.map(({ country }) => country),
    ...COMMUNITIES.flatMap((c) =>
      c.status === 'onboarding' && c.onboardingSite ? [c.onboardingSite.country] : []
    ),
  ]),
];

function LegendDot({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span
      className={`inline-block h-3.5 w-3.5 shrink-0 rounded-full bg-white ${className ?? ''}`}
      style={style}
    />
  );
}

export function RingHero({ selectedCommunityId, onSelectCommunity }: RingHeroProps) {
  // Tailwind's preflight is off, so plain HTML and SVG text don't pick up the MUI font by themselves
  const { fontFamily } = useTheme().typography;
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [tappedId, setTappedId] = useState<string | null>(null);

  const scrollToCard = (communityId: string) => {
    onSelectCommunity(communityId);
    const card = document.querySelector(`[data-cy="community-card-${communityId}"]`);
    if (card) {
      // The sticky header is 6rem high
      window.scrollTo({
        top: card.getBoundingClientRect().top + window.scrollY - 112,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  };

  const handleClick = (communityId: string) => {
    if (isDesktop) scrollToCard(communityId);
    else setTappedId(communityId);
  };

  const tapped = ENTRIES.find((entry) => entry.community.id === tappedId);

  return (
    <section
      className="grid grid-cols-1 items-center gap-2 lg:h-[calc(100vh-6rem)] lg:min-h-[36rem] lg:grid-cols-[17rem_1fr] xl:grid-cols-[24rem_1fr]"
      style={{ fontFamily }}
      data-cy="ring-hero"
    >
      <div className="px-2 pt-4 lg:pt-0">
        <p className="m-0 text-sm font-semibold uppercase tracking-widest text-gray-500">
          Neurobagel Atlas
        </p>
        <h1 className="m-0 mt-2 text-3xl font-extrabold leading-tight text-gray-900 sm:text-4xl xl:text-5xl">
          One network.
          <br />
          <span style={GRADIENT_TEXT}>{COMMUNITIES.length}</span> research communities.
          <br />
          <span style={GRADIENT_TEXT}>{NODES.length}</span> federated nodes.
        </h1>
        <p className="mt-3 text-base text-gray-600">
          {LIVE_COUNT} communities are live and {COMMUNITIES.length - LIVE_COUNT} are onboarding,
          making their data discoverable without moving it.
        </p>
        <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0 text-sm text-gray-700">
          <li className="flex items-center gap-2">
            <LegendDot
              style={{ border: '2px solid #d1d5db', boxShadow: '0 1px 3px rgba(0,0,0,.3)' }}
            />
            Live community
          </li>
          <li className="flex items-center gap-2">
            <LegendDot style={{ border: `2px dashed ${GRADIENT_TO}` }} />
            Onboarding community
          </li>
          <li className="hidden items-center gap-2 md:flex">
            <LegendDot style={{ border: `4px solid ${GRADIENT_TO}` }} />
            Federated node (hover for details)
          </li>
        </ul>
        <p className="mt-4 hidden text-xs text-gray-500 md:block">
          Reach: {REACH_COUNTRIES.length} countries, including onboarding sites:{' '}
          {REACH_COUNTRIES.join(', ')}.
        </p>
      </div>

      <div className="relative aspect-square min-h-0 md:aspect-[1200/940] lg:aspect-auto lg:h-full">
        <NetworkRing
          totals={TOTALS}
          compact={!isDesktop}
          selectedCommunityId={selectedCommunityId}
          onCommunityClick={handleClick}
        />
      </div>

      {!isDesktop && (
        <div
          className="rounded-lg border border-gray-200 bg-white p-3 text-sm"
          data-cy="ring-details"
        >
          {tapped ? (
            <>
              <CommunityDetails entry={tapped} />
              <Button
                size="small"
                className="mt-2"
                onClick={() => scrollToCard(tapped.community.id)}
              >
                Go to community card
              </Button>
            </>
          ) : (
            <span className="text-gray-500">Tap a community on the ring for details.</span>
          )}
        </div>
      )}
    </section>
  );
}
