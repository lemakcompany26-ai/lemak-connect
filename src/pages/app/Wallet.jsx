import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus, Loader2, ArrowDownLeft, ArrowUpRight,
  CheckCircle2, Wallet as WalletIcon
} from 'lucide-react';
import { supabase } from '@/api/supabaseClient';
import { Button } from '@/components/ui/button';
import { useApp } from '@/lib/AppContext';
import { useToast } from '@/components/ui/use-toast';
import { formatNaira, formatNairaShort, formatDate } from '@/lib/format';
import PullToRefresh from '@/components/app/PullToRefresh';
import { firePurchaseConversion } from '@/lib/ads';
import DedicatedAccountCard from '@/components/wallet/DedicatedAccountCard';
import FundWalletSheet from '@/components/wallet/FundWalletSheet';

export default function Wallet() {
  const { wallet, refresh } = useApp();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const [funding, setFunding] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const loadLedger = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      setLedger([]);
      return;
    }

    const { data, error } = await supabase
      .from('wallet_ledger')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw error;
    setLedger(data || []);
  }, []);

  useEffect(() => {
    loadLedger().catch(() => setLedger([]));
  }, [loadLedger, wallet?.balance]);

  const handleRefresh = async () => {
    await Promise.all([refresh(), loadLedger()]);
  };

  useEffect(() => {
    const reference =
      searchParams.get('reference') ||
      searchParams.get('trxref');

    if (!reference || funding) return;

    let active = true;

    const verify = async () => {
      setFunding('verifying');

      try {
        const { data, error } = await supabase.functions.invoke(
          'korapay-verify',
          { body: { reference } }
        );

        if (error) throw error;

        if (data?.credited) {
          await refresh();
          await loadLedger();

          if (!active) return;

          firePurchaseConversion({
            value: data.paidAmount || data.creditedAmount,
            transactionId: reference
          });

          toast({
            title: 'Wallet funded!',
            description: `${formatNairaShort(data.creditedAmount || 0)} credited.`
          });
        } else {
          toast({
            title: 'Payment not completed',
            description: data?.message || 'Payment is not confirmed yet.',
            variant: 'destructive'
          });
        }
      } catch (error) {
        toast({
          title: 'Could not verify payment',
          description: error.message || 'Please contact support with your reference.',
          variant: 'destructive'
        });
      } finally {
        if (active) setFunding('done');
      }
    };

    verify();

    return () => { active = false; };
  }, [searchParams, refresh, loadLedger, toast, funding]);

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl font-extrabold flex items-center gap-2.5">
            <WalletIcon className="w-6 h-6 text-primary" />
            MOSCOPAY WALLET
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Fund once, buy anything, instantly.
          </p>
        </div>

        {funding === 'verifying' && (
          <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-primary">
            <Loader2 className="w-4 h-4 animate-spin" />
            Confirming your payment…
          </div>
        )}

        <div className="rounded-3xl brand-gradient p-7">
          <div className="text-xs uppercase tracking-wider font-semibold text-white/60">
            Available Balance
          </div>
          <div className="mt-1.5 text-white text-3xl font-extrabold">
            {formatNaira(wallet?.balance || 0)}
          </div>
          <div className="mt-1 text-xs text-white/50">
            Currency: {wallet?.currency || 'NGN'}
          </div>
        </div>

        <DedicatedAccountCard />

        <Button className="w-full h-12 font-bold" onClick={() => setSheetOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Fund Wallet
        </Button>

        <div className="rounded-3xl border border-border bg-card p-6">
          <h3 className="font-heading font-bold text-sm">Wallet Activity</h3>

          <div className="mt-4 space-y-2">
            {ledger === null && (
              <div className="py-6 text-center text-sm text-muted-foreground">
                Loading…
              </div>
            )}

            {ledger?.length === 0 && (
              <div className="py-6 text-center text-sm text-muted-foreground">
                No activity yet.
              </div>
            )}

            {ledger?.map(item => {
              const credit = item.direction === 'credit' ||
                Number(item.amount) >= 0;

              return (
                <div key={item.id} className="flex items-center gap-3 rounded-xl border border-border p-3.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    credit ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                  }`}>
                    {credit
                      ? <ArrowDownLeft className="w-4 h-4" />
                      : <ArrowUpRight className="w-4 h-4" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold capitalize">
                      {item.type || item.direction || 'Transaction'}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {item.description || item.reference || item.transaction_id}
                      {' · '}
                      {formatDate(item.created_at)}
                    </div>
                  </div>

                  <div className={`text-sm font-bold ${
                    credit ? 'text-emerald-600' : 'text-red-600'
                  }`}>
                    {credit ? '+' : '-'}{formatNaira(Math.abs(Number(item.amount) || 0))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {funding === 'done' && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            Payment verification finished.
          </div>
        )}

        <FundWalletSheet open={sheetOpen} onOpenChange={setSheetOpen} />
      </div>
    </PullToRefresh>
  );
}
