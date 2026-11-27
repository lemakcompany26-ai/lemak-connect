import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";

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
import { Switch } from "@/components/ui/switch";
import { formatNaira } from "@/lib/format";

const POSITIONS = [
  "landing", "dashboard_top", "dashboard_middle", "dashboard_bottom",
  "airtime", "data", "electricity", "cable", "virtual_numbers",
  "marketplace_sponsored", "news"
];

const EMPTY = {
  key: "",
  name: "",
  position: "dashboard_top",
  description: "",
  isEnabled: true,
  providerSlug: "adsense",
  fallbackProviderSlug: "",
  adUnitId: "",
  frequency: 100,
  dailyRate: 0,
  showHouseFallback: true,
  displayOrder: 0
};

export default function PlacementsPanel({ onChanged }) {
  const [placements, setPlacements] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const call = useCallback(async (payload) => {
    const res = await base44.functions.invoke("adAdmin", payload);
    return res?.data || res;
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await call({ action: "placements" });
      if (!data?.ok) throw new Error(data?.error || "Unable to load placements");
      setPlacements(data.placements || []);
      setProviders(data.providers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (placement) => {
    setEditing(placement || null);
    setForm(
      placement
        ? {
            key: placement.key || "",
            name: placement.name || "",
            position: placement.position || "dashboard_top",
            description: placement.description || "",
            isEnabled: placement.isEnabled !== false,
            providerSlug: placement.providerSlug || "adsense",
            fallbackProviderSlug: placement.fallbackProviderSlug || "",
            adUnitId: placement.adUnitId || "",
            frequency: placement.frequency ?? 100,
            dailyRate: placement.dailyRate ?? 0,
            showHouseFallback: placement.showHouseFallback !== false,
            displayOrder: placement.displayOrder ?? 0
          }
        : EMPTY
    );
    setOpen(true);
  };

  const save = async () => {
    try {
      setSaving(true);
      setError("");
      const data = await call({
        action: "save_placement",
        id: editing?.id,
        data: form
      });
      if (!data?.ok) throw new Error(data?.error || "Unable to save placement");
      setOpen(false);
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (placement) => {
    try {
      const data = await call({ action: "toggle_placement", id: placement.id });
      if (!data?.ok) throw new Error(data?.error || "Unable to update placement");
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (placement) => {
    if (!window.confirm(`Delete placement "${placement.name}"?`)) return;
    try {
      const data = await call({ action: "delete_placement", id: placement.id });
      if (!data?.ok) throw new Error(data?.error || "Unable to delete placement");
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">Advertising placements</h2>
          <p className="text-xs text-muted-foreground">
            One provider per placement. A placement never loads two network tags at once.
          </p>
        </div>
        <Button size="sm" onClick={() => openEdit(null)}>
          <Plus className="h-4 w-4" /> Add
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" /> Loading placements...
        </p>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="p-3">Placement</th>
                  <th className="p-3">Provider</th>
                  <th className="p-3">Rate</th>
                  <th className="p-3">Frequency</th>
                  <th className="p-3">Enabled</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {placements.map((placement) => (
                  <tr key={placement.id} className="border-b last:border-0">
                    <td className="p-3">
                      <p className="font-semibold">{placement.name}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{placement.key}</p>
                    </td>
                    <td className="p-3 capitalize">{placement.providerSlug || "—"}</td>
                    <td className="p-3 font-semibold">{formatNaira(placement.dailyRate || 0)}/day</td>
                    <td className="p-3">{placement.frequency ?? 100}%</td>
                    <td className="p-3">
                      <Switch
                        checked={placement.isEnabled !== false}
                        onCheckedChange={() => toggle(placement)}
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1">
                        <Button size="icon" variant="outline" onClick={() => openEdit(placement)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="outline" onClick={() => remove(placement)}>
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}

                {placements.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                      No placements configured.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit placement" : "Add placement"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label>Placement key</Label>
              <Input
                value={form.key}
                disabled={Boolean(editing)}
                placeholder="e.g. dashboard_top"
                onChange={(event) => setForm({ ...form, key: event.target.value })}
              />
            </div>

            <div>
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </div>

            <div>
              <Label>Position</Label>
              <select
                className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                value={form.position}
                onChange={(event) => setForm({ ...form, position: event.target.value })}
              >
                {POSITIONS.map((position) => (
                  <option key={position} value={position}>{position.replace(/_/g, " ")}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Primary provider</Label>
                <select
                  className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                  value={form.providerSlug}
                  onChange={(event) => setForm({ ...form, providerSlug: event.target.value })}
                >
                  {providers.map((provider) => (
                    <option key={provider.slug} value={provider.slug}>{provider.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <Label>Fallback provider</Label>
                <select
                  className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                  value={form.fallbackProviderSlug || ""}
                  onChange={(event) => setForm({ ...form, fallbackProviderSlug: event.target.value })}
                >
                  <option value="">None</option>
                  {providers.filter((provider) => provider.slug !== "direct").map((provider) => (
                    <option key={provider.slug} value={provider.slug}>{provider.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <Label>Ad unit override (optional)</Label>
              <Input
                value={form.adUnitId}
                onChange={(event) => setForm({ ...form, adUnitId: event.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Display frequency (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={form.frequency}
                  onChange={(event) => setForm({ ...form, frequency: event.target.value })}
                />
              </div>

              <div>
                <Label>Direct rate per day (NGN)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.dailyRate}
                  onChange={(event) => setForm({ ...form, dailyRate: event.target.value })}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={form.showHouseFallback}
                onCheckedChange={(checked) => setForm({ ...form, showHouseFallback: Boolean(checked) })}
              />
              Show the labelled “Advertise with Lemak Connect” fallback
            </label>

            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={form.isEnabled}
                onCheckedChange={(checked) => setForm({ ...form, isEnabled: Boolean(checked) })}
              />
              Placement enabled
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={save} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save placement
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}