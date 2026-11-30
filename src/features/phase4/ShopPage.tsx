import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/store'
import { BoardSkinPreview } from '../../components/ui/BoardSkin'
import { BOARD_SKINS, isBoardSkin } from '../../components/ui/kit'
import { loadShop, type ShopItem } from './api'
import '../../styles/v3/shop.css'

const RARITY_TONE: Record<string, string> = { RARE: 'tag-blue', EPIC: 'tag-purple', LEGENDARY: 'tag-red' }
const FEATURED = 'solar'
const FEATURED_COPY = 'Hand-riveted gold frame, heavy bevel and warm digits. Every move you make looks expensive.'
type Filter = 'all' | 'board_skin' | 'title'

// Without the catalog (e.g. guests before the read policy lands) the board skins still show from the app's own list.
const FALLBACK: ShopItem[] = Object.entries(BOARD_SKINS).filter(([slug]) => slug !== 'classic')
  .map(([slug, skin]) => ({ id: slug, slug, name: skin.name, category: 'board_skin', description: '', is_default: false, preview: { rarity: skin.rarity } }))

function PriceSoon() { return <span className="price-soon"><i aria-hidden="true" />PRICE COMING SOON</span> }

/** V3 / 11 Shop: catalog only. No prices, currency or purchases until the store opens. */
export default function ShopPage() {
  const userId = useAuth((s) => s.session?.user.id)
  const [items, setItems] = useState<ShopItem[] | null>(null)
  const [owned, setOwned] = useState<Set<string>>(new Set())
  const [filter, setFilter] = useState<Filter>('all')
  useEffect(() => {
    let active = true
    void loadShop(userId).then((d) => { if (active) { setItems(d.items.length ? d.items : FALLBACK); setOwned(d.owned) } }).catch(() => { if (active) setItems(FALLBACK) })
    return () => { active = false }
  }, [userId])
  const catalog = useMemo(() => (items ?? FALLBACK).filter((i) => !i.is_default), [items])
  const featured = catalog.find((i) => i.slug === FEATURED)
  const skins = catalog.filter((i) => i.category === 'board_skin' && i.slug !== FEATURED && isBoardSkin(i.slug))
  const titles = catalog.filter((i) => i.category === 'title')
  const rarity = (i: ShopItem) => (isBoardSkin(i.slug) ? BOARD_SKINS[i.slug].rarity : i.preview?.rarity) ?? ''
  const name = (i: ShopItem) => isBoardSkin(i.slug) ? BOARD_SKINS[i.slug].name : i.name
  const preview = (i: ShopItem) => `/locker?item=${encodeURIComponent(i.slug)}${i.category === 'title' ? '&tab=title' : ''}`
  const show = (f: Filter) => filter === 'all' || filter === f

  return <div className="shop-v3">
    <header className="shop-head"><div><span className="mono-label yellow">STORE OPENING SOON</span><h1>SHOP</h1></div><span className="coins-soon"><i aria-hidden="true" /><b aria-hidden="true">—</b>COINS COMING SOON</span></header>

    {featured && isBoardSkin(featured.slug) && show('board_skin') && <section className="shop-featured" aria-labelledby="featured-title">
      <div className="featured-copy">
        <div className="featured-tags"><span className="tag tag-gold">FEATURED</span><span className="tag tag-purple">{rarity(featured)} · BOARD SKIN</span></div>
        <h2 id="featured-title">{name(featured).split(' ').map((w) => <span key={w}>{w}</span>)}</h2>
        <p>{FEATURED_COPY}</p>
        <div className="featured-actions">{owned.has(featured.id) ? <span className="tag tag-green">OWNED</span> : <PriceSoon />}<Link to={preview(featured)} className="button button-outline">PREVIEW IN LOCKER</Link></div>
      </div>
      <div className="featured-art" aria-hidden="true"><BoardSkinPreview skin={featured.slug} /></div>
    </section>}

    <div className="shop-section-head"><h2>{filter === 'title' ? 'TITLES' : 'BOARD SKINS'}</h2>
      <div className="shop-filter" role="tablist" aria-label="Filter the shop">{([['all', 'ALL'], ['board_skin', 'BOARDS'], ['title', 'TITLES']] as [Filter, string][]).map(([value, label]) =>
        <button key={value} role="tab" aria-selected={filter === value} className={filter === value ? 'is-on' : ''} onClick={() => setFilter(value)}>{label}</button>)}</div>
    </div>

    {show('board_skin') && <ul className="shop-grid">{skins.map((i) => { const r = rarity(i); return <li key={i.id} className={`shop-card skin-card-${i.slug}`}>
      <div className="shop-card-art">{isBoardSkin(i.slug) && <BoardSkinPreview skin={i.slug} label={`${name(i)} board skin preview`} />}</div>
      <div className="shop-card-title"><h3>{name(i).toUpperCase()}</h3>{r && <span className={`tag ${RARITY_TONE[r] ?? 'tag-muted'}`}>{r}</span>}</div>
      {owned.has(i.id) ? <span className="tag tag-green">OWNED</span> : <PriceSoon />}
      <Link to={preview(i)} className="button button-outline shop-preview">PREVIEW</Link>
    </li> })}</ul>}

    {show('title') && titles.length > 0 && <>{filter === 'all' && <h2 className="shop-subhead">TITLES</h2>}
      <ul className="shop-titles">{titles.map((i) => <li key={i.id}>
        <Link to={preview(i)} className="title-chip" style={i.preview?.color ? { ['--title-color' as string]: i.preview.color } : undefined}>{i.name.toUpperCase()}</Link>
        {owned.has(i.id) ? <span className="tag tag-green">OWNED</span> : <PriceSoon />}
      </li>)}</ul></>}
  </div>
}
