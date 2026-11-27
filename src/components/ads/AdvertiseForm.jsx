import { useRef, useState } from "react";
import { CheckCircle2, ImagePlus, Loader2, Upload } from "lucide-react";

import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatNaira } from "@/lib/format";

const EMPTY = {
  businessName: "",
  contactName: "",
  email: "",
  phone: "",
  headline: "",
  description: "",
  destinationUrl: "",
  placementKey: "",
  durationDays: 7,
  bannerUrl: ""
};

export default function AdvertiseForm({ placements, settings }) {
  const [form, setForm] = useState({
    ...EMPTY,
    placementKey: placements?.[0]?.key || ""
  });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const fileRef = useRef(null);

  const set = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const placement = placements?.find((item) => item.key === form.placementKey);
  const days = Number(form.durationDays) || 0;
  const estimate = Number(placement?.dailyRate || 0) * days;

  const uploadBanner = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file for your banner.");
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
      setForm((current) => ({ ...current, bannerUrl: file_url }));
    } catch {
      setError("Banner upload failed. Please try a smaller image.");
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.placementKey) {
      setError("Choose an advertising position.");
      return;
    }
    if (form.description.trim().length < 20) {
      setError("Describe your advertisement in at least 20 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await base44.functions.invoke("adPublic", {
        action: "submit_campaign",
        ...form,
        durationDays: Number(form.durationDays)
      });
      const data = res?.data || res;

      if (!data?.ok) {
        setError(data?.error || "We could not submit your campaign.");
        return;
      }

      setSuccess(data);
      setForm({ ...EMPTY, placementKey: placements?.[0]?.key || "" });
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.message ||
          "We could not submit your campaign. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
        <div className="flex items-center gap-2 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" />
          <h3 className="text-lg font-extrabold">Campaign reserved</h3>
        </div>

        <p className="mt-2 text-sm text-emerald-800">{success.message}</p>

        <div className="mt-5 space-y-2 rounded-2xl bg-white p-4 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">Reference</span>
            <span className="font-mono font-bold">{success.campaignRef}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">Position</span>
            <span className="font-semibold">{success.placementName}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">Duration</span>
            <span className="font-semibold">{success.durationDays} days</span>
          </div>
          <div className="flex justify-between gap-3 border-t pt-2">
            <span className="text-muted-foreground">Campaign price</span>
            <span className="font-extrabold text-primary">{formatNaira(success.price)}</span>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-emerald-200 bg-white p-4 text-sm text-slate-700">
          <p className="font-bold text-slate-900">Next step: payment</p>
          <p className="mt-1">
            Quote your reference <span className="font-mono font-bold">{success.campaignRef}</span>{" "}
            when you contact us. Your campaign goes live only after payment is confirmed and
            the Lemak Connect team approves the creative.
          </p>
          <div className="mt-2 space-y-1 text-xs">
            {success.payment?.contactEmail && <p>Email: {success.payment.contactEmail}</p>}
            {success.payment?.contactPhone && <p>Phone / WhatsApp: {success.payment.contactPhone}</p>}
          </div>
        </div>

        <Button className="mt-5" onClick={() => setSuccess(null)}>
          Submit another campaign
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-3xl border border-border bg-card p-5 shadow-sm md:p-7">
      <h3 className="text-xl font-extrabold">Submit your campaign</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Tell us about your business and where you want to appear.
      </p>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="businessName">Business name</Label>
          <Input id="businessName" value={form.businessName} onChange={set("businessName")} required />
        </div>
        <div>
          <Label htmlFor="contactName">Contact name</Label>
          <Input id="contactName" value={form.contactName} onChange={set("contactName")} required />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={form.email} onChange={set("email")} required />
        </div>
        <div>
          <Label htmlFor="phone">Phone number</Label>
          <Input id="phone" value={form.phone} onChange={set("phone")} required />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="headline">Advertisement headline</Label>
          <Input
            id="headline"
            maxLength={160}
            placeholder="e.g. Fresh cakes delivered in Ibadan"
            value={form.headline}
            onChange={set("headline")}
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="description">Advertisement description</Label>
          <textarea
            id="description"
            rows={4}
            className="mt-1 w-full rounded-xl border border-input bg-transparent p-3 text-sm outline-none focus:ring-1 focus:ring-ring"
            placeholder="Describe what you are promoting."
            value={form.description}
            onChange={set("description")}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="destinationUrl">Destination website</Label>
          <Input
            id="destinationUrl"
            type="url"
            placeholder="https://yourbusiness.com"
            value={form.destinationUrl}
            onChange={set("destinationUrl")}
            required
          />
        </div>
        <div>
          <Label htmlFor="placementKey">Preferred position</Label>
          <select
            id="placementKey"
            value={form.placementKey}
            onChange={set("placementKey")}
            className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            required
          >
            <option value="">Select a position</option>
            {(placements || []).map((item) => (
              <option key={item.key} value={item.key}>
                {item.name} — {formatNaira(item.dailyRate)}/day
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="durationDays">Preferred duration (days)</Label>
          <Input
            id="durationDays"
            type="number"
            min={1}
            max={365}
            value={form.durationDays}
            onChange={set("durationDays")}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <Label>Banner image (optional)</Label>
          <div className="mt-1 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border p-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={uploadBanner}
              className="hidden"
              id="banner-upload"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {form.bannerUrl ? "Replace banner" : "Upload banner"}
            </Button>

            {form.bannerUrl ? (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                <ImagePlus className="h-4 w-4" /> Banner uploaded
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">PNG, JPG or WEBP up to 5 MB</span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-muted p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm">
          <p className="font-bold">
            Estimated price: {estimate > 0 ? formatNaira(estimate) : "Request a quote"}
          </p>
          <p className="text-xs text-muted-foreground">
            {settings?.rateNote || "Final price is confirmed by the Lemak Connect team."}
          </p>
        </div>

        <Button type="submit" size="lg" disabled={submitting || uploading}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Submit campaign
        </Button>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Submitting does not activate your campaign. It goes live only after payment is
        confirmed and the Lemak Connect team approves it.
      </p>
    </form>
  );
}