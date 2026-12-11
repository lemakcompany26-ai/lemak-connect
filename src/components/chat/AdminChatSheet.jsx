
import { useEffect, useRef, useState } from 'react';
import { Loader2, Mail, MessageCircle, Send, ShieldCheck } from 'lucide-react';
import { supabase } from '@/api/supabaseClient';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function AdminChatSheet({ open, onClose, context }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setMessages([{
      role: 'assistant',
      content: "Hi! You're chatting with MoscoPay Support. Ask your question and I'll do my best to help. A human teammate can follow up if needed."
    }]);
    setDraft('');
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async () => {
    const content = draft.trim();
    if (!content || loading) return;

    setDraft('');
    setMessages(prev => [...prev, { role: 'user', content }]);
    setLoading(true);

    try {
      const message = context
        ? `Context: ${String(context).slice(0, 500)}\n\n${content}`
        : content;

      const { data, error } = await supabase.functions.invoke('ai-support', {
        body: { message }
      });

      if (error) throw error;
      if (!data?.reply) {
        throw new Error(data?.error || 'Support did not return a reply.');
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.reply
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: err?.message || 'Sorry, support is temporarily unavailable. Please email developer.mosco.dev@gmail.com or WhatsApp +2349030108446.'
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Drawer open={open} onOpenChange={o => { if (!o) onClose(); }}>
      <DrawerContent className="bg-mk-bg border-mk-border">
        <DrawerHeader className="pb-2 sm:pb-2 text-left">
          <DrawerTitle className="font-heading text-sm font-extrabold text-white uppercase tracking-wide flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            MoscoPay Support
          </DrawerTitle>
          <DrawerDescription className="text-[11px] text-slate-400">
            Instant AI support, 24/7{context ? ` · ${context}` : ''}.
          </DrawerDescription>
        </DrawerHeader>

        <div className="px-4 pb-4 space-y-3">
          <div className="h-[45vh] overflow-y-auto scrollbar-thin space-y-3 pr-1">
            {messages.map((m, i) => (
              <div key={i} className={'flex ' + (m.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div className={'max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ' +
                  (m.role === 'user'
                    ? 'bg-mk-blue text-white rounded-br-sm'
                    : 'bg-amber-400/15 border border-amber-400/30 text-amber-100 rounded-bl-sm')}>
                  {m.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm bg-amber-400/15 border border-amber-400/30 px-4 py-3 flex items-center gap-1.5">
                  {[0, 120, 240].map(delay => (
                    <span key={delay} className="w-2 h-2 rounded-full bg-amber-400/60 animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form className="flex gap-2" onSubmit={e => { e.preventDefault(); send(); }}>
            <Input
              value={draft}
              onChange={e => setDraft(e.target.value.slice(0, 1000))}
              placeholder="Message MoscoPay support…"
              className="bg-mk-card2 border-mk-border text-slate-100 h-11"
            />
            <Button type="submit" size="icon" className="h-11 w-11 bg-amber-400 hover:bg-amber-300 text-slate-900 shrink-0" disabled={loading || !draft.trim()}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </form>

          <div className="grid grid-cols-2 gap-2">
            <a href="mailto:developer.mosco.dev@gmail.com" className="flex items-center justify-center gap-1.5 rounded-xl border border-mk-border bg-mk-card2 px-3 py-2.5 text-[11px] font-bold text-slate-300">
              <Mail className="w-3.5 h-3.5 text-amber-400" /> Email team
            </a>
            <a href="https://wa.me/2349030108446" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 rounded-xl border border-mk-border bg-mk-card2 px-3 py-2.5 text-[11px] font-bold text-slate-300">
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" /> WhatsApp
            </a>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
