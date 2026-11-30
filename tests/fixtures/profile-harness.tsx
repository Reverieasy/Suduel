// Presentation fixture only: a fake signed-in store and the V3 profile/leaderboard routes.
// Network responses are mocked by the test or screenshot script; no Auth sessions or accounts are created.
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { useAuth } from '../../src/features/auth/store'
import ProfilePage from '../../src/features/profiles/ProfilePage'
import ProfileEditPage from '../../src/features/profiles/ProfileEditPage'
import MatchHistoryPage from '../../src/features/profiles/MatchHistoryPage'
import LeaderboardPage from '../../src/features/phase4/LeaderboardPage'
import PublicProfilePage from '../../src/features/phase4/PublicProfilePage'
import LockerPage from '../../src/features/phase4/LockerPage'
import CommunityPage from '../../src/features/phase4/CommunityPage'
import RankedPage from '../../src/features/ranked/RankedPage'
import RankedTiersPage from '../../src/features/ranked/RankedTiersPage'
import '../../src/styles/index.css'
import '../../src/styles/battle.css'
import '../../src/styles/arena.css'
import '../../src/styles/phase4.css'
import '../../src/styles/kit.css'

const params = new URLSearchParams(location.search)
const me = { id: '00000000-0000-4000-8000-000000000001', username: 'Reveries', display_name: 'Reveries', avatar_url: null, bio: 'Competitive solver. Collecting wins one grid at a time.', created_at: '2026-10-02T10:00:00Z' }
useAuth.setState({ loading: false, session: { user: { id: me.id, email_confirmed_at: '2026-10-02T10:00:00Z' } } as never, profile: me as never, refreshProfile: async () => {} })
createRoot(document.getElementById('root')!).render(<MemoryRouter initialEntries={[params.get('path') ?? '/profile']}><main><Routes>
  <Route path="/profile" element={<ProfilePage />} /><Route path="/profile/edit" element={<ProfileEditPage />} /><Route path="/profile/history" element={<MatchHistoryPage />} />
  <Route path="/leaderboard" element={<LeaderboardPage />} /><Route path="/players/:username" element={<PublicProfilePage />} />
  <Route path="/locker" element={<LockerPage />} /><Route path="/community" element={<CommunityPage />} /><Route path="/ranked" element={<RankedPage />} /><Route path="/ranked/tiers" element={<RankedTiersPage />} /><Route path="/room/:code" element={<p>ROOM OPENED</p>} />
</Routes></main></MemoryRouter>)
