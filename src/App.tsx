import { useState } from 'react';
import Typography from '@mui/material/Typography';
import { CommunityCard } from '~/components/CommunityCard';
import { Glossary } from '~/components/Glossary';
import { Header } from '~/components/Header';
import { IntroBanner } from '~/components/IntroBanner';
import { RegionPanels } from '~/components/RegionPanels';
import { COMMUNITIES, COMMUNITY_STATS, INTRO_TEXT, NODES } from '~/utils/constants';

// EXPERIMENT (exp-regions): the world map and summary bar are replaced by the regional panels
function App() {
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null);
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  // Clicking the selected card again clears the selection
  const handleSelect = (communityId: string) =>
    setSelectedCommunityId((currentId) => (currentId === communityId ? null : communityId));

  // Clicking a site on a panel selects its community card and scrolls to it
  const handleSelectFromMap = (communityId: string) => {
    setSelectedCommunityId(communityId);
    document
      .querySelector(`[data-cy="community-card-${communityId}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <>
      <Header onOpenGlossary={() => setGlossaryOpen(true)} />
      <Glossary open={glossaryOpen} onClose={() => setGlossaryOpen(false)} />
      <main className="mx-auto flex max-w-screen-2xl flex-col gap-6 p-4">
        <RegionPanels onSelectCommunity={handleSelectFromMap} />
        <div>
          <Typography variant="h5" component="h2" className="!mb-3 !font-bold">
            Explore the communities
          </Typography>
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
        </div>
      </main>
    </>
  );
}

export default App;
