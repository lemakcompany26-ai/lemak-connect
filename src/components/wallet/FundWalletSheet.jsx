import { useState } from 'react';
import { CreditCard, Landmark, Loader2, ShieldCheck, AlertCircle } from 'lucide-react';
import { supabase } from '@/api/supabaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { formatNairaShort } from '@/lib/format';

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000, 20000];

export default function FundWalletSheet({ open, onOpenChange }) {
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const payable = Number(amount) || 0;

  const fund = async () => {
    setError('');

    if (!Number.isFinite(payable) || payable < 100) {
      setError('Minimum funding amount is ₦100');
      return;
    }

    setLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.getSession();
      if (authError) throw authError;
      if (!data.session) throw new Error('Please log in again.');

      const { data: result, error: functionError } =
        await supabase.functions.invoke('korapay-initialize', {
          body: {
            amount: payable,
            callbackUrl: `${window.location.origin}/app/wallet`
          }
        });

      if (functionError) throw functionError;

      if (!result?.checkoutUrl) {
        throw new Error(result?.error || 'Payment checkout was not returned.');
      }

      window.location.assign(result.checkoutUrl);
    } catch (err) {
      setError(err.message || 'Could not start payment.');
      setLoading(false);
    }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <div className="mx-auto w-full max-w-lg px-4 sheet-safe-bottom">
          <DrawerHeader className="px-0">
            <DrawerTitle>Fund Wallet</DrawerTitle>
          </DrawerHeader>

          <div className="space-y-5 pb-2">
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Landmark className="w-4 h-4 text-primary" />
                Option 1 — Dedicated Bank Account
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Transfer to your dedicated account shown on the wallet page.
              </p>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-3 text-muted-foreground">
                  or pay online
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 text-sm font-bold">
                <CreditCard className="w-4 h-4 text-primary" />
                Option 2 — Pay Online
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                {QUICK_AMOUNTS.map(value => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAmount(String(value))}
                    className={`rounded-xl border-2 py-2 text-xs font-bold ${
                      amount === String(value)
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-border text-muted-foreground'
                    }`}
                  >
                    {formatNairaShort(value)}
                  </button>
                ))}
              </div>

              <div className="mt-3 space-y-2">
                <Label htmlFor="fundAmount">Amount (₦)</Label>
                <Input
                  id="fundAmount"
                  inputMode="numeric"
                  value={amount}
                  onChange={e => setAmount(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="Enter amount"
                  className="h-12 text-base"
                />
              </div>

              {error && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </div>
              )}

              <Button
                className="mt-4 w-full h-12 font-bold"
                disabled={loading || payable < 100}
                onClick={fund}
              >
                {loading
                  ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Redirecting…</>
                  : `Pay ${formatNairaShort(payable)}`}
              </Button>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground text-center">
              <ShieldCheck className="w-3.5 h-3.5" />
              Your wallet is credited only after server-side payment verification.
            </p>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
