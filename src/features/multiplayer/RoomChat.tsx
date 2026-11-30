import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MessageCircle, Send, X } from 'lucide-react'
import { Avatar } from '../../components/Avatar'
import { supabase } from '../../lib/supabase'
import { loadChat, sendChat, type ChatMessage } from './chat'
import type { RoomPlayer } from './types'

export function RoomChat({roomId,userId,players,online}: {roomId:string;userId:string;players:RoomPlayer[];online:boolean}) {
  const [open,setOpen]=useState(false), [messages,setMessages]=useState<ChatMessage[]>([]), [draft,setDraft]=useState(''), [sendError,setSendError]=useState(''), [syncError,setSyncError]=useState(''), [sending,setSending]=useState(false)
  const [unread,setUnread]=useState(0), [preview,setPreview]=useState<ChatMessage|null>(null)
  const trigger=useRef<HTMLButtonElement>(null), input=useRef<HTMLTextAreaElement>(null), list=useRef<HTMLDivElement>(null), pending=useRef<{body:string;id:string}|null>(null), sendingRef=useRef(false)
  const isOpen=useRef(false)
  function merge(incoming:ChatMessage[]) {setMessages(current=>Array.from(new Map([...current,...incoming].map(message=>[message.id,message])).values()).sort((a,b)=>a.id-b.id).slice(-50))}
  useEffect(()=>{
    let active=true, loading=false, initialized=false, refreshAgain=false
    const seen=new Set<number>()
    async function refresh() {
      if(loading){refreshAgain=true;return}
      loading=true
      try {
        const data=await loadChat(roomId)
        if(active){
          const incoming=data.filter(message=>message.room_id===roomId&&!seen.has(message.id)&&message.user_id!==userId)
          for(const message of data)seen.add(message.id)
          // Existing history establishes the baseline; reconnect/poll duplicates never notify.
          if(initialized&&!isOpen.current&&incoming.length){
            setUnread(count=>count+incoming.length)
            setPreview(incoming.at(-1)!)
          }
          initialized=true
          merge(data);setSyncError('')
        }
      }
      catch {if(active)setSyncError('Chat could not sync. Retrying…')}
      finally {loading=false;if(active&&refreshAgain){refreshAgain=false;void refresh()}}
    }
    void refresh()
    const channel=supabase?.channel(`room-chat:${roomId}`).on('postgres_changes',{event:'INSERT',schema:'public',table:'room_chat_messages',filter:`room_id=eq.${roomId}`},()=>void refresh()).subscribe(status=>{if(status==='SUBSCRIBED')void refresh()})
    const timer=window.setInterval(()=>void refresh(),3000)
    return ()=>{active=false;window.clearInterval(timer);if(channel)void supabase?.removeChannel(channel)}
  },[roomId,userId])
  useEffect(()=>{if(open)input.current?.focus()},[open])
  useEffect(()=>{
    if(!preview)return
    const timer=window.setTimeout(()=>setPreview(null),5000)
    return ()=>window.clearTimeout(timer)
  },[preview])
  useEffect(()=>{list.current?.scrollTo({top:list.current.scrollHeight})},[messages,open])
  function show() {isOpen.current=true;setOpen(true);setUnread(0);setPreview(null)}
  function close() {isOpen.current=false;setOpen(false);trigger.current?.focus()}
  async function send() {
    const body=draft.trim()
    if(!body||!online||sendingRef.current)return
    sendingRef.current=true;setSending(true);setSendError('')
    const request=pending.current?.body===body?pending.current:{body,id:crypto.randomUUID()}
    pending.current=request
    try {const message=await sendChat(roomId,body,request.id);merge([message]);setDraft('');pending.current=null}
    catch(failure) {setSendError(failure instanceof Error?failure.message:typeof failure==='object'&&failure&&'message' in failure?String(failure.message):'Message could not be sent. Try again.')}
    finally {sendingRef.current=false;setSending(false);input.current?.focus()}
  }
  const error=sendError||syncError
  const rival=players.find(player=>player.user_id!==userId)
  const nameOf=(id:string)=>players.find(player=>player.user_id===id)?.username??'Opponent'
  const time=(iso:string)=>{const d=new Date(iso);return Number.isNaN(d.getTime())?'':d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
  // V3 / 77 chat panel and 81 new-message toast. Sync, retry and notification logic are unchanged.
  return <><button ref={trigger} className="icon-button room-chat-trigger" aria-label="Opponent chat" aria-expanded={open} aria-describedby={unread?`chat-unread-${roomId}`:undefined} onClick={()=>open?close():show()}><MessageCircle size={17}/>{unread>0&&<><span className="chat-unread-dot" aria-hidden="true">{unread>9?'9+':unread}</span><span id={`chat-unread-${roomId}`} className="sr-only">Unread messages</span></>}</button>{!open&&preview&&createPortal(<aside className="chat-preview" role="status" aria-live="polite" aria-atomic="true">
    <button className="chat-preview-message" aria-label="Open unread opponent message" onClick={show}><Avatar name={nameOf(preview.user_id)} tone="red" size={32}/><span><strong>@{nameOf(preview.user_id)}</strong><p>{preview.body}</p></span></button><button className="icon-button chat-preview-dismiss" aria-label="Dismiss message preview" onClick={()=>setPreview(null)}><X size={14}/></button>
  </aside>,document.body)}{open&&createPortal(<section className="room-chat" role="dialog" aria-label="Opponent chat" aria-modal="true" onKeyDown={event=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();close();return}
    // Group E: keep Tab inside the chat while it's open.
    if(event.key==='Tab'){const items=[...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),textarea,a[href],[tabindex]:not([tabindex="-1"])')];if(!items.length)return;const first=items[0],last=items[items.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}}}>
    <header>{rival&&<Avatar name={rival.username} url={rival.avatar_url} tone="red" size={36}/>}<div><strong>CHAT · {(rival?.username??'OPPONENT').toUpperCase()}</strong><small>Only players in this room</small></div><button className="icon-button" aria-label="Close chat" onClick={close}><X size={17}/></button></header>
    <div className="room-chat-messages" ref={list} role="log" aria-label="Chat messages" aria-live="polite" aria-relevant="additions">{messages.length?messages.map(message=>{const own=message.user_id===userId;return <div className={`chat-message${own?' chat-own':''}`} key={message.id}><span className="sr-only">{own?'You':`@${nameOf(message.user_id)}`}: </span><p>{message.body}</p><time dateTime={message.created_at}>{time(message.created_at)}</time></div>}):<p className="chat-empty">Say hello to your opponent.</p>}</div>
    {(!online||error)&&<p className="chat-error" id={`chat-error-${roomId}`} role="status">{!online?'Reconnecting. Your draft is saved.':error}</p>}
    <form onSubmit={event=>{event.preventDefault();void send()}}><label className="sr-only" htmlFor={`chat-${roomId}`}>Message your opponent</label><textarea id={`chat-${roomId}`} ref={input} aria-describedby={!online||error?`chat-error-${roomId}`:undefined} aria-invalid={sendError?true:undefined} value={draft} maxLength={300} rows={1} placeholder="Say something…" onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();void send()}}}/><button className="chat-send" aria-label="Send message" disabled={!draft.trim()||sending||!online}><Send size={16}/></button>{draft.length>250&&<small className="chat-count">{draft.length}/300</small>}</form>
  </section>,document.body)}</>
}
