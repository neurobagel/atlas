import { COMMUNITIES, ONBOARDING_COLOR } from '~/utils/constants';
import type { Site } from '~/utils/sites';

const LIVE_COLOR = '#22C55E';
const COMMUNITY_NAMES = Object.fromEntries(COMMUNITIES.map(({ id, name }) => [id, name]));

function Items({ sites }: { sites: Site[] }) {
  return (
    <>
      {sites.map((site) => (
        <span key={site.id} className="inline-flex items-center gap-2 whitespace-nowrap px-5">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: site.status === 'active' ? LIVE_COLOR : ONBOARDING_COLOR }}
          />
          {site.status === 'active' ? site.name : COMMUNITY_NAMES[site.communityId]}
          <span className="text-slate-500">· {site.city}</span>
        </span>
      ))}
    </>
  );
}

// A slow marquee of every site. The list is rendered twice and the track slides by half its
// width, so the loop is seamless. With reduced motion (and below md) it is a static wrapped list.
export function SiteTicker({ sites }: { sites: Site[] }) {
  return (
    <div
      className="group overflow-hidden border-t border-white/10 bg-black/30 py-2.5 text-xs text-slate-300 md:h-10 md:py-0"
      data-cy="site-ticker"
    >
      <div className="flex flex-wrap justify-center gap-y-1 motion-reduce:!h-auto motion-reduce:!w-auto motion-reduce:!animate-none motion-reduce:!flex-wrap motion-reduce:![animation:none] md:h-full md:w-max md:flex-nowrap md:items-center md:justify-start md:[animation:dotmap-marquee_90s_linear_infinite] md:group-hover:[animation-play-state:paused]">
        <Items sites={sites} />
        {/* The second copy makes the loop seamless; it is hidden when the list is static */}
        <span className="hidden motion-reduce:!hidden md:contents" aria-hidden>
          <Items sites={sites} />
        </span>
      </div>
    </div>
  );
}
