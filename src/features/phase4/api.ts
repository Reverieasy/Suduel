import type { SupabaseClient } from '@supabase/supabase-js'
import { requireBackend } from '../../lib/supabase'

const client = () => requireBackend() as unknown as SupabaseClient
export type AccountSummary = { username: string; display_name: string; avatar_url: string | null }
export type LeaderboardEntry = { user_id: string; rating: number; rank_tier: string; ranked_matches: number; profiles: AccountSummary | null }

export async function loadLocker(userId: string) {
  const db = client()
  const [items, inventory, equipped] = await Promise.all([
    db.from('cosmetic_items').select('*').order('category').order('name'),
    db.from('player_inventory').select('item_id,unlocked_at').eq('user_id', userId),
    db.from('player_equipped_cosmetics').select('*').eq('user_id', userId).maybeSingle(),
  ])
  if (items.error || inventory.error || equipped.error) throw new Error('The locker could not be loaded.')
  const rows = (inventory.data ?? []) as { item_id: string; unlocked_at: string }[]
  return { items: items.data ?? [], owned: new Set(rows.map((item) => item.item_id)), unlockedAt: new Map(rows.map((item) => [item.item_id, item.unlocked_at])), equipped: equipped.data }
}

export async function equipCosmetic(itemId: string) {
  const { error } = await client().rpc('equip_cosmetic', { p_item: itemId })
  if (error) throw new Error(error.message)
}

export async function loadLeaderboard() {
  const { data, error } = await client().from('player_ratings').select('user_id,rating,rank_tier,ranked_matches,current_streak,best_streak,profiles!inner(username,display_name,avatar_url)').order('rating', { ascending: false }).range(0, 99).overrideTypes<LeaderboardEntry[], {merge:false}>()
  if (error) throw new Error('The leaderboard could not be loaded.')
  return data ?? []
}

export async function loadFeed() {
  const { data, error } = await client().from('community_posts').select('*,profiles(username,display_name,avatar_url),post_reactions(user_id),post_comments(id,body,created_at,author_id,profiles(username,display_name))').is('deleted_at', null).order('created_at', { ascending: false }).range(0, 19)
  if (error) throw new Error('The community feed could not be loaded.')
  return data ?? []
}

export async function createPost(kind: string, body: string) {
  const { error } = await client().rpc('create_community_post', { p_kind: kind, p_body: body, p_match: null, p_achievement: null })
  if (error) throw new Error(error.message)
}

export async function toggleReaction(postId: string, userId: string, reacted: boolean) {
  const db = client()
  const result = reacted ? await db.from('post_reactions').delete().eq('post_id', postId).eq('user_id', userId) : await db.from('post_reactions').insert({ post_id: postId, user_id: userId })
  if (result.error) throw new Error(result.error.message)
}

export type PublicTopPlayer = { username: string; rating: number }
/** Public top 10 (username + rating only) via the public_top_players RPC. Throws if the RPC is unavailable. */
export async function loadPublicTopPlayers() {
  const { data, error } = await client().rpc('public_top_players')
  if (error) throw new Error('Public standings are unavailable.')
  return (data ?? []) as PublicTopPlayer[]
}

export type LeaderboardExtras = { stats: Map<string, { wins: number; losses: number; total: number }>; titles: Map<string, string> }
/** Win/loss records (player_stats) and equipped title names for leaderboard rows. Missing data is simply absent. */
export async function loadLeaderboardExtras(userIds: string[]): Promise<LeaderboardExtras> {
  const db = client()
  const stats = new Map<string, { wins: number; losses: number; total: number }>(), titles = new Map<string, string>()
  if (!userIds.length) return { stats, titles }
  const [s, e] = await Promise.all([
    db.from('player_stats').select('user_id,wins,losses,total_matches').in('user_id', userIds),
    db.from('player_equipped_cosmetics').select('user_id,title_id').in('user_id', userIds).not('title_id', 'is', null),
  ])
  for (const r of (s.data ?? []) as { user_id: string; wins: number; losses: number; total_matches: number }[]) stats.set(r.user_id, { wins: r.wins, losses: r.losses, total: r.total_matches })
  const titleIds = [...new Set(((e.data ?? []) as { title_id: string }[]).map((r) => r.title_id))]
  if (titleIds.length) {
    const items = ((await db.from('cosmetic_items').select('id,name').in('id', titleIds)).data ?? []) as { id: string; name: string }[]
    for (const r of (e.data ?? []) as { user_id: string; title_id: string }[]) { const name = items.find((i) => i.id === r.title_id)?.name; if (name) titles.set(r.user_id, name) }
  }
  return { stats, titles }
}

/** 1-based rank among ranked players (ranked_matches > 0), or null if the player is unranked or the count fails. */
export async function loadMyRank(userId: string): Promise<{ rank: number; rating: number; tier: string } | null> {
  const db = client()
  const mine = await db.from('player_ratings').select('rating,rank_tier,ranked_matches').eq('user_id', userId).maybeSingle()
  const row = mine.data as { rating: number; rank_tier: string; ranked_matches: number } | null
  if (!row || !row.ranked_matches) return null
  const { count, error } = await db.from('player_ratings').select('user_id', { count: 'exact', head: true }).gt('ranked_matches', 0).gt('rating', row.rating)
  return error || count === null ? null : { rank: count + 1, rating: row.rating, tier: row.rank_tier }
}

/** Shop catalog. Guests read it through the cosmetics_guest_read policy (Phase 4); owned items only when signed in. */
export async function loadShop(userId?: string) {
  const db = client()
  const [items, inventory] = await Promise.all([
    db.from('cosmetic_items').select('id,slug,name,category,description,is_default,preview').order('category').order('name'),
    userId ? db.from('player_inventory').select('item_id').eq('user_id', userId) : Promise.resolve({ data: [], error: null }),
  ])
  if (items.error || inventory.error) throw new Error('The shop catalog could not be loaded.')
  return { items: (items.data ?? []) as ShopItem[], owned: new Set(((inventory.data ?? []) as { item_id: string }[]).map((r) => r.item_id)) }
}
export type ShopItem = { id: string; slug: string; name: string; category: string; description: string; is_default: boolean; preview: { color?: string; rarity?: string } | null }
