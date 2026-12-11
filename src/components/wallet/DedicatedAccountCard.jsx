import { useEffect, useState } from 'react';
import { Building2, Copy, Landmark, Loader2, RefreshCw, Share2, ShieldCheck } from 'lucide-react';
import { supabase } from '@/api/supabaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';

export default function DedicatedAccountCard() {
  const { toast } = useToast();
  const [state, setState] = useState('loading');
  const [account, setAccount] = useState(null);
  const [bvn, setBvn] = useState('');
  const [nin, setNin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const callAccount = async actionData => {
    const { data, error } = await supabase.functions.invoke('kora-account', {
      body: actionData
    });

    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data;
  };

  const load = async () => {
    setState('loading');
    setError('');

    try {
      const data = await callAccount({ action: 'status' });

      if (data.account) {
        setAccount(data.account);
        setState('ready');
      } else {
        setState('needs_kyc');
      }
    } catch (err) {
      setError(err.message);
      setState('failed');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createAccount = async () => {
    setState('creating');
    setError('');

    try {
      const data = await callAccount({ action: 'create' });

      if (!data.account) throw new Error('Account details were not returned.');

      setAccount(data.account);
      setState('ready');
      toast({ title: 'Your dedicated account is ready' });
    } catch (err) {
      setError(err.message);
      setState('failed');
    }
  };

  const saveKyc = async () => {
    const cleanBvn = bvn.replace(/\D/g, '');
    const cleanNin = nin.replace(/\D/g, '');

    if (!/^\d{11}$/.test(cleanBvn)) {
      setError('Enter your valid 11-digit BVN.');
      return;
    }

    if (cleanNin && !/^\d{11}$/.test(cleanNin)) {
      setError('NIN must contain 11 digits.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      await callAccount({
        action: 'save_kyc',
        bvn: cleanBvn,
        nin: cleanNin || null
      });

      await createAccount();
    } catch (err) {
      setError(err.message);
      setState('needs_kyc');
    } finally {
      setBusy(false);
    }
  };

  const copy = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      toast({ title: `${label} copied` });
    } catch {
      toast({
        title: 'Copy failed',
        description: 'Please copy the details manually.',
        variant: 'destructive'
      });
    }
  };

  const share = async () => {
    const details =
      `Bank: ${account.bankName}\n` +
      `Account Number: ${account.accountNumber}\n` +
      `Account Name: ${account.accountName}\n\n` +
      'Fund your MoscoPay wallet by transferring to this account.';

    if (navigator.share) {
      try {
        await navigator.share({ title: 'MoscoPay account details', text: details });
        return;
      } catch {
        // User cancelled sharing.
      }
    }

    await copy(details, 'Account details');
  };

  return (
    <div className="rounded-3xl border border-border bg-card p-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-heading font-bold text-sm flex items-center gap-2">
          <Landmark className="w-4 h-4 text-primary" />
          Your Dedicated Account
        </h3>

        {state === 'ready' && (
          <span className="text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
            {account?.status === 'active' ? 'Active' : 'Activating'}
          </span>
        )}
      </div>

      {state === 'loading' && (
        <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading your dedicated account…
        </div>
      )}

      {state === 'needs_kyc' && (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-muted-foreground">
            Complete your verification information before creating your dedicated account.
          </p>

          <Button className="h-11 font-semibold" onClick={() => setState('kyc_form')}>
            <ShieldCheck className="w-4 h-4 mr-2" />
            Add verification info
          </Button>
        </div>
      )}

      {state === 'kyc_form' && (
        <div className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bvn">BVN *</Label>
            <Input
              id="bvn"
              inputMode="numeric"
              value={bvn}
              onChange={e => setBvn(e.target.value.replace(/\D/g, '').slice(0, 11))}
              placeholder="11-digit BVN"
              className="h-12 tracking-wider"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="nin">NIN (optional)</Label>
            <Input
              id="nin"
              inputMode="numeric"
              value={nin}
              onChange={e => setNin(e.target.value.replace(/\D/g, '').slice(0, 11))}
              placeholder="11-digit NIN"
              className="h-12 tracking-wider"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button
            className="w-full h-11 font-semibold"
            disabled={busy || bvn.length !== 11}
            onClick={saveKyc}
          >
            {busy
              ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              : <ShieldCheck className="w-4 h-4 mr-2" />}
            Verify &amp; create my account
          </Button>
        </div>
      )}

      {state === 'creating' && (
        <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          Creating your dedicated account…
        </div>
      )}

      {state === 'failed' && (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-destructive">{error || 'Dedicated account temporarily unavailable.'}</p>
          <Button variant="outline" className="h-11" onClick={load}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Try again
          </Button>
        </div>
      )}

      {state === 'ready' && account && (
        <div className="mt-4 space-y-4">
          <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-3">
            <div>
              <div className="text-[11px] uppercase font-semibold text-muted-foreground">Bank Name</div>
              <div className="text-sm font-bold flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary" />
                {account.bankName}
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase font-semibold text-muted-foreground">Account Number</div>
              <div className="text-lg font-extrabold font-mono tracking-wider">
                {account.accountNumber}
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase font-semibold text-muted-foreground">Account Name</div>
              <div className="text-sm font-bold">{account.accountName}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => copy(account.accountNumber, 'Account number')}>
              <Copy className="w-3.5 h-3.5 mr-1.5" /> Copy Number
            </Button>
            <Button variant="outline" onClick={() => copy(account.accountName, 'Account name')}>
              <Copy className="w-3.5 h-3.5 mr-1.5" /> Copy Name
            </Button>
          </div>

          <Button variant="outline" className="w-full" onClick={share}>
            <Share2 className="w-3.5 h-3.5 mr-1.5" />
            Share Account Details
          </Button>

          <p className="text-[11px] text-muted-foreground text-center">
            Transfers to this account are credited automatically when the payment provider confirms them.
          </p>
        </div>
      )}
    </div>
  );
}
