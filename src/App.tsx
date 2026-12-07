import { useState } from 'react';
import { AdoptionBand } from '~/components/AdoptionBand';
import { CalloutMap } from '~/components/CalloutMap';
import { CommunityCard } from '~/components/CommunityCard';
import { Glossary } from '~/components/Glossary';
import { Header } from '~/components/Header';
import { IntroBanner } from '~/components/IntroBanner';
import { COMMUNITIES, COMMUNITY_STATS, INTRO_TEXT, NODES } from '~/utils/constants';
import { getCalloutSites } from '~/utils/sites';
import { getSummaryStats } from '~/utils/summary';

// The totals are fixed for now; they will follow the filters once filtering is added
const SUMMARY = getSummaryStats(COMMUNITIES, NODES, COMMUNITY_STATS);

// EXPERIMENT: "reach" counts the countries of onboarding sites too, which are not nodes
const COUNTRIES_REACHED = new Set(getCalloutSites().map((site) => site.country)).size;
const DATASETS = Object.values(COMMUNITY_STATS).reduce(
  (sum, { datasets }) => sum + (datasets ?? 0),
  0
);

// EXPERIMENT (callout map): a framed infographic leads, the community cards follow below.
function App() {
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null);
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  // Clicking the selected card again clears the selection
  const handleSelect = (communityId: string) =>
    setSelectedCommunityId((currentId) => (currentId === communityId ? null : communityId));

  return (
    <>
      <Header onOpenGlossary={() => setGlossaryOpen(true)} />
      <Glossary open={glossaryOpen} onClose={() => setGlossaryOpen(false)} />
      <main className="mx-auto max-w-screen-2xl p-4">
        {/* Capped so the whole infographic stays within the viewport height on a laptop */}
        <section
          className="mx-auto overflow-hidden rounded-2xl border-[3px] border-solid border-[#D9748D] bg-white"
          style={{ maxWidth: 'calc((100vh - 17rem) * 1200 / 580)', minWidth: 'min(100%, 20rem)' }}
          data-cy="infographic"
        >
          <CalloutMap
            selectedCommunityId={selectedCommunityId}
            onSelectCommunity={(communityId) => setSelectedCommunityId(communityId)}
          />
          <AdoptionBand
            subjects={SUMMARY.subjects}
            datasets={DATASETS}
            nodes={SUMMARY.nodes}
            communities={SUMMARY.communities}
            countries={COUNTRIES_REACHED}
          />
        </section>
        <h2 className="mb-3 mt-8 text-2xl font-bold">Explore the communities</h2>
        <IntroBanner title="About the Neurobagel Atlas" text={INTRO_TEXT} />
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          data-cy="community-list"
        >
          {COMMUNITIES.map((community) => (
            <CommunityCard
              key={community.id}
              community={community}
              nodes={NODES.filter((node) => node.communityId === community.id)}
              stats={COMMUNITY_STATS[community.id]}
              isSelected={community.id === selectedCommunityId}
              onSelect={handleSelect}
            />
          ))}
        </div>
      </main>
    </>
  );
}

export default App;
