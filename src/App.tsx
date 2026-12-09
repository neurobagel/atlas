import { useState } from 'react';
import { CommunityCard } from '~/components/CommunityCard';
import { Glossary } from '~/components/Glossary';
import { Header } from '~/components/Header';
import { IntroBanner } from '~/components/IntroBanner';
import { RingHero } from '~/components/NetworkRing';
import { COMMUNITIES, COMMUNITY_STATS, INTRO_TEXT, NODES } from '~/utils/constants';

// EXPERIMENT: design 6, the network ring. A hero shaped like the Neurobagel logo replaces the
// summary bar and the map; the community cards sit below it in a plain grid.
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
        <RingHero
          selectedCommunityId={selectedCommunityId}
          onSelectCommunity={(communityId) => setSelectedCommunityId(communityId)}
        />
        <h2 className="mb-3 mt-8 text-2xl font-bold">Explore the communities</h2>
        <IntroBanner title="About the Neurobagel Atlas" text={INTRO_TEXT} />
        <div
          className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3"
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
