import { useState } from 'react';
import { Check, Copy, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Blue verification chat. The buyer's number and verification messages appear
// as solid blue bubbles on the right with one-tap copy; system messages stay
// subtle on the left. `typing` shows the provider is still sending the code.
export default function OtpChatFeed({ messages, emptyHint, highlight, typing }) {
  const [copied, setCopied] = useState(null);

  const copy = (id, text) => {
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    setCopied(id);
    setTimeout(() => setCopied(c => (c === id ? null : c)), 1600);
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin space-y-3 bg-[#F5F9FF] px-4 py-4">
      {messages.length === 0 && !(highlight && highlight.value) && !typing && (
        <div className="h-full flex items-center justify-center px-6">
          <div className="rounded-2xl border border-blue-200 bg-white px-4 py-3 text-xs font-semibold text-blue-700 text-center max-w-[85%]">
            {emptyHint}
          </div>
        </div>
      )}

      {/* The purchased number — the buyer's identity in the chat */}
      {highlight && highlight.value && (
        <div className="flex justify-end">
          <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-blue-600 text-white border border-blue-700 px-4 py-3 shadow-sm">
            <div className="text-[10px] font-extrabold uppercase tracking-wide text-blue-100">
              {highlight.label}
            </div>
            <div className="text-base font-extrabold font-mono break-all select-all mt-1">{highlight.value}</div>
            <Button
              size="sm"
              className="h-8 mt-2 rounded-full px-3 bg-white text-blue-700 hover:bg-blue-50"
              onClick={() => copy('handle', highlight.value)}
            >
              {copied === 'handle'
                ? <><Check className="w-3.5 h-3.5 mr-1" /> Copied</>
                : <><Copy className="w-3.5 h-3.5 mr-1" /> Copy</>}
            </Button>
          </div>
        </div>
      )}

      {messages.map(m => {
        if (m.isOtp || m.senderRole === 'buyer') {
          return (
            <div key={m.id} className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-blue-600 text-white border border-blue-700 px-4 py-3 shadow-sm">
                <div className="text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 text-blue-100">
                  {m.isOtp
                    ? <><KeyRound className="w-3 h-3" /> Verification message</>
                    : (m.senderName || 'You')}
                </div>
                <div className={m.isOtp
                  ? 'text-lg font-extrabold font-mono tracking-widest break-all mt-1 select-all'
                  : 'text-sm font-semibold break-words mt-1'}>
                  {m.content}
                </div>
                {m.isOtp && (
                  <Button
                    size="sm"
                    className="h-8 mt-2 rounded-full px-3 bg-white text-blue-700 hover:bg-blue-50"
                    onClick={() => copy(m.id, m.content)}
                  >
                    {copied === m.id
                      ? <><Check className="w-3.5 h-3.5 mr-1" /> Copied</>
                      : <><Copy className="w-3.5 h-3.5 mr-1" /> Copy code</>}
                  </Button>
                )}
              </div>
            </div>
          );
        }
        return (
          <div key={m.id} className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white border border-blue-100 px-4 py-2.5 shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-wide text-blue-500">
                {m.senderName || 'Lemak Connect'}
              </div>
              <p className="text-xs text-slate-700 mt-0.5 whitespace-pre-wrap break-words">{m.content}</p>
            </div>
          </div>
        );
      })}

      {typing && (
        <div className="flex justify-start">
          <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-white border border-blue-100 px-4 py-3 shadow-sm">
            {[0, 1, 2].map(i => (
              <span
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
            <span className="ml-1 text-[10px] font-semibold text-blue-500">
              Waiting for your code…
            </span>
          </div>
        </div>
      )}
    </div>
  );
}