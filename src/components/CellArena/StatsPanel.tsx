import { useEffect, useState } from 'react';
import Typography from '@mui/material/Typography';
import type { ArenaStats } from '~/utils/cells';
import { prefersReducedMotion } from '~/utils/motion';

// Counts from 0 to `target` over `duration` ms with an ease-out curve
function useCountUp(target: number, duration = 1000) {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target);
      return undefined;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}

function Dot({ color }: { color: string }) {
  return (
    <span
      className="inline-block h-2.5 w-2.5 rounded-full"
      style={{ backgroundColor: color }}
      aria-hidden
    />
  );
}

interface StatsPanelProps {
  stats: ArenaStats;
}

// EXPERIMENT: the panel floats over the arena's top-left corner, so no cell may cover it
export const StatsPanel = ({ stats }: StatsPanelProps) => {
  const subjects = useCountUp(stats.subjects);
  const datasets = useCountUp(stats.datasets);
  return (
    <div className="rounded-xl bg-white/90 p-4 shadow-lg backdrop-blur" data-cy="arena-stats">
      <Typography
        variant="h3"
        component="div"
        color="primary.main"
        className="!text-4xl !font-bold md:!text-5xl"
        data-cy="arena-subjects"
      >
        {subjects.toLocaleString('en-US')}
      </Typography>
      <Typography variant="subtitle1" className="!leading-tight">
        subjects across <strong>{stats.communities} research communities</strong>
      </Typography>
      <Typography variant="body2" color="text.secondary" className="!mt-2">
        <strong>{datasets.toLocaleString('en-US')}</strong> datasets ·{' '}
        <strong>{stats.nodes}</strong> federated nodes · <strong>{stats.countriesReached}</strong>{' '}
        countries reached
      </Typography>
      <Typography
        variant="body2"
        component="div"
        className="!mt-2 flex flex-wrap items-center gap-x-4 gap-y-1"
      >
        <span className="inline-flex items-center gap-1.5">
          <Dot color="#22C55E" /> {stats.live} live
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Dot color="#FACC15" /> {stats.joining} joining now
        </span>
      </Typography>
    </div>
  );
};
