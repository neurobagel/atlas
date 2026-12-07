import { useState } from 'react';
import Typography from '@mui/material/Typography';
import { CellArena } from '~/components/CellArena';
import { CommunityCard } from '~/components/CommunityCard';
import { Glossary } from '~/components/Glossary';
import { Header } from '~/components/Header';
import { IntroBanner } from '~/components/IntroBanner';
import { prefersReducedMotion } from '~/utils/motion';
import { COMMUNITIES, COMMUNITY_STATS, INTRO_TEXT, NODES } from '~/utils/constants';

// EXPERIMENT: the community-cell arena replaces the summary bar and the world map (their files are
// still in the repo). The community cards sit below it in a grid.
function App() {
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null);
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  // Clicking the selected card again clears the selection
  const handleSelect = (communityId: string) =>
    setSelectedCommunityId((currentId) => (currentId === communityId ? null : communityId));

  // Clicking a cell selects its card and scrolls to it, below the sticky 6rem header
  const handleCellSelect = (communityId: string) => {
    setSelectedCommunityId(communityId);
    const card = document.querySelector(`[data-cy="community-card-${communityId}"]`);
    if (!card) return;
    const top = card.getBoundingClientRect().top + window.scrollY - 112;
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  return (
    <>
      <Header onOpenGlossary={() => setGlossaryOpen(true)} />
      <Glossary open={glossaryOpen} onClose={() => setGlossaryOpen(false)} />
      <main>
        <CellArena selectedCommunityId={selectedCommunityId} onSelect={handleCellSelect} />
        <div className="mx-auto max-w-screen-2xl p-4">
          <Typography variant="h5" component="h2" className="!mb-3 !mt-4 !font-bold">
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
