import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Upload } from "lucide-react";

import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const EMPTY = {
  advertiserName: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  headline: "",
  description: "",
  destinationUrl: "",
  imageUrl: "",
  placementKey: "",
  startDate: "",
  durationDays: 7,
  price: "",
  status: "draft",
  reviewNotes: ""
};

export default function CampaignDialog({ open, onOpenChange, campaign, placements, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setError("");

    if (campaign) {
      setForm({
        advertiserName: campaign.advertiserName || "",
        contactName: campaign.contactName || "",
        contactEmail: campaign.contactEmail || "",
        contactPhone: campaign.contactPhone || "",
        headline: campaign.headline || "",
        description: campaign.description || "",
        destinationUrl: campaign.destinationUrl || "",
        imageUrl: campaign.imageUrl || "",
        placementKey: campaign.placementKey || "",
        startDate: campaign.startDate || "",
        durationDays: campaign.durationDays || 7,
        price: campaign.price ?? "",
        status: campaign.status || "draft",
        reviewNotes: campaign.reviewNotes || ""
      });
    } else {
      setForm({
        ...EMPTY,
        placementKey: placements?.[0]?.key || "",
        startDate: new Date().toISOString().slice(0, 10)
      });
    }
  }, [open, campaign, placements]);

  const set = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const uploadBanner = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Banner images must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      setForm((current) => ({ ...current, imageUrl: file_url }));
    } catch {
      setError("Banner upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setError("");

    if (!form.advertiserName || !form.headline || !form.placementKey) {
      setError("Advertiser, headline and placement are required.");
      return;
    }

    setSaving(true);

    try {
      const res = await base44.functions.invoke("adAdmin", {
        action: "save_campaign",
        id: campaign?.id,
        data: { ...form, durationDays: Number(form.durationDays) }
      });
      const data = res?.data || res;
      if (!data?.ok) {
        setError(data?.error || "Unable to save campaign.");
        return;
      }
      onOpenChange(false);
      onSaved?.();
    } catch (err) {
      setError(err?.message || "Unable to save campaign.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{campaign ? "Edit campaign" : "Create campaign"}</DialogTitle>
        </DialogHeader>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Advertiser business name</Label>
            <Input value={form.advertiserName} onChange={set("advertiserName")} />
          </div>
          <div>
            <Label>Contact name</Label>
            <Input value={form.contactName} onChange={set("contactName")} />
          </div>
          <div>
            <Label>Contact email</Label>
            <Input type="email" value={form.contactEmail} onChange={set("contactEmail")} />
          </div>
          <div>
            <Label>Contact phone</Label>
            <Input value={form.contactPhone} onChange={set("contactPhone")} />
          </div>
          <div className="sm:col-span-2">
            <Label>Headline</Label>
            <Input maxLength={160} value={form.headline} onChange={set("headline")} />
          </div>
          <div className="sm:col-span-2">
            <Label>Description</Label>
            <textarea
              rows={3}
              className="mt-1 w-full rounded-xl border border-input bg-transparent p-3 text-sm"
              value={form.description}
              onChange={set("description")}
            />
          </div>
          <div className="sm:col-span-2">
            <Label>Destination URL</Label>
            <Input type="url" placeholder="https://" value={form.destinationUrl} onChange={set("destinationUrl")} />
          </div>

          <div className="sm:col-span-2">
            <Label>Banner image</Label>
            <div className="mt-1 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-border p-3">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadBanner} />
              <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Upload banner
              </Button>
              {form.imageUrl && (
                <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <ImagePlus className="h-4 w-4" /> Uploaded
                </span>
              )}
              <Input
                className="flex-1"
                placeholder="Or paste an image URL"
                value={form.imageUrl}
                onChange={set("imageUrl")}
              />
            </div>
          </div>

          <div>
            <Label>Placement</Label>
            <select
              className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              value={form.placementKey}
              onChange={set("placementKey")}
            >
              <option value="">Select placement</option>
              {(placements || []).map((placement) => (
                <option key={placement.key} value={placement.key}>{placement.name}</option>
              ))}
            </select>
          </div>

          <div>
            <Label>Start date</Label>
            <Input type="date" value={form.startDate} onChange={set("startDate")} />
          </div>

          <div>
            <Label>Duration (days)</Label>
            <Input type="number" min={1} max={365} value={form.durationDays} onChange={set("durationDays")} />
          </div>

          <div>
            <Label>Price (NGN)</Label>
            <Input type="number" min={0} value={form.price} onChange={set("price")} placeholder="Auto from placement rate" />
          </div>

          {!campaign && (
            <div className="sm:col-span-2">
              <Label>Initial status</Label>
              <select
                className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                value={form.status}
                onChange={set("status")}
              >
                <option value="draft">Draft</option>
                <option value="pending_payment">Pending payment</option>
                <option value="pending_approval">Pending approval</option>
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                A campaign can only become active after payment is confirmed and it is approved.
              </p>
            </div>
          )}

          <div className="sm:col-span-2">
            <Label>Review notes</Label>
            <textarea
              rows={2}
              className="mt-1 w-full rounded-xl border border-input bg-transparent p-3 text-sm"
              value={form.reviewNotes}
              onChange={set("reviewNotes")}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving || uploading}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save campaign
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}