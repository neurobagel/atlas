import { useState } from 'react';
import Typography from '@mui/material/Typography';
import { CommunityCard } from '~/components/CommunityCard';
import { DotMapHero } from '~/components/DotMapHero';
import { Glossary } from '~/components/Glossary';
import { Header } from '~/components/Header';
import { IntroBanner } from '~/components/IntroBanner';
import { COMMUNITIES, COMMUNITY_STATS, INTRO_TEXT, NODES } from '~/utils/constants';

// EXPERIMENT: design 2, a dark dot-matrix hero above the community cards. The hero is full bleed;
// the cards sit below it in a grid (1 column, 2 from md:, 3 from xl:).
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
      <DotMapHero />
      <main className="mx-auto max-w-screen-2xl p-4">
        <IntroBanner title="About the Neurobagel Atlas" text={INTRO_TEXT} />
        <Typography variant="h5" component="h2" className="!mb-4 !font-bold">
          Explore the communities
        </Typography>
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
