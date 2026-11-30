import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Check, Lock } from 'lucide-react'
import { useAuth } from '../auth/store'
import { Alert } from '../../components/ui/Feedback'
import { Loader } from '../../components/ui/Loader'
import { BoardSkinPreview } from '../../components/ui/BoardSkin'
import { BOARD_SKINS, isBoardSkin, type BoardSkinId } from '../../components/ui/kit'
import { Avatar } from '../../components/Avatar'
import { equipCosmetic, loadLocker } from './api'
import '../../styles/v3/social.css'

type Item = { id: string; name: string; slug: string; category: string; description: string; is_default: boolean }
type Equipped = { board_skin_id: string | null; title_id: string | null }
const TABS: [string, string][] = [['board_skin', 'BOARDS'], ['title', 'TITLES'], ['profile_border', 'FRAMES'], ['effect', 'EFFECTS']]
const RARITY_TONE: Record<string, string> = { DEFAULT: 'tag-muted', RARE: 'tag-blue', EPIC: 'tag-purple', LEGENDARY: 'tag-gold' }
const date = (iso?: string) => iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : null

// Display names follow the V3 catalog by slug (Solar ships as "Gold Rush"); the DB rename comes with Phase 4.
const displayName = (item: Item) => isBoardSkin(item.slug) ? BOARD_SKINS[item.slug].name : item.name

/** V3 / 10 Locker: loadout preview plus the owned collection. Equipping uses the existing equip_cosmetic RPC. */
export default function LockerPage() {
  const { session, profile } = useAuth()
  const [params] = useSearchParams()
  const wanted = params.get('item')
  const [tab, setTab] = useState(params.get('tab') === 'title' ? 'title' : 'board_skin')
  const [data, setData] = useState<{ items: Item[]; owned: Set<string>; unlockedAt: Map<string, string>; equipped: Equipped | null } | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!session) return
    let active = true
    void loadLocker(session.user.id).then((d) => { if (active) setData({ items: d.items as Item[], owned: d.owned, unlockedAt: d.unlockedAt, equipped: d.equipped as Equipped | null }) }).catch((failure) => { if (active) setError(failure instanceof Error ? failure.message : 'Locker unavailable.') })
    return () => { active = false }
  }, [session])
  const tabs = useMemo(() => TABS.filter(([category]) => data?.items.some((i) => i.category === category)), [data])
  const visible = useMemo(() => (data?.items ?? []).filter((i) => i.category === tab).sort((a, b) => Number(b.is_default) - Number(a.is_default) || Number(data!.owned.has(b.id)) - Number(data!.owned.has(a.id))), [data, tab])
  if (!data) return error ? <div className="locker-v3"><Alert>{error}</Alert></div> : <Loader label="LOADING LOCKER…" />
  const equippedId = tab === 'board_skin' ? data.equipped?.board_skin_id : tab === 'title' ? data.equipped?.title_id : null
  // ?item=<slug> (from the Shop's Preview) selects that item until the player picks another.
  const current = visible.find((i) => i.id === selected) ?? visible.find((i) => !!wanted && i.slug === wanted) ?? visible.find((i) => i.id === equippedId) ?? visible[0]
  const ownedCount = visible.filter((i) => data.owned.has(i.id)).length
  async function equip(item: Item) {
    setError(null); setBusy(true)
    try {
      await equipCosmetic(item.id)
      setData((d) => d && { ...d, equipped: { board_skin_id: d.equipped?.board_skin_id ?? null, title_id: d.equipped?.title_id ?? null, ...(item.category === 'board_skin' ? { board_skin_id: item.id } : { title_id: item.id }) } })
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not equip item.') } finally { setBusy(false) }
  }
  const skinOf = (item: Item): BoardSkinId => isBoardSkin(item.slug) ? item.slug : 'classic'
  const rarity = (item: Item) => isBoardSkin(item.slug) ? BOARD_SKINS[item.slug].rarity : item.is_default ? 'DEFAULT' : 'RARE'
  const isOwned = current ? data.owned.has(current.id) : false
  const isEquipped = current?.id === equippedId

  return <div className="locker-v3">
    <header className="social-head"><span className="mono-label yellow">LOADOUT</span><h1>LOCKER</h1></header>
    {error && <Alert>{error}</Alert>}
    <div className="locker-grid">
      {current && <section className={`locker-preview rarity-${rarity(current).toLowerCase()}`} aria-label={`${displayName(current)} preview`}>
        <div className="locker-preview-top"><span className="mono-label">PREVIEW</span><span className={`tag ${RARITY_TONE[rarity(current)]}`}>{rarity(current)}</span></div>
        {tab === 'board_skin'
          ? <BoardSkinPreview skin={skinOf(current)} label={`${displayName(current)} board skin preview`} />
          : <div className="nameplate"><Avatar name={profile?.username ?? 'PLAYER'} url={profile?.avatar_url} size={64} /><div><strong>{(profile?.display_name ?? 'PLAYER').toUpperCase()}</strong><span className="tag tag-gold">{displayName(current).toUpperCase()}</span></div></div>}
        <h2>{displayName(current).toUpperCase()}</h2>
        <p>{isOwned ? `Owned${date(data.unlockedAt.get(current.id)) ? ` · unlocked ${date(data.unlockedAt.get(current.id))}` : ''}` : current.description}</p>
        <button className="button button-gold" disabled={!isOwned || isEquipped || busy} onClick={() => void equip(current)}>{isEquipped ? <><Check size={16} aria-hidden="true" /> EQUIPPED</> : isOwned ? (tab === 'board_skin' ? 'EQUIP SKIN' : 'EQUIP TITLE') : <><Lock size={16} aria-hidden="true" /> NOT OWNED</>}</button>
      </section>}
      <section className="locker-collection" aria-label="Collection">
        <div className="locker-tabs-row">
          <div role="tablist" aria-label="Cosmetic type" className="locker-tabs-v3">{tabs.map(([value, label]) => <button key={value} role="tab" aria-selected={tab === value} className={tab === value ? 'is-on' : ''} onClick={() => { setTab(value); setSelected(null) }}>{label}</button>)}</div>
          <span className="mono-label">{ownedCount} / {visible.length} OWNED</span>
        </div>
        <ul className={`locker-items cat-${tab}`}>{visible.map((item) => {
          const owned = data.owned.has(item.id), equipped = item.id === equippedId, isSelected = item.id === current?.id
          return <li key={item.id}><button className={`locker-item${isSelected ? ' is-selected' : ''}${owned ? '' : ' is-locked'}`} aria-pressed={isSelected} onClick={() => setSelected(item.id)}>
            {tab === 'board_skin' ? <span className="locker-thumb"><BoardSkinPreview skin={skinOf(item)} label={displayName(item)} />{!owned && <span className="lock-badge" aria-hidden="true"><Lock size={18} /></span>}{equipped && <span className="equipped-badge" aria-hidden="true"><Check size={18} /></span>}</span>
              : <span className="title-chip"><span className={`tag ${owned ? 'tag-gold' : 'tag-muted'}`}>{displayName(item).toUpperCase()}</span></span>}
            <strong>{displayName(item).toUpperCase()}</strong>
            <small className={equipped ? 'green' : isSelected ? 'yellow' : owned ? 'blue' : ''}>{equipped ? 'EQUIPPED' : isSelected ? 'SELECTED' : owned ? 'OWNED' : 'NOT OWNED'}</small>
          </button></li>
        })}</ul>
      </section>
    </div>
  </div>
}
