import type { ReactNode } from 'react';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

interface Stat {
  key: string;
  label: string;
  value: number;
}

interface StatsStripProps {
  communities: number;
  continents: number;
  stats: Stat[];
  // The world locator, shown at the right on wider screens
  locator?: ReactNode;
}

// EXPERIMENT: the headline and the four numbers that say "everyone is using Neurobagel"
export function StatsStrip({ communities, continents, stats, locator }: StatsStripProps) {
  return (
    <Paper
      variant="outlined"
      className="flex flex-col gap-4 rounded-xl p-4 md:flex-row md:items-center md:justify-between lg:gap-6 lg:px-6"
      sx={{ borderColor: 'grey.300' }}
      data-cy="stats-strip"
    >
      <Typography
        variant="h4"
        component="h1"
        className="!text-2xl !font-medium !leading-tight sm:!text-[1.75rem] lg:flex-1 xl:max-w-[38rem] xl:!text-[2rem]"
        data-cy="stats-headline"
      >
        Neurobagel is used by{' '}
        <span className="font-bold text-[#D9748D]">{communities} research communities</span> on{' '}
        <span className="font-bold text-[#D9748D]">{continents} continents</span>
      </Typography>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 lg:grid-cols-2 xl:flex xl:gap-8">
        {stats.map(({ key, label, value }) => (
          <div key={key}>
            <Typography variant="h5" component="div" className="!font-bold !leading-tight">
              {value.toLocaleString('en-US')}
            </Typography>
            <Typography variant="body2" color="text.secondary" className="whitespace-nowrap">
              {label}
            </Typography>
          </div>
        ))}
      </div>
      {locator}
    </Paper>
  );
}
