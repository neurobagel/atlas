import { useEffect, useMemo, useState } from 'react';
import Typography from '@mui/material/Typography';
import { COMMUNITIES, COMMUNITY_STATS, NODES, ONBOARDING_COLOR } from '~/utils/constants';
import { getNodeSites } from '~/utils/sites';
import { getSummaryStats } from '~/utils/summary';
import { DotMap } from './DotMap';
import { SiteTicker } from './SiteTicker';

// EXPERIMENT: counts up in 1s, so the totals read within two seconds
const COUNT_UP_MS = 1000;

function useCountUp(target: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return undefined;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / COUNT_UP_MS, 1);
      setValue(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

function CountUp({ value, dataCy }: { value: number; dataCy: string }) {
  return <span data-cy={dataCy}>{useCountUp(value).toLocaleString('en-US')}</span>;
}

// The dark hero: a dot-matrix world with glowing sites, a stats panel, and a ticker of sites.
// Desktop (md and up) is full height with the panel overlaid at the bottom left, over the empty
// Pacific and South America so it never covers a site; below md everything stacks.
export function DotMapHero() {
  const sites = useMemo(() => getNodeSites(), []);
  const summary = getSummaryStats(COMMUNITIES, NODES, COMMUNITY_STATS);
  const datasets = Object.values(COMMUNITY_STATS).reduce((sum, s) => sum + (s.datasets ?? 0), 0);
  // Reach counts onboarding sites too, so it is labelled "countries reached", not node countries
  const countriesReached = new Set(sites.map((site) => site.country)).size;
  const live = COMMUNITIES.filter((c) => c.status === 'active').length;
  const joining = COMMUNITIES.length - live;

  const secondary = [
    { key: 'datasets', value: datasets, label: 'datasets' },
    { key: 'nodes', value: summary.nodes, label: 'federated nodes' },
    { key: 'countries', value: countriesReached, label: 'countries reached' },
  ];

  return (
    <section
      className="relative flex flex-col overflow-hidden bg-[#0B1220] md:block md:h-[calc(100vh-6rem)] md:min-h-[36rem]"
      data-cy="dot-map-hero"
    >
      <div className="relative z-10 p-4 md:absolute md:bottom-16 md:left-8 md:w-[30rem] md:p-0">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          <Typography variant="overline" className="!tracking-widest !text-slate-400">
            The Neurobagel network
          </Typography>
          <div
            className="text-6xl font-extrabold leading-none text-[#F5A89B] md:text-7xl"
            data-cy="hero-subjects"
          >
            <CountUp value={summary.subjects} dataCy="count-subjects" />
          </div>
          <p className="mt-2 text-slate-300">
            subjects discoverable across{' '}
            <strong className="text-white">{summary.communities} research communities</strong>
          </p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-slate-300">
            {secondary.map(({ key, value, label }) => (
              <span key={key}>
                <strong className="text-lg text-white">
                  <CountUp value={value} dataCy={`count-${key}`} />
                </strong>{' '}
                {label}
              </span>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-5 text-sm text-slate-300">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#22C55E]" /> {live} live
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                className="dotmap-blink h-2 w-2 rounded-full"
                style={{ backgroundColor: ONBOARDING_COLOR }}
              />{' '}
              {joining} joining now
            </span>
          </div>
        </div>
      </div>

      {/* Letterboxed: the map keeps its 2:1 shape, as wide as fits the hero (the ticker is 2.5rem
          at the bottom) */}
      <div className="px-2 md:absolute md:inset-x-0 md:bottom-10 md:top-0 md:flex md:items-center md:justify-center md:px-0">
        <div className="w-full md:w-[min(100%,calc((max(100vh-6rem,36rem)-2.5rem)*2))]">
          <DotMap />
        </div>
      </div>

      <div className="md:absolute md:inset-x-0 md:bottom-0">
        <SiteTicker sites={sites} />
      </div>
    </section>
  );
}
