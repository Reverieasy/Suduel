import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { RefreshCw } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { useAuth } from '../auth/store'
import { roomCommand, roomCommandOnExit, startRace } from './api'
import { useRoom } from './useRoom'
import { Lobby } from './Lobby'
import { Race } from './Race'
import { Results } from './Results'
import { useBattleFeedback } from '../battle/useBattleFeedback'
import { Intermission } from '../battle/Intermission'
import { MatchMenu } from '../battle/MatchMenu'
import { SkillGuide } from '../battle/BattleHud'
import { AudioSettings } from '../audio/AudioSettings'
import { RoomChat } from './RoomChat'
import { useActiveGame } from './activeGame'
import { BattleArena } from '../battle/BattleArena'
import { RoomCantEnter, RoomClosed, RoomConnecting } from './RoomStates'
import { DISCONNECT_GRACE_MS } from '../battle/rules'
import type { RoomSnapshot } from './types'

export default function RoomPage() {
  const code = (useParams().code ?? '').toUpperCase()
  const userId = useAuth((s) => s.session?.user.id ?? '')
  const navigate = useNavigate()
  const { snapshot, error, connection, offset, accept, refresh } = useRoom(code)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<'leave' | 'forfeit' | null>(null)
  const [clock, setClock] = useState(() => Date.now())
  const inFlight = useRef(false)
  const [menu, setMenu] = useState<'menu' | 'guide' | 'sound' | null>(null)
  const consumeReply = useBattleFeedback(snapshot, userId)
  useEffect(() => { const interval = window.setInterval(() => setClock(Date.now()), 100); return () => window.clearInterval(interval) }, [])
  // A pending rematch request is withdrawn (existing rematch_decline) when its sender leaves the room or closes the tab,
  // so the rival can't accept a request from someone who's gone. Rematch starts happen in-page and don't trigger this.
  const accessToken = useAuth((s) => s.session?.access_token)
  const pendingRequest = useRef<{ matchId: string } | null>(null)
  const token = useRef(accessToken)
  useEffect(() => {
    token.current = accessToken
    const own = snapshot?.progress.find((p) => p.user_id === userId), other = snapshot?.progress.find((p) => p.user_id !== userId)
    const seriesActive = snapshot?.battle?.series.status === 'active'
    pendingRequest.current = snapshot?.match?.status === 'finished' && !seriesActive && own?.rematch === 'requested' && !['requested', 'accepted'].includes(other?.rematch ?? '') ? { matchId: snapshot.match.id } : null
  })
  useEffect(() => {
    const withdraw = () => { const pending = pendingRequest.current; if (pending) { pendingRequest.current = null; roomCommandOnExit('rematch_decline', { code, match_id: pending.matchId }, token.current) } }
    window.addEventListener('pagehide', withdraw)
    return () => { window.removeEventListener('pagehide', withdraw); withdraw() }
  }, [code])
  const command = useCallback(async (name: string, payload: Record<string, string | number | boolean> = {}) => {
    if (inFlight.current) throw new Error('An action is still being confirmed.')
    inFlight.current = true
    setBusy(true); setActionError(null)
    const sentAt = Date.now()
    try {
      const value = await roomCommand(name, { ...payload, code })
      // An RPC acknowledgement may arrive after a newer Realtime snapshot.
      // Its private action feedback is still valid even when its board is stale.
      consumeReply(value)
      if (name === 'leave') {useActiveGame.getState().forget(value.room.id,userId);navigate('/play')}
      else {
        accept(value, sentAt)
        // Battle mistakes already have cell, pressure and recovery feedback in the arena.
        // A second banner would resize the boards whenever an incorrect number is entered.
        const battleMistake = name === 'move' && value.battle && value.action?.rejected
        if (value.action?.message && !battleMistake) setActionError(value.action.message)
      }
    } catch (failure) { setActionError(failure instanceof Error ? failure.message : 'The action could not be confirmed. Refreshing…'); void refresh(); throw failure }
    finally { inFlight.current = false; setBusy(false) }
  }, [code, navigate, accept, refresh, consumeReply, userId])
  async function start() {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true); setActionError(null)
    try { await startRace(code); await refresh() }
    catch (failure) { setActionError(failure instanceof Error ? failure.message : 'Could not start the match.'); void refresh() }
    finally { inFlight.current = false; setBusy(false) }
  }
  // UI callbacks consume their errors here; rematch acceptance needs rejection to stop a start.
  const uiCommand = useCallback<typeof command>(async (...args) => { try { await command(...args) } catch { /* Feedback is rendered above the room. */ } }, [command])
  if (!snapshot) return error ? <RoomCantEnter code={code} reason={error} retry={() => window.location.reload()} /> : <RoomConnecting code={code} />
  if (snapshot.room.status === 'closed') return <RoomClosed code={code} />
  const inLobby = !snapshot.match
  return <div className={`container page-content room-page${snapshot.match?.status==='active' ? ' battle-live' : ''}`}>{inLobby ? <h1 className="sr-only">Private match lobby</h1> : <header className="page-heading"><span className="eyebrow blue">{snapshot.match?.status === 'active' ? 'LIVE ARENA' : 'PRIVATE ROOM'}</span><h1>{snapshot.match ? snapshot.match.status === 'finished' ? (snapshot.battle?.series.status === 'active' ? 'ROUND RESULTS' : 'MATCH RESULTS') : (snapshot.battle ? 'BATTLE MODE' : 'CLASSIC RACE') : 'PRIVATE MATCH'}</h1>{!snapshot.match && <p>Invite a friend, choose your settings, and start together.</p>}<button className="button button-small button-outline match-menu-trigger" onClick={() => setMenu('menu')}>MATCH MENU</button></header>}
    {snapshot.match?.status !== 'active' && <div className="room-connection"><span className={`eyebrow ${connection === 'offline' ? 'yellow' : 'green'}`}>{connection === 'live' ? 'REALTIME CONNECTED' : connection === 'polling' ? 'SYNCING BY POLL · RETRYING REALTIME' : connection === 'offline' ? 'RECONNECTING · CLOCK CONTINUES' : 'CONNECTING…'}</span><button className="quiet-button" onClick={() => void refresh()}><RefreshCw size={13} /> RESYNC</button>{snapshot.match&&<RoomChat key={snapshot.room.id} roomId={snapshot.room.id} userId={userId} players={snapshot.players} online={connection!=='offline'}/>}</div>}
    {(error || actionError) && <p className="form-error" role="alert">{actionError ?? error}</p>}
    {snapshot.match?.status === 'finished' ? snapshot.battle?.series.status === 'active' ? <Intermission snapshot={snapshot} userId={userId} busy={busy} command={uiCommand} start={start} /> : <Results snapshot={snapshot} userId={userId} now={clock + offset} busy={busy} command={command} start={start} /> : snapshot.match ? snapshot.battle ? <BattleArena key={snapshot.match.id} snapshot={snapshot} userId={userId} now={clock+offset} busy={busy} online={connection!=='offline'} connection={connection} command={uiCommand} forfeit={() => setConfirm('forfeit')} menu={() => setMenu('menu')} resync={() => void refresh()} chat={<RoomChat key={snapshot.room.id} roomId={snapshot.room.id} userId={userId} players={snapshot.players} online={connection!=='offline'}/>} /> : <Race key={snapshot.match.id} snapshot={snapshot} userId={userId} now={clock + offset} busy={busy} online={connection !== 'offline'} connection={connection} command={uiCommand} forfeit={() => setConfirm('forfeit')} resync={() => void refresh()} chat={<RoomChat key={snapshot.room.id} roomId={snapshot.room.id} userId={userId} players={snapshot.players} online={connection!=='offline'}/>} /> : <Lobby snapshot={snapshot} userId={userId} now={clock + offset} busy={busy} command={uiCommand} start={start} leave={() => setConfirm('leave')} />}
    {menu === 'menu' && <MatchMenu onClose={() => setMenu(null)} onGuide={() => setMenu('guide')} onSound={() => setMenu('sound')} onForfeit={() => { setMenu(null); setConfirm('forfeit') }} active={snapshot.match?.status === 'active' || snapshot.battle?.series.status === 'active'} />}
    {menu === 'guide' && <SkillGuide snapshot={snapshot} onClose={() => setMenu(null)} />}
    {menu === 'sound' && <AudioSettings onClose={() => setMenu(null)} />}
    {confirm && <ConfirmModal kind={confirm} snapshot={snapshot} userId={userId} busy={busy} onClose={() => setConfirm(null)} onConfirm={() => { void uiCommand(confirm, confirm === 'forfeit' && snapshot.match ? { match_id: snapshot.match.id } : {}); setConfirm(null) }} />}
  </div>
}


/** V3 / 71 Forfeit and 72–73 Leave room (host / guest). Same commands as before; copy follows the real room state. */
function ConfirmModal({ kind, snapshot: s, userId, busy, onClose, onConfirm }: { kind: 'leave' | 'forfeit'; snapshot: RoomSnapshot; userId: string; busy: boolean; onClose: () => void; onConfirm: () => void }) {
  const rival = s.players.find((p) => p.user_id !== userId)?.username.toUpperCase()
  const host = s.players.find((p) => p.user_id === s.room.host_id)?.username.toUpperCase() ?? 'THE HOST'
  if (kind === 'forfeit') {
    const battle = !!s.battle
    const mine = s.battle?.score.find((p) => p.user_id === userId)?.rounds_won ?? 0, theirs = s.battle?.score.find((p) => p.user_id !== userId)?.rounds_won ?? 0
    return <Modal title="LEAVE THE RACE?" tone="red" onClose={onClose}>
      <p>{battle ? 'Forfeiting concedes the whole series, not just this round.' : 'Forfeiting ends the race.'} {rival ?? 'Your rival'} takes the win.</p>
      {battle && <p className="forfeit-outcome"><b>SERIES {mine} – {theirs}</b><span aria-hidden="true">→</span><b className="red">{rival ?? 'RIVAL'} WINS THE SERIES</b></p>}
      <p className="hint-note">Lost connection by accident? You get a {DISCONNECT_GRACE_MS / 1000}s grace period instead. Just come back.</p>
      <div className="modal-actions"><button className="button button-outline" onClick={onClose}>KEEP PLAYING</button><button className="button button-red" disabled={busy} onClick={onConfirm}>{battle ? 'FORFEIT SERIES' : 'FORFEIT MATCH'}</button></div>
    </Modal>
  }
  const isHost = s.room.host_id === userId
  return <Modal title="LEAVE THIS ROOM?" tone="red" onClose={onClose}>
    <p>{isHost ? `You are the host. Leaving closes room ${s.room.code}${rival ? ` and sends ${rival} back to the menu` : ''}.` : `${host} keeps the room open. You can rejoin with code ${s.room.code} while it is still open.`}</p>
    <div className="modal-actions"><button className="button button-outline" onClick={onClose}>STAY</button><button className="button button-red" disabled={busy} onClick={onConfirm}>{isHost ? 'CLOSE ROOM' : 'LEAVE ROOM'}</button></div>
  </Modal>
}