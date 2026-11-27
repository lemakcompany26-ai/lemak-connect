import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  CalendarClock,
  Check,
  Copy,
  Loader2,
  ShieldCheck,
  Timer
} from 'lucide-react';

import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useApp } from '@/lib/AppContext';
import { formatNaira } from '@/lib/format';
import OtpChatFeed from '@/components/vnum/OtpChatFeed';
import AdminChatSheet from '@/components/chat/AdminChatSheet';

const STATUS_LABELS = {
  active: 'Waiting for verification code…',
  completed: 'Verification code received',
  cancelled: 'Cancelled — refunded',
  expired: 'Expired — refunded'
};

const POLL_MS = 4000;

export default function VirtualNumberOrder() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { refresh } = useApp();

  const [order, setOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [copied, setCopied] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const load = useCallback(async () => {
    if (!orderId) {
      setOrder(false);
      return;
    }

    try {
      const res = await base44.functions.invoke('virtualNumbers', {
        action: 'vn_order',
        rentalId: orderId
      });
      const data = res?.data || res;

      if (!data?.success) {
        setOrder(false);
        return;
      }

      setOrder(data.order || false);
      setMessages(Array.isArray(data.messages) ? data.messages : []);
    } catch (error) {
      console.error('VN ORDER LOAD ERROR:', error);
      setOrder(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Poll the provider every 3 seconds while the number is active. The
  // response carries the full chat, so a code appears instantly on arrival.
  useEffect(() => {
    if (!order || order.status !== 'active') return;

    let stopped = false;
    let timer = null;

    const tick = async () => {
      if (stopped) return;

      try {
        const res = await base44.functions.invoke('virtualNumbers', {
          action: 'checkOtp',
          rentalId: order.id
        });
        const data = res?.data || res;

        if (!stopped && data?.success && data.order) {
          setOrder(data.order);
          setMessages(Array.isArray(data.messages) ? data.messages : []);

          if (data.justReceived) {
            toast({ title: 'Verification code received 🔑' });
          }
        }
      } catch (error) {
        // Keep the chat open and retry on the next tick.
      }

      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };

    tick();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [order?.id, order?.status]);

  const remaining = order?.expiresAt
    ? Math.max(0, new Date(order.expiresAt).getTime() - now)
    : 0;

  const mm = String(Math.floor(remaining / 60000)).padStart(2, '0');
  const ss = String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0');

  const isActive = order?.status === 'active';
  const isRent = order?.product === 'rent';
  const isEmail = order?.product === 'email';
  const isRefunded = order?.refundStatus === 'REFUNDED';
  const canCancel = isActive && !order?.otpReceived && !isRent;

  const statusLabel = !order
    ? ''
    : isRefunded && !isActive
      ? 'Refunded to your wallet'
      : STATUS_LABELS[order.status] || order.status;

  const expiryDate = order?.expiresAt
    ? new Date(order.expiresAt).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
    : '';

  const serviceLabel = order
    ? String(order.service || '').replace(/\s*\(.*\)\s*$/, '')
    : '';

  const copyHandle = async () => {
    if (!order?.handle) return;

    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(order.handle);
      }
    } catch (error) {
      console.error('COPY ERROR:', error);
    }

    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const cancelRequest = async () => {
    if (!order?.id || busy) return;

    setBusy(true);

    try {
      const res = await base44.functions.invoke('virtualNumbers', {
        action: 'cancel',
        rentalId: order.id
      });
      const data = res?.data || res;

      if (!data?.success) {
        throw new Error(data?.error || 'Unable to cancel this request.');
      }

      toast({
        title: 'Cancelled and refunded',
        description:
          data.message || 'Your refund has been credited to your wallet.'
      });

      setConfirmCancel(false);
      await refresh();
      await load();
    } catch (error) {
      const errorData = error?.response?.data;

      toast({
        title: 'Cannot cancel',
        description:
          errorData?.error ||
          error?.message ||
          'Unable to cancel this request.',
        variant: 'destructive'
      });

      setConfirmCancel(false);
    } finally {
      setBusy(false);
    }
  };

  if (order === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  if (order === false) {
    return (
      <div className="mx-auto max-w-2xl space-y-3 rounded-3xl border border-blue-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-500">
          We couldn't find this order. It may belong to another account.
        </p>

        <Button
          variant="outline"
          className="border-blue-200 text-blue-700"
          onClick={() => navigate('/app/virtual-numbers')}
        >
          Back to Virtual Numbers
        </Button>
      </div>
    );
  }

  const emptyHint = isActive
    ? 'Your verification code will appear here the moment the provider delivers it.'
    : 'This order has ended.';

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <button
        onClick={() => navigate('/app/virtual-numbers')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-blue-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Virtual Numbers
      </button>

      <div className="flex h-[calc(100dvh-13rem)] min-h-[520px] flex-col overflow-hidden rounded-3xl border border-blue-200 bg-white shadow-sm">
        {/* HEADER */}
        <div className="bg-blue-600 px-4 pb-3 pt-4 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate font-heading text-lg font-extrabold capitalize">
                {serviceLabel}
              </h1>
              <p className="mt-0.5 font-mono text-[11px] font-bold text-blue-100">
                {order.rentalRef}
              </p>
            </div>

            {isActive && !isRent && (
              <div className="shrink-0 rounded-xl bg-white/15 px-3 py-1.5 text-center">
                <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wide text-blue-100">
                  <Timer className="h-3 w-3" />
                  {remaining > 0 ? 'Time left' : 'Expiring'}
                </div>
                <div className="font-mono text-sm font-extrabold tabular-nums text-white">
                  {mm}:{ss}
                </div>
              </div>
            )}

            {isActive && isRent && (
              <div className="shrink-0 rounded-xl bg-white/15 px-3 py-1.5 text-center">
                <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wide text-blue-100">
                  <CalendarClock className="h-3 w-3" />
                  Rented until
                </div>
                <div className="mt-0.5 text-xs font-extrabold text-white">
                  {expiryDate}
                </div>
              </div>
            )}
          </div>

          <div className="mt-2.5 flex items-center gap-3 text-[11px] font-bold text-blue-100">
            {order.country && <span className="truncate">{order.country}</span>}
            <span className="ml-auto shrink-0">Paid {formatNaira(order.amount)}</span>
          </div>

          <div className="mt-1 truncate font-mono text-[10px] font-bold text-blue-200">
            Transaction ID: {order.transactionId}
          </div>
        </div>

        {/* NUMBER */}
        {order.handle && (
          <div className="flex items-center justify-between gap-3 border-b border-blue-100 bg-blue-50 px-4 py-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wide text-blue-600">
                {isEmail
                  ? 'Your temporary email address'
                  : isRent
                    ? 'Your rented number'
                    : 'Your number'}
              </div>
              <div className="select-all break-all font-mono text-base font-extrabold text-slate-900">
                {order.handle}
              </div>
            </div>

            <Button
              size="sm"
              variant="outline"
              className="h-9 shrink-0 rounded-full border-blue-300 bg-white text-blue-700 hover:bg-blue-100"
              onClick={copyHandle}
            >
              {copied ? (
                <>
                  <Check className="mr-1 h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="mr-1 h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </Button>
          </div>
        )}

        {/* STATUS */}
        <div className="flex items-center gap-2 border-b border-blue-100 bg-white px-4 py-2.5">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              order.status === 'completed'
                ? 'bg-emerald-500'
                : isActive
                  ? 'bg-blue-500 animate-pulse'
                  : 'bg-slate-400'
            }`}
          />
          <span
            className={`text-[11px] font-bold ${
              order.status === 'completed'
                ? 'text-emerald-600'
                : isActive
                  ? 'text-blue-600'
                  : 'text-slate-500'
            }`}
          >
            {statusLabel}
          </span>
        </div>

        {/* CHAT */}
        <OtpChatFeed
          messages={messages}
          emptyHint={emptyHint}
          typing={isActive && !order.otpReceived}
          highlight={
            order.handle
              ? {
                  label: isEmail
                    ? 'Your temporary email address'
                    : isRent
                      ? 'Your rented number'
                      : 'Your number',
                  value: order.handle
                }
              : null
          }
        />

        {/* FOOTER */}
        <div className="sheet-safe-bottom space-y-2.5 border-t border-blue-100 bg-white px-4 py-3">
          {order.status === 'completed' && (
            <p className="text-center text-[11px] font-bold text-emerald-600">
              Verification message received — your code is in the chat above.
            </p>
          )}

          {isRefunded && (
            <p className="text-center text-[11px] font-bold text-emerald-600">
              Refunded: {formatNaira(order.refundAmount || order.amount)} credited
              back to your wallet.
            </p>
          )}

          {isActive && isRent && (
            <p className="text-center text-[11px] text-slate-500">
              Long-term rentals cannot be cancelled once purchased.
            </p>
          )}

          {isActive && !isRent && (
            confirmCancel ? (
              <div className="space-y-2.5 rounded-2xl border border-blue-100 bg-blue-50 p-3">
                <p className="text-xs text-slate-700">
                  Cancel this number and refund the full amount to your wallet?
                </p>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="h-10 flex-1 bg-blue-600 font-bold text-white hover:bg-blue-700"
                    disabled={busy}
                    onClick={cancelRequest}
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Ban className="mr-1 h-4 w-4" />
                        Cancel & refund
                      </>
                    )}
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    className="h-10 flex-1 border-blue-200 bg-white font-bold text-slate-700"
                    disabled={busy}
                    onClick={() => setConfirmCancel(false)}
                  >
                    Keep number
                  </Button>
                </div>
              </div>
            ) : canCancel ? (
              <Button
                variant="outline"
                className="h-11 w-full border-blue-200 font-semibold text-blue-700 hover:bg-blue-50"
                onClick={() => setConfirmCancel(true)}
              >
                <Ban className="mr-1.5 h-4 w-4" />
                Cancel & refund
              </Button>
            ) : (
              <p className="text-center text-[11px] text-slate-500">
                This request already received a verification message and can no
                longer be cancelled.
              </p>
            )
          )}

          <Button
            variant="outline"
            className="h-11 w-full border-blue-200 font-semibold text-blue-700 hover:bg-blue-50"
            onClick={() => setAdminOpen(true)}
          >
            <ShieldCheck className="mr-1.5 h-4 w-4" />
            Chat with Admin
          </Button>
        </div>
      </div>

      <AdminChatSheet
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        context={`Order ${order.rentalRef}`}
      />
    </div>
  );
}