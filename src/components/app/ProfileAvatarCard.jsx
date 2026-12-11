import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { supabase } from '@/api/supabaseClient';
import { Button } from '@/components/ui/button';
import { Image } from '@/components/ui/image';
import { useToast } from '@/components/ui/use-toast';
import { useApp } from '@/lib/AppContext';

export default function ProfileAvatarCard() {
  const { profile, setProfile } = useApp();
  const { toast } = useToast();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const pick = () => inputRef.current?.click();

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      toast({ title: 'Choose an image', description: 'PNG, JPG or WebP up to 5MB.', variant: 'destructive' });
      return;
    }

    const userId = profile?.user_id || profile?.id;
    if (!userId) return;

    setBusy(true);
    try {
      const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `${userId}/${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from('profile-avatars')
        .upload(path, file, { upsert: true, contentType: file.type });

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from('profile-avatars')
        .getPublicUrl(path);

      const avatar = publicData.publicUrl;
      const { data, error } = await supabase
        .from('app_profiles')
        .update({ avatar })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;
      setProfile({ ...profile, ...data, avatar });
      toast({ title: 'Profile photo updated' });
    } catch (err) {
      toast({ title: 'Upload failed', description: err.message || 'Please try again.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const userId = profile?.user_id || profile?.id;
    if (!userId) return;

    setBusy(true);
    try {
      const { data, error } = await supabase
        .from('app_profiles')
        .update({ avatar: null })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;
      setProfile({ ...profile, ...data, avatar: null });
      toast({ title: 'Profile photo removed' });
    } catch (err) {
      toast({ title: 'Could not remove photo', description: err.message, variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const name = profile?.full_name || profile?.fullName || '';

  return (
    <div className="rounded-3xl border border-border bg-card p-6 space-y-4">
      <div>
        <h3 className="font-heading font-bold text-sm">Profile photo</h3>
        <p className="mt-1 text-xs text-muted-foreground">Shown on your profile across MoscoPay.</p>
      </div>
      <div className="flex items-center gap-4">
        {profile?.avatar ? (
          <Image src={profile.avatar} alt="Profile photo" className="w-16 h-16 rounded-full object-cover border-2 border-primary/30" />
        ) : (
          <div className="w-16 h-16 rounded-full brand-gradient-soft flex items-center justify-center text-white text-2xl font-extrabold">
            {name ? name[0].toUpperCase() : '?'}
          </div>
        )}
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={upload} />
        <div className="flex flex-col gap-2 ml-auto">
          <Button size="sm" className="h-9 font-semibold" disabled={busy} onClick={pick}>
            {busy ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <ImagePlus className="w-4 h-4 mr-1.5" />}
            {profile?.avatar ? 'Change photo' : 'Upload photo'}
          </Button>
          {profile?.avatar && (
            <Button size="sm" variant="outline" className="h-9 font-semibold" disabled={busy} onClick={remove}>
              <Trash2 className="w-4 h-4 mr-1.5" /> Remove
            </Button>
          )}
        </div>
      </div>
    </div>
  );
                                   }
