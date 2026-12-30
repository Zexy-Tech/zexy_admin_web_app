'use client';

import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { LifeBuoy } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyStatePlaceholder } from '@/components/ui/empty-state-placeholder';
import { apiErrorMessage } from '@/lib/api/auth';
import { supportApi, type SupportMessage } from '@/lib/api/support';
import { cn } from '@/lib/utils';

const REFRESH_MS = 15000; // ponytail: polling, use the Firestore relay if support gets busy
const MAX_LENGTH = 1000; // same limit as the apps

const time = (value: string) => format(new Date(value), 'd MMM, h:mm a');
const text = (m: SupportMessage) => m.body || `[${m.message_type}]`;

export default function SupportPage() {
  const [supportUid, setSupportUid] = useState<number | null>(null);
  const [threads, setThreads] = useState<SupportMessage[] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [messages, setMessages] = useState<SupportMessage[] | null>(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supportApi
      .supportUid()
      .then(setSupportUid)
      .catch((e) => setError(apiErrorMessage(e, 'Failed to load support messages')));
  }, []);

  useEffect(() => {
    let stale = false; // another thread was opened before this response arrived
    const load = () => {
      if (document.hidden) return;
      supportApi
        .threads()
        .then((t) => {
          if (stale) return;
          setThreads(t);
          setError('');
        })
        .catch((e) => !stale && setError(apiErrorMessage(e, 'Failed to load support messages')));
      if (selected !== null) {
        supportApi
          .thread(selected)
          .then((m) => !stale && setMessages(m))
          .catch((e) => !stale && setError(apiErrorMessage(e, 'Failed to load this thread')));
      }
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      stale = true;
      clearInterval(timer);
    };
  }, [selected, reloadKey]);

  const lastId = messages?.at(-1)?.id;
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [lastId]);

  const partner = (m: SupportMessage) =>
    m.sender_uid === supportUid
      ? { uid: m.receiver_uid, name: m.receiver_name || m.receiver_username || `User #${m.receiver_uid}` }
      : { uid: m.sender_uid, name: m.sender_name || m.sender_username || `User #${m.sender_uid}` };

  const open = (uid: number) => {
    if (uid === selected) return;
    setMessages(null);
    setReply('');
    setSelected(uid);
  };

  const send = async () => {
    const body = reply.trim();
    if (!body || sending || selected === null) return;
    setSending(true);
    try {
      await supportApi.send(selected, body);
      setReply('');
      setReloadKey((key) => key + 1);
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Failed to send the reply'));
    } finally {
      setSending(false);
    }
  };

  const ready = threads !== null && supportUid !== null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Support</h1>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {!ready ? (
        !error && <div className="py-16 text-center text-muted-foreground">Loading messages...</div>
      ) : threads.length === 0 ? (
        <EmptyStatePlaceholder icon={LifeBuoy} title="No support messages" />
      ) : (
        <Card className="grid h-[calc(100vh-13rem)] min-h-96 grid-cols-[18rem_1fr] gap-0 overflow-hidden rounded-md p-0 shadow-none">
          <ul className="divide-y overflow-y-auto border-r">
            {threads.map((m) => {
              const { uid, name } = partner(m);
              return (
                <li key={uid}>
                  <button
                    type="button"
                    onClick={() => open(uid)}
                    aria-current={uid === selected}
                    className={cn('w-full space-y-1 p-3 text-left hover:bg-accent', uid === selected && 'bg-accent')}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{name}</span>
                      {m.sender_uid !== supportUid && <Badge>Needs reply</Badge>}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{text(m)}</span>
                    <span className="block text-[11px] text-muted-foreground">{time(m.created_at)}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {selected === null ? (
            <div className="grid place-items-center text-sm text-muted-foreground">Select a thread to read it</div>
          ) : (
            <div className="flex min-h-0 flex-col">
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages === null ? (
                  <p className="text-center text-sm text-muted-foreground">Loading...</p>
                ) : (
                  messages.map((m) => {
                    const mine = m.sender_uid === supportUid;
                    return (
                      <div key={m.id} className={cn('max-w-[75%]', mine && 'ml-auto text-right')}>
                        <p
                          className={cn(
                            'inline-block whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-left text-sm',
                            mine ? 'bg-primary text-primary-foreground' : 'bg-muted'
                          )}
                        >
                          {text(m)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{time(m.created_at)}</p>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>
              <form
                className="flex items-end gap-2 border-t p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
              >
                <textarea
                  aria-label="Reply"
                  value={reply}
                  maxLength={MAX_LENGTH}
                  rows={2}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  placeholder="Reply as Zexy Support"
                  className="flex-1 resize-none rounded-md border bg-background px-3 py-2 text-sm"
                />
                <Button type="submit" disabled={sending || !reply.trim()}>
                  {sending ? 'Sending...' : 'Send'}
                </Button>
              </form>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
