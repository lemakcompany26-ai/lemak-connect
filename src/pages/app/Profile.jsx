import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCircle, Loader2, Save, Settings as SettingsIcon, Copy, Share2 } from 'lucide-react';
import { supabase } from '@/api/supabaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Image } from '@/components/ui/image';
import { useApp } from '@/lib/AppContext';
import { formatDate } from '@/lib/format';
import ProfileAvatarCard from '@/components/app/ProfileAvatarCard';
import SecurityPinCard from '@/components/app/SecurityPinCard';
import BiometricCard from '@/components/app/BiometricCard';

export default function Profile() {
  const { profile, setProfile } = useApp();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [referral, setReferral] = useState(null);
  const [referralMessage, setReferralMessage] = useState('');

  const userId = profile?.user_id || profile?.id;

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || profile.fullName || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    supabase.functions.invoke('referrals')
      .then(({ data, error }) => {
        if (error) throw error;
        setReferral(data);
      })
      .catch(() => setReferral(null));
  }, []);

  const copyReferralLink = async () => {
    if (!referral?.link) return;
    await navigator.clipboard.writeText(referral.link);
    setReferralMessage('Referral link copied.');
  };

  const shareReferralLink = async () => {
    if (!referral?.link) return;
    if (navigator.share) {
      await navigator.share({ title: 'MoscoPay Refer & Earn', url: referral.link });
    } else {
      await copyReferralLink();
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    setError('');
    setSaved(false);

    try {
      const { data, error: updateError } = await supabase
        .from('app_profiles')
        .update({ full_name: fullName.trim(), phone: phone.trim() })
        .eq('user_id', userId)
        .select()
        .single();

      if (updateError) throw updateError;
      setProfile({ ...profile, ...data, fullName: data.full_name });
      setSaved(true);
    } catch (err) {
      setError(err.message || 'Could not save changes');
    } finally {
      setSaving(false);
    }
  };

  if (!profile) return <div className="py-16 text-center text-sm text-muted-foreground">Loading profile…</div>;

  const name = profile.full_name || profile.fullName || '';
  const created = profile.created_at || profile.created_date;

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold flex items-center gap-2.5"><UserCircle className="w-6 h-6 text-primary" /> Profile</h1>
        <p className="text-sm text-muted-foreground mt-1">Your MoscoPay identity.</p>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6">
        <div className="flex items-center gap-4">
          {profile.avatar ? (
            <Image src={profile.avatar} alt={name || 'Profile photo'} className="w-16 h-16 rounded-full object-cover border-2 border-primary/30" />
          ) : (
            <div className="w-16 h-16 rounded-full brand-gradient-soft flex items-center justify-center text-white text-2xl font-extrabold">
              {name ? name[0].toUpperCase() : '?'}
            </div>
          )}
          <div>
            <div className="font-heading font-bold">{name}</div>
            <div className="text-sm text-muted-foreground">@{profile.username}</div>
          </div>
          <span className="ml-auto text-[10px] font-bold uppercase px-2.5 py-1 rounded-full border bg-primary/5 border-primary/20 text-primary">{String(profile.role || 'customer').replace('_', ' ')}</span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-muted/60 p-3">
            <div className="text-xs text-muted-foreground">Email</div>
            <div className="font-semibold truncate mt-0.5">{profile.email}</div>
          </div>
          <div className="rounded-xl bg-muted/60 p-3">
            <div className="text-xs text-muted-foreground">Member since</div>
            <div className="font-semibold mt-0.5">{created ? formatDate(created) : '—'}</div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6 space-y-4">
        <div>
          <h3 className="font-heading font-bold text-sm">Refer &amp; Earn</h3>
          <p className="text-xs text-muted-foreground mt-1">Invite friends to join MoscoPay.</p>
        </div>
        {referral ? <>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-muted/60 p-3"><div className="text-xs text-muted-foreground">Referral code</div><div className="font-mono font-bold mt-1 break-all">{referral.code}</div></div>
            <div className="rounded-xl bg-muted/60 p-3"><div className="text-xs text-muted-foreground">Total referrals</div><div className="font-bold mt-1">{referral.totalReferrals || 0}</div></div>
            <div className="rounded-xl bg-muted/60 p-3"><div className="text-xs text-muted-foreground">Successful registrations</div><div className="font-bold mt-1">{referral.successfulRegistrations || 0}</div></div>
            <div className="rounded-xl bg-muted/60 p-3"><div className="text-xs text-muted-foreground">Referral earnings</div><div className="font-bold mt-1">₦{Number(referral.totalReferralEarnings || 0).toLocaleString()}</div></div>
          </div>
          <div className="rounded-xl border border-border p-3 text-xs break-all">{referral.link}</div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={copyReferralLink}><Copy className="w-4 h-4 mr-2" /> Copy Link</Button>
            <Button type="button" className="flex-1" onClick={shareReferralLink}><Share2 className="w-4 h-4 mr-2" /> Share Link</Button>
          </div>
          {referralMessage && <p className="text-xs text-emerald-600">{referralMessage}</p>}
          <Link to="/app/referrals" className="text-xs font-semibold text-primary hover:underline">View referral history</Link>
        </> : <div className="text-xs text-muted-foreground">Loading referral details…</div>}
      </div>

      <form onSubmit={handleSave} className="rounded-3xl border border-border bg-card p-6 space-y-4">
        <h3 className="font-heading font-bold text-sm">Editable details</h3>
        <div className="space-y-2">
          <Label htmlFor="fullName">Full Name</Label>
          <Input id="fullName" value={fullName} onChange={e => setFullName(e.target.value)} className="h-12" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number</Label>
          <Input id="phone" value={phone} onChange={e => setPhone(e.target.value)} className="h-12" />
        </div>
        <div className="space-y-2">
          <Label>Username</Label>
          <Input value={profile.username || ''} disabled className="h-12 bg-muted/50" />
          <p className="text-xs text-muted-foreground">Username can't be changed after registration.</p>
        </div>
        {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
        {saved && <div className="p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm">Profile updated.</div>}
        <Button type="submit" className="h-12 font-semibold" disabled={saving}>
          {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving…</> : <><Save className="w-4 h-4 mr-2" /> Save changes</>}
        </Button>
      </form>

      <ProfileAvatarCard />
      <SecurityPinCard />
      <BiometricCard />

      <div className="rounded-3xl border border-border bg-card p-6">
        <h3 className="font-heading font-bold text-sm flex items-center gap-2"><SettingsIcon className="w-4 h-4 text-primary" /> Other settings</h3>
        <p className="mt-1 text-xs text-muted-foreground">Notification preferences, email alerts and account controls.</p>
        <Button asChild variant="outline" className="mt-4 w-full h-11 font-semibold">
          <Link to="/app/settings">Open Settings</Link>
        </Button>
      </div>
    </div>
  );
      }
