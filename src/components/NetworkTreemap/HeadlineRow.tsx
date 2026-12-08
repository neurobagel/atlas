import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import type { SizeMode } from '~/utils/treemap';

export interface HeadlineStats {
  sites: number;
  communities: number;
  subjects: number;
  datasets: number;
  nodes: number;
  // Countries of the nodes plus the onboarding sites: reach, not node countries
  countriesReached: number;
}

interface HeadlineRowProps {
  stats: HeadlineStats;
  mode: SizeMode;
  onModeChange: (mode: SizeMode) => void;
}

const fmt = new Intl.NumberFormat('en-US');

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-xl font-bold tabular-nums text-slate-800">{fmt.format(value)}</span>
      <span className="text-sm text-slate-500">{label}</span>
    </div>
  );
}

// EXPERIMENT: headline numbers plus the "size by" toggle of the treemap
export function HeadlineRow({ stats, mode, onModeChange }: HeadlineRowProps) {
  return (
    <div data-cy="treemap-headline">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-8">
        <Typography
          variant="h1"
          className="text-2xl font-semibold leading-tight text-slate-800 md:text-[1.75rem] lg:text-[1.9rem]"
        >
          <span className="font-bold text-[#D9748D]">{stats.sites}</span> participating sites across{' '}
          <span className="font-bold text-[#D9748D]">{stats.communities}</span> research communities
        </Typography>
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          <Stat value={stats.subjects} label="subjects" />
          <Stat value={stats.datasets} label="datasets" />
          <Stat value={stats.nodes} label="federated nodes" />
          <Stat value={stats.countriesReached} label="countries reached" />
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-500">Size by:</span>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={mode}
            onChange={(_, value: SizeMode | null) => value && onModeChange(value)}
            aria-label="Size tiles by"
            data-cy="treemap-size-toggle"
          >
            <ToggleButton value="sites" className="py-0.5">
              Sites
            </ToggleButton>
            <ToggleButton value="subjects" className="py-0.5">
              Subjects
            </ToggleButton>
          </ToggleButtonGroup>
        </div>
        <span className="text-xs text-slate-500" data-cy="treemap-caveat">
          {mode === 'sites'
            ? 'One tile per participating site. Communities still joining are not counted as nodes.'
            : 'Area = subjects per community, split evenly across its nodes for display (we have no per-node counts). "Joining now" has no subject counts yet, so it is shown at a fixed small share.'}
        </span>
      </div>
    </div>
  );
}
