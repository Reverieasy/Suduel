import type { SupabaseClient } from '@supabase/supabase-js'
import { requireBackend } from '../../lib/supabase'

const client = () => requireBackend() as unknown as SupabaseClient
export type AccountSummary = { username: string; display_name: string; avatar_url: string | null }
export type LeaderboardEntry = { user_id: string; rating: number; rank_tier: string; ranked_matches: number; placement_games: number; shield_losses: number; profiles: AccountSummary | null }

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

/** Top 100 placed players (5+ placement series), excluding accounts hidden from public lists. */
export async function loadLeaderboard() {
  const { data, error } = await client().from('player_ratings').select('user_id,rating,rank_tier,ranked_matches,placement_games,shield_losses,current_streak,best_streak,profiles!inner(username,display_name,avatar_url,hidden_from_public)')
    .gte('placement_games', 5).eq('profiles.hidden_from_public', false).order('rating', { ascending: false }).range(0, 99).overrideTypes<LeaderboardEntry[], {merge:false}>()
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

/** Your ladder position among placed, visible players, or null while you're placing (or if the count fails). */
export async function loadMyRank(userId: string): Promise<{ rank: number; row: { rating: number; rank_tier: string; placement_games: number; shield_losses: number } } | null> {
  const db = client()
  const mine = await db.from('player_ratings').select('rating,rank_tier,placement_games,shield_losses').eq('user_id', userId).maybeSingle()
  const row = mine.data as { rating: number; rank_tier: string; placement_games: number; shield_losses: number } | null
  if (!row || row.placement_games < 5) return null
  const { count, error } = await db.from('player_ratings').select('user_id,profiles!inner(hidden_from_public)', { count: 'exact', head: true })
    .gte('placement_games', 5).eq('profiles.hidden_from_public', false).gt('rating', row.rating)
  return error || count === null ? null : { rank: count + 1, row }
}

/** Ladder movement over p_days (top 100 placed, visible players): position now vs then. */
export async function loadMovement(days: number) {
  const { data, error } = await client().rpc('leaderboard_movement', { p_days: days })
  if (error) throw new Error('Rank movement is unavailable.')
  return new Map(((data ?? []) as { user_id: string; position_now: number; position_then: number }[]).map((r) => [r.user_id, { now: r.position_now, then: r.position_then }]))
}

export type FormResult = 'W' | 'L' | 'D'
/** Public last-N results (W/L/D + date only), newest first. */
export async function loadRecentResults(username: string, limit = 10): Promise<{ result: FormResult; played_at: string }[]> {
  const { data, error } = await client().rpc('player_recent_results', { p_username: username, p_limit: limit })
  if (error) throw new Error('Recent results are unavailable.')
  return (data ?? []) as { result: FormResult; played_at: string }[]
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
