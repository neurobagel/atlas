interface AdoptionBandProps {
  subjects: number;
  datasets: number;
  nodes: number;
  communities: number;
  countries: number;
}

// EXPERIMENT: the footer band of the infographic. "Countries" is reach: it includes the
// countries of onboarding sites, which are not nodes.
export function AdoptionBand({
  subjects,
  datasets,
  nodes,
  communities,
  countries,
}: AdoptionBandProps) {
  const items = [
    { value: subjects, label: 'subjects' },
    { value: datasets, label: 'datasets' },
    { value: nodes, label: 'federated nodes' },
    { value: communities, label: 'communities' },
    { value: countries, label: 'countries reached' },
  ];
  return (
    <div
      className="flex flex-col items-center gap-x-4 gap-y-2 bg-[#D9748D] px-6 py-3 text-white md:flex-row md:justify-between lg:gap-x-8"
      data-cy="adoption-band"
    >
      <div className="text-lg font-bold md:whitespace-nowrap md:text-lg lg:text-xl">
        Neurobagel adoption to date
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 lg:gap-x-6">
        {items.map(({ value, label }) => (
          <div key={label} className="flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold leading-none lg:text-3xl">
              {value.toLocaleString('en-US')}
            </span>
            <span className="text-sm opacity-95">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
