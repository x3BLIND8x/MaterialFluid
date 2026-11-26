import {useState,lazy,Suspense} from 'react';
import {useMaterialFluid} from './provider';
import {Button} from './controls';
import {AnimatedIcon} from './icons';
import type {NotificationRecord} from './notification-context';
const Textarea=lazy(()=>import('./forms').then(module=>({default:module.Textarea})));
export function NotificationDetails({ notification, compact = false }: { notification: NotificationRecord; compact?: boolean }) {
  const { locale } = useMaterialFluid();
  const fa = locale === "fa";
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const perform = async (action: () => void | Promise<void>) => {
    setBusy(true); setStatus("");
    try { await action(); setStatus(fa ? "انجام شد" : "Done"); }
    catch { setStatus(fa ? "انجام نشد. دوباره تلاش کنید." : "Could not complete the action. Try again."); }
    finally { setBusy(false); }
  };
  return <>
    {!compact && notification.image && <img className="mf-notification-image" src={notification.image.src} alt={notification.image.alt} loading="lazy" />}
    {(notification.action || notification.actions?.length || notification.onReply) ? <div className="mf-notification-actions">
      {notification.action}
      {notification.actions?.map((action, index) => <Button key={index} variant="ghost" size="sm" disabled={busy} leading={action.icon && <AnimatedIcon name={action.icon} size={18} />} onClick={() => { void perform(action.onClick); }}>{action.label}</Button>)}
      {notification.onReply && <Button variant="ghost" size="sm" disabled={busy} leading={<AnimatedIcon name="reply" size={18} />} aria-expanded={replying} onClick={() => setReplying(value => !value)}>{fa ? "پاسخ" : "Reply"}</Button>}
    </div> : null}
    {replying && <form className="mf-notification-reply" onSubmit={event => { event.preventDefault(); const message = reply.trim(); if (!message || busy) return; void perform(async () => { await notification.onReply?.(message); setReply(""); setReplying(false); }); }}>
      <Suspense fallback={<span role="status">{fa ? "در حال آماده‌سازی پاسخ…" : "Loading reply…"}</span>}><Textarea label={fa ? "پاسخ شما" : "Your reply"} value={reply} onChange={event => setReply(event.target.value)} maxLength={500} autoFocus rows={2} /></Suspense>
      <Button variant="primary" size="sm" type="submit" disabled={!reply.trim() || busy}>{fa ? "ارسال" : "Send reply"}</Button>
    </form>}
    {status && <p className="mf-notification-action-status" role="status">{status}</p>}
  </>;
}

