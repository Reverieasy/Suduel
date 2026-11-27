import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Lock, X } from 'lucide-react'
import { Loader } from '../../components/ui/Loader'
import '../../styles/v3/room.css'

/** V3 / 54 Room connecting. */
export function RoomConnecting({ code }: { code: string }) {
  return <Loader label="CONNECTING…" detail={`ROOM ${code} · JOINING THE ROOM AND SYNCING BOTH BOARDS`} />
}

/** V3 / 55 Can't enter this room. Shows the server's reason plus the common causes. */
export function RoomCantEnter({ code, reason, retry }: { code: string; reason: string; retry: () => void }) {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = String(new FormData(event.currentTarget).get('code')).trim().toUpperCase()
    if (!/^[A-F0-9]{8}$/.test(next)) { setError('Enter the eight-character room code.'); return }
    navigate(`/room/${next}`)
  }
  return <div className="room-state"><section className="state-card tone-red" aria-labelledby="room-state-title">
    <span className="state-icon" aria-hidden="true"><Lock size={28} /></span>
    <span className="mono-label red">ROOM {code}</span>
    <h1 id="room-state-title">CAN’T ENTER<br />THIS ROOM.</h1>
    <p role="alert">{reason}</p>
    <ul className="state-reasons"><li>The room is already full</li><li>The code is wrong or expired</li><li>The match has already started</li></ul>
    <form className="state-join" onSubmit={join}>
      <div className={`field${error ? ' field-error' : ''}`}><label htmlFor="retry-code">TRY ANOTHER CODE</label><input id="retry-code" name="code" placeholder="A1B2C3D4" maxLength={8} autoComplete="off" className="code-input" aria-invalid={error ? true : undefined} />{error && <small>{error}</small>}</div>
      <div className="state-actions"><button className="button button-gold" type="submit">JOIN</button><button className="button button-outline" type="button" onClick={retry}>TRY AGAIN</button><Link to="/play" className="button button-outline">BACK TO PLAY</Link></div>
    </form>
  </section></div>
}

/** V3 / 56 This room is closed. */
export function RoomClosed({ code }: { code: string }) {
  return <div className="room-state"><section className="state-card tone-muted" aria-labelledby="room-closed-title">
    <span className="state-icon" aria-hidden="true"><X size={28} /></span>
    <span className="mono-label">ROOM {code}</span>
    <h1 id="room-closed-title">THIS ROOM IS CLOSED.</h1>
    <p>The host closed it, or the match already finished. Your results are in your profile. Start a new room and send a fresh code.</p>
    <div className="state-actions"><Link to="/rooms/new" className="button button-red">CREATE ROOM</Link><Link to="/play" className="button button-outline">BACK TO PLAY</Link></div>
  </section></div>
}
