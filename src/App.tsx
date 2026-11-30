import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { Shell } from './app/Shell'
import { Landing } from './features/marketing/Landing'
import { Modes } from './features/marketing/Modes'
import { Features, HowToPlay, NotFound } from './features/marketing/InfoPages'
import { AuthPage } from './features/auth/AuthPage'
import { AuthCallback } from './features/auth/AuthCallback'
import { RequireAuth } from './features/auth/RequireAuth'
import { OnlinePlayersPresence } from './features/presence/OnlinePlayers'
import { Loader } from './components/ui/Loader'

const Practice = lazy(() => import('./features/sudoku/Practice'))
const CreateRoom = lazy(() => import('./features/multiplayer/CreateRoom'))
const RoomPage = lazy(() => import('./features/multiplayer/RoomPage'))
const ProfilePage = lazy(() => import('./features/profiles/ProfilePage'))
const ProfileEditPage = lazy(() => import('./features/profiles/ProfileEditPage'))
const MatchHistoryPage = lazy(() => import('./features/profiles/MatchHistoryPage'))
const LockerPage = lazy(() => import('./features/phase4/LockerPage'))
const ShopPage = lazy(() => import('./features/phase4/ShopPage'))
const RankedTiersPage = lazy(() => import('./features/ranked/RankedTiersPage'))
const LeaderboardPage = lazy(() => import('./features/phase4/LeaderboardPage'))
const CommunityPage = lazy(() => import('./features/phase4/CommunityPage'))
const PublicProfilePage = lazy(() => import('./features/phase4/PublicProfilePage'))
const RankedPage = lazy(() => import('./features/ranked/RankedPage'))
const KitPreview = import.meta.env.DEV ? lazy(() => import('./app/KitPreview')) : null
const DevStates = import.meta.env.DEV ? { Throw: lazy(() => import('./app/DevStates').then((m) => ({ default: m.ThrowForPreview }))), Loading: lazy(() => import('./app/DevStates').then((m) => ({ default: m.LoadingPreview }))) } : null

export default function App() {
  return <BrowserRouter><OnlinePlayersPresence/><Routes><Route element={<Shell />}>
    <Route index element={<Landing />} />
    <Route path="play" element={<Modes />} />
    <Route path="practice" element={<Suspense fallback={<Loader label="LOADING PRACTICE…" />}><Practice /></Suspense>} />
    <Route path="how-to-play" element={<HowToPlay />} />
    <Route path="features" element={<Features />} />
    <Route path="shop" element={<Suspense fallback={<Loader label="LOADING SHOP…" />}><ShopPage /></Suspense>} />
    <Route path="login" element={<AuthPage />} />
    <Route path="register" element={<AuthPage mode="register" />} />
    <Route path="forgot-password" element={<AuthPage mode="forgot" />} />
    <Route path="reset-password" element={<AuthPage mode="reset" />} />
    <Route path="auth/callback" element={<AuthCallback />} />
    <Route element={<RequireAuth />}>
      <Route path="rooms/new" element={<Suspense fallback={<Loader label="LOADING ROOMS…" />}><CreateRoom /></Suspense>} />
      <Route path="room/:code" element={<Suspense fallback={<Loader label="LOADING ROOM…" />}><RoomPage /></Suspense>} />
      <Route path="profile" element={<Suspense fallback={<Loader label="LOADING PROFILE…" />}><ProfilePage /></Suspense>} />
      <Route path="profile/edit" element={<Suspense fallback={<Loader label="LOADING PROFILE…" />}><ProfileEditPage /></Suspense>} />
      <Route path="profile/history" element={<Suspense fallback={<Loader label="LOADING HISTORY…" />}><MatchHistoryPage /></Suspense>} />
      <Route path="locker" element={<Suspense fallback={<Loader label="LOADING LOCKER…" />}><LockerPage /></Suspense>} />
      <Route path="leaderboard" element={<Suspense fallback={<Loader label="LOADING LEADERBOARD…" />}><LeaderboardPage /></Suspense>} />
      <Route path="community" element={<Suspense fallback={<Loader label="LOADING COMMUNITY…" />}><CommunityPage /></Suspense>} />
      <Route path="players/:username" element={<Suspense fallback={<Loader label="LOADING PLAYER…" />}><PublicProfilePage /></Suspense>} />
      <Route path="ranked/tiers" element={<Suspense fallback={<Loader label="LOADING RANKS…" />}><RankedTiersPage /></Suspense>} />
      <Route path="ranked" element={<Suspense fallback={<Loader label="FINDING RANKED MATCH…" />}><RankedPage /></Suspense>} />
    </Route>
    {DevStates && <><Route path="__error" element={<Suspense fallback={null}><DevStates.Throw /></Suspense>} /><Route path="__loading" element={<Suspense fallback={null}><DevStates.Loading /></Suspense>} /></>}
    {KitPreview && <Route path="__kit" element={<Suspense fallback={null}><KitPreview /></Suspense>} />}
    <Route path="*" element={<NotFound />} />
  </Route></Routes></BrowserRouter>
}
