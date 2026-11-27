import { useCallback, useEffect, useState } from "react";
import { Copy, Loader2, Pencil, Power, Star } from "lucide-react";

import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AdStatusBadge from "./AdStatusBadge";

const SLUGS = [
  { value: "adsense", label: "Google AdSense" },
  { value: "monetag", label: "Monetag" },
  { value: "adsterra", label: "Adsterra" },
  { value: "direct", label: "Direct advertisers" }
];

const EMPTY_PROVIDER = {
  name: "",
  slug: "adsense",
  publisherId: "",
  clientId: "",
  adUnitId: "",
  scriptConfig: "",
  status: "inactive",
  websiteVerificationStatus: "not_started",
  isDefault: false,
  notes: ""
};

export default function ProvidersPanel({ onChanged }) {
  const [providers, setProviders] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_PROVIDER);

  const call = useCallback(async (payload) => {
    const res = await base44.functions.invoke("adAdmin", payload);
    return res?.data || res;
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await call({ action: "providers" });
      if (!data?.ok) throw new Error(data?.error || "Unable to load providers");
      setProviders(data.providers || []);
      setSettings(data.settings || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (provider) => {
    setEditing(provider || null);
    setForm(
      provider
        ? {
            name: provider.name || "",
            slug: provider.slug || "adsense",
            publisherId: provider.publisherId || "",
            clientId: provider.clientId || "",
            adUnitId: provider.adUnitId || "",
            scriptConfig: provider.scriptConfig || "",
            status: provider.status || "inactive",
            websiteVerificationStatus: provider.websiteVerificationStatus || "not_started",
            isDefault: Boolean(provider.isDefault),
            notes: provider.notes || ""
          }
        : EMPTY_PROVIDER
    );
    setNotice("");
    setOpen(true);
  };

  const saveProvider = async () => {
    try {
      setSaving(true);
      setError("");
      const data = await call({
        action: "save_provider",
        id: editing?.id,
        data: form
      });
      if (!data?.ok) throw new Error(data?.error || "Unable to save provider");
      setOpen(false);
      setNotice("Provider saved.");
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (provider) => {
    try {
      const data = await call({ action: "toggle_provider", id: provider.id });
      if (!data?.ok) throw new Error(data?.error || "Unable to update provider");
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    }
  };

  const setDefault = async (provider) => {
    try {
      const data = await call({ action: "set_default_provider", id: provider.id });
      if (!data?.ok) throw new Error(data?.error || "Unable to set default");
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    }
  };

  const saveSettings = async () => {
    if (!settings) return;
    try {
      setSaving(true);
      setError("");
      const data = await call({
        action: "save_settings",
        data: {
          defaultProviderSlug: settings.defaultProviderSlug,
          networksEnabled: Boolean(settings.networksEnabled),
          allowDirectAds: settings.allowDirectAds !== false,
          impressionDedupMinutes: settings.impressionDedupMinutes,
          contactEmail: settings.contactEmail,
          contactPhone: settings.contactPhone,
          adsTxtPublisherId: settings.adsTxtPublisherId,
          rateNote: settings.rateNote,
          notes: settings.notes
        }
      });
      if (!data?.ok) throw new Error(data?.error || "Unable to save settings");
      setNotice("Advertising settings saved.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const adsTxtLine = settings?.adsTxtPublisherId
    ? `google.com, ${settings.adsTxtPublisherId}, DIRECT, f08c47fec0942fa0`
    : "";

  const copyAdsTxt = () => {
    if (!adsTxtLine) return;
    navigator.clipboard?.writeText(adsTxtLine).catch(() => {});
    setNotice("ads.txt line copied.");
  };

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold">Advertising providers</h2>
        <Button variant="outline" size="sm" onClick={() => openEdit(null)}>
          Add provider
        </Button>
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" /> Loading providers...
        </p>
      ) : (
        <div className="space-y-3">
          {providers.map((provider) => (
            <Card key={provider.id}>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold">{provider.name}</p>
                    <AdStatusBadge status={provider.status} />
                    <AdStatusBadge status={provider.websiteVerificationStatus} />
                    {provider.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                        <Star className="h-3 w-3" /> Default
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {provider.slug} · {provider.publisherId || provider.clientId || "No publisher id configured"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => openEdit(provider)}>
                    <Pencil className="h-4 w-4" /> Edit
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => toggle(provider)}>
                    <Power className="h-4 w-4" />
                    {provider.status === "active" ? "Disable" : "Enable"}
                  </Button>
                  {!provider.isDefault && (
                    <Button size="sm" variant="ghost" onClick={() => setDefault(provider)}>
                      <Star className="h-4 w-4" /> Default
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {settings && (
        <Card>
          <CardContent className="space-y-4 p-4">
            <h3 className="font-bold">Global advertising settings</h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Default provider</Label>
                <select
                  className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                  value={settings.defaultProviderSlug || "adsense"}
                  onChange={(event) =>
                    setSettings({ ...settings, defaultProviderSlug: event.target.value })
                  }
                >
                  {SLUGS.map((slug) => (
                    <option key={slug.value} value={slug.value}>{slug.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <Label>Impression dedupe window (minutes)</Label>
                <Input
                  type="number"
                  min={1}
                  max={1440}
                  value={settings.impressionDedupMinutes ?? 30}
                  onChange={(event) =>
                    setSettings({ ...settings, impressionDedupMinutes: event.target.value })
                  }
                />
              </div>

              <div>
                <Label>Advertising contact email</Label>
                <Input
                  value={settings.contactEmail || ""}
                  onChange={(event) => setSettings({ ...settings, contactEmail: event.target.value })}
                />
              </div>

              <div>
                <Label>Advertising contact phone</Label>
                <Input
                  value={settings.contactPhone || ""}
                  onChange={(event) => setSettings({ ...settings, contactPhone: event.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <Label>AdSense publisher id (for ads.txt)</Label>
                <Input
                  placeholder="pub-XXXXXXXXXXXXXXXX"
                  value={settings.adsTxtPublisherId || ""}
                  onChange={(event) =>
                    setSettings({ ...settings, adsTxtPublisherId: event.target.value })
                  }
                />
              </div>
            </div>

            <label className="flex items-start gap-2 text-sm">
              <Checkbox
                checked={Boolean(settings.networksEnabled)}
                onCheckedChange={(checked) =>
                  setSettings({ ...settings, networksEnabled: Boolean(checked) })
                }
              />
              <span>
                Allow third-party network tags
                <span className="block text-xs text-muted-foreground">
                  When off, no AdSense, Monetag or Adsterra script is ever loaded.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2 text-sm">
              <Checkbox
                checked={settings.allowDirectAds !== false}
                onCheckedChange={(checked) =>
                  setSettings({ ...settings, allowDirectAds: Boolean(checked) })
                }
              />
              <span>
                Accept direct advertiser submissions
                <span className="block text-xs text-muted-foreground">
                  Turn off to close the public advertising form.
                </span>
              </span>
            </label>

            <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs">
              <p className="font-bold text-foreground">ads.txt</p>
              {adsTxtLine ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <code className="break-all rounded bg-background px-2 py-1">{adsTxtLine}</code>
                  <Button size="sm" variant="outline" onClick={copyAdsTxt}>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </Button>
                </div>
              ) : (
                <p className="mt-1 text-muted-foreground">
                  Enter your AdSense publisher id to generate the ads.txt line. Add it to
                  <code className="mx-1 rounded bg-background px-1">/ads.txt</code>
                  before requesting site verification.
                </p>
              )}
            </div>

            <div>
              <Label>Rate note shown to advertisers</Label>
              <textarea
                rows={2}
                className="mt-1 w-full rounded-xl border border-input bg-transparent p-3 text-sm"
                value={settings.rateNote || ""}
                onChange={(event) => setSettings({ ...settings, rateNote: event.target.value })}
              />
            </div>

            <Button onClick={saveSettings} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save settings
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit provider" : "Add provider"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label>Provider</Label>
              <select
                className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                value={form.slug}
                onChange={(event) => {
                  const slug = event.target.value;
                  const match = SLUGS.find((item) => item.value === slug);
                  setForm({ ...form, slug, name: form.name || match?.label || "" });
                }}
                disabled={Boolean(editing)}
              >
                {SLUGS.map((slug) => (
                  <option key={slug.value} value={slug.value}>{slug.label}</option>
                ))}
              </select>
            </div>

            <div>
              <Label>Display name</Label>
              <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </div>

            <div>
              <Label>Publisher id</Label>
              <Input
                value={form.publisherId}
                onChange={(event) => setForm({ ...form, publisherId: event.target.value })}
                placeholder="ca-pub-XXXXXXXXXXXXXXXX"
              />
            </div>

            <div>
              <Label>Client id</Label>
              <Input
                value={form.clientId}
                onChange={(event) => setForm({ ...form, clientId: event.target.value })}
              />
            </div>

            <div>
              <Label>Default ad unit / zone id</Label>
              <Input
                value={form.adUnitId}
                onChange={(event) => setForm({ ...form, adUnitId: event.target.value })}
              />
            </div>

            <div>
              <Label>Provider script / tag markup</Label>
              <textarea
                rows={5}
                className="mt-1 w-full rounded-xl border border-input bg-transparent p-3 font-mono text-xs"
                value={form.scriptConfig}
                onChange={(event) => setForm({ ...form, scriptConfig: event.target.value })}
                placeholder="Paste the provider tag. It is only served when the provider is active and verified."
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Status</Label>
                <select
                  className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value })}
                >
                  <option value="inactive">Inactive</option>
                  <option value="pending_approval">Pending approval</option>
                  <option value="active">Active</option>
                </select>
              </div>

              <div>
                <Label>Website verification</Label>
                <select
                  className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                  value={form.websiteVerificationStatus}
                  onChange={(event) =>
                    setForm({ ...form, websiteVerificationStatus: event.target.value })
                  }
                >
                  <option value="not_started">Not started</option>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={form.isDefault}
                onCheckedChange={(checked) => setForm({ ...form, isDefault: Boolean(checked) })}
              />
              Use as the default provider
            </label>

            <div>
              <Label>Notes</Label>
              <textarea
                rows={2}
                className="mt-1 w-full rounded-xl border border-input bg-transparent p-3 text-sm"
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={saveProvider} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save provider
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}