import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { requireBackend } from '../../lib/supabase'
import { useAuth } from '../auth/store'
import { Alert } from '../../components/ui/Feedback'
import { Loader } from '../../components/ui/Loader'
import { loadSummary, type ProfileRow, type Summary } from './data'
import { PlayerLicense } from './License'

const BIO_MAX = 160 // profiles.bio check constraint

/** V3 / 45 Edit profile with a live license preview. Username is fixed after sign-up. */
export default function ProfileEditPage() {
  const { session, profile, refreshProfile } = useAuth()
  const [summary, setSummary] = useState<Summary | null>(null)
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [avatar, setAvatar] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!session || !profile) return
    let active = true
    const row: ProfileRow = { id: profile.id, username: profile.username, display_name: profile.display_name, avatar_url: profile.avatar_url, bio: (profile as unknown as { bio?: string }).bio ?? '', created_at: profile.created_at }
    void loadSummary(row, true).then((s) => { if (!active) return; setSummary(s); setDisplayName(row.display_name); setBio(row.bio); setAvatar(row.avatar_url ?? '') }).catch(() => { if (active) setError('Your profile could not load. Please refresh to try again.') })
    return () => { active = false }
  }, [session, profile])
  async function save(event: FormEvent) {
    event.preventDefault(); setSaved(false); setError(null); setNameError(null)
    const name = displayName.trim(), url = avatar.trim()
    if (!name || name.length > 40) { setNameError('Use 1–40 characters.'); return }
    if (url && (!url.startsWith('https://') || url.length > 2048)) { setError('Avatar must be an HTTPS image URL.'); return }
    setBusy(true)
    try {
      const { error: updateError } = await requireBackend().from('profiles').update({ display_name: name, avatar_url: url || null, bio: bio.trim() } as never).eq('id', profile!.id)
      if (updateError) {
        // Server-side name moderation (proposal) raises DISPLAY_NAME_NOT_ALLOWED.
        if (updateError.message.includes('NOT_ALLOWED')) { setNameError('That name isn’t allowed.'); return }
        throw updateError
      }
      await refreshProfile(); setSaved(true)
    } catch { setError('Could not save your profile. Please try again.') }
    finally { setBusy(false) }
  }
  if (!summary || !profile) return error ? <div className="profile-v3"><Alert>{error}</Alert></div> : <Loader label="LOADING PROFILE…" />
  const preview: Summary = { ...summary, profile: { ...summary.profile, avatar_url: avatar.trim().startsWith('https://') ? avatar.trim() : summary.profile.avatar_url } }
  return <div className="profile-v3 edit">
    <div className="license-col"><span className="mono-label yellow">LIVE PREVIEW</span><PlayerLicense summary={preview} displayName={displayName || profile.display_name} bio={bio} /></div>
    <form className="edit-panel" onSubmit={save} aria-labelledby="edit-title">
      <span className="mono-label yellow">EDIT PROFILE</span><h1 id="edit-title">Make your license yours.</h1>
      {saved && <Alert tone="success">Profile saved. Changes show on leaderboards right away.</Alert>}
      {error && <Alert>{error}</Alert>}
      <fieldset disabled={busy} className="edit-fields">
        <div className={`field${nameError ? ' field-error' : ''}`}><label htmlFor="display_name">DISPLAY NAME</label><input id="display_name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required maxLength={40} aria-invalid={nameError ? true : undefined} aria-describedby={nameError ? 'display-name-error' : undefined} />{nameError && <small id="display-name-error">{nameError}</small>}</div>
        <div className="field"><label htmlFor="username">USERNAME</label><input id="username" value={profile.username} readOnly aria-describedby="username-note" /><small id="username-note">suduel.vercel.app/players/{profile.username} · fixed after sign-up</small></div>
        <div className="field span-2"><label htmlFor="bio">BIO</label><textarea id="bio" rows={3} value={bio} maxLength={BIO_MAX} onChange={(e) => setBio(e.target.value)} aria-describedby="bio-count" /><small id="bio-count">{bio.length} / {BIO_MAX}</small></div>
        <div className="field span-2"><label htmlFor="avatar_url">AVATAR IMAGE URL</label><input id="avatar_url" type="url" value={avatar} onChange={(e) => setAvatar(e.target.value)} placeholder="https://… (optional)" maxLength={2048} /></div>
        <div className="edit-actions span-2"><button className="button button-gold" type="submit">{busy ? 'SAVING…' : 'SAVE CHANGES'}</button><Link to="/profile" className="button button-outline">CANCEL</Link></div>
      </fieldset>
    </form>
  </div>
}
