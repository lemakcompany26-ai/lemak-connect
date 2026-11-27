import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Pause,
  Play,
  Plus,
  Search,
  XCircle
} from "lucide-react";

import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatNaira } from "@/lib/format";
import AdStatusBadge from "./AdStatusBadge";
import CampaignDialog from "./CampaignDialog";

const STATUSES = [
  "draft", "pending_payment", "pending_approval", "active", "paused", "completed", "rejected"
];

export default function CampaignsPanel({ onChanged }) {
  const [campaigns, setCampaigns] = useState([]);
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [paying, setPaying] = useState(null);
  const [payment, setPayment] = useState({ amount: "", method: "bank_transfer", reference: "", notes: "" });

  const [rejecting, setRejecting] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  const call = useCallback(async (payload) => {
    const res = await base44.functions.invoke("adAdmin", payload);
    return res?.data || res;
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [campaignData, placementData] = await Promise.all([
        call({ action: "campaigns", status: status === "all" ? "" : status }),
        call({ action: "placements" })
      ]);
      if (!campaignData?.ok) throw new Error(campaignData?.error || "Unable to load campaigns");
      setCampaigns(campaignData.campaigns || []);
      setPlacements(placementData?.placements || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [call, status]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action, payload = {}) => {
    try {
      setBusy(payload.id || "action");
      setError("");
      const data = await call({ action, ...payload });
      if (!data?.ok) throw new Error(data?.error || "Action failed");
      await load();
      onChanged?.();
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusy("");
    }
  };

  const openPayment = (campaign) => {
    setPaying(campaign);
    setPayment({
      amount: campaign.price ?? "",
      method: "bank_transfer",
      reference: "",
      notes: ""
    });
  };

  const confirmPayment = async () => {
    if (!paying) return;
    const data = await run("confirm_payment", {
      id: paying.id,
      amount: Number(payment.amount),
      method: payment.method,
      reference: payment.reference,
      notes: payment.notes
    });
    if (data) setPaying(null);
  };

  const submitReject = async () => {
    if (!rejecting || !rejectReason.trim()) return;
    const data = await run("reject_campaign", { id: rejecting.id, reason: rejectReason.trim() });
    if (data) {
      setRejecting(null);
      setRejectReason("");
    }
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return campaigns;

    return campaigns.filter((campaign) =>
      [
        campaign.campaignRef,
        campaign.advertiserName,
        campaign.headline,
        campaign.contactEmail,
        campaign.placementKey
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [campaigns, search]);

  const actions = (campaign) => {
    const disabled = Boolean(busy);

    if (campaign.status === "pending_payment") {
      return (
        <Button size="sm" disabled={disabled} onClick={() => openPayment(campaign)}>
          Confirm payment
        </Button>
      );
    }

    if (campaign.status === "pending_approval") {
      return (
        <div className="flex gap-1">
          <Button size="sm" disabled={disabled} onClick={() => run("approve_campaign", { id: campaign.id })}>
            <CheckCircle2 className="h-4 w-4" /> Approve
          </Button>
          <Button size="sm" variant="outline" disabled={disabled} onClick={() => setRejecting(campaign)}>
            <XCircle className="h-4 w-4" /> Reject
          </Button>
        </div>
      );
    }

    if (campaign.status === "active") {
      return (
        <div className="flex gap-1">
          <Button size="sm" variant="outline" disabled={disabled} onClick={() => run("pause_campaign", { id: campaign.id })}>
            <Pause className="h-4 w-4" /> Pause
          </Button>
          <Button size="sm" variant="outline" disabled={disabled} onClick={() => run("complete_campaign", { id: campaign.id })}>
            Complete
          </Button>
        </div>
      );
    }

    if (campaign.status === "paused") {
      return (
        <Button size="sm" disabled={disabled} onClick={() => run("resume_campaign", { id: campaign.id })}>
          <Play className="h-4 w-4" /> Resume
        </Button>
      );
    }

    if (campaign.status === "rejected") {
      return (
        <div className="flex gap-1">
          {Number(campaign.paidAmount) > 0 ? (
            <Button size="sm" disabled={disabled} onClick={() => run("approve_campaign", { id: campaign.id })}>
              <CheckCircle2 className="h-4 w-4" /> Approve
            </Button>
          ) : (
            <Button size="sm" disabled={disabled} onClick={() => openPayment(campaign)}>
              Confirm payment
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => { setEditing(campaign); setDialogOpen(true); }}>
            Edit
          </Button>
        </div>
      );
    }

    return (
      <Button size="sm" variant="outline" onClick={() => { setEditing(campaign); setDialogOpen(true); }}>
        Edit
      </Button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-extrabold">Campaigns</h2>
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> New campaign
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search advertiser, headline or reference"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="all">All statuses</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>{item.replace(/_/g, " ")}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" /> Loading campaigns...
        </p>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[960px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="p-3">Advertiser</th>
                  <th className="p-3">Placement</th>
                  <th className="p-3">Schedule</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Performance</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((campaign) => (
                  <tr key={campaign.id} className="border-b last:border-0 align-top">
                    <td className="p-3">
                      <p className="font-semibold">{campaign.advertiserName}</p>
                      <p className="text-xs text-muted-foreground">{campaign.headline}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">{campaign.campaignRef}</p>
                    </td>
                    <td className="p-3 text-xs capitalize">{String(campaign.placementKey || "").replace(/_/g, " ")}</td>
                    <td className="p-3 text-xs">
                      {campaign.startDate || "—"} → {campaign.endDate || "—"}
                    </td>
                    <td className="p-3 font-semibold">{formatNaira(campaign.price || 0)}</td>
                    <td className="p-3"><AdStatusBadge status={campaign.status} /></td>
                    <td className="p-3 text-xs">
                      {campaign.impressions || 0} impressions
                      <br />
                      {campaign.clicks || 0} clicks
                    </td>
                    <td className="p-3">{actions(campaign)}</td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      No campaigns match this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <CampaignDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        campaign={editing}
        placements={placements}
        onSaved={load}
      />

      <Dialog open={Boolean(paying)} onOpenChange={(value) => !value && setPaying(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm advertiser payment</DialogTitle>
          </DialogHeader>

          <p className="text-sm text-muted-foreground">
            {paying?.advertiserName} · {paying?.campaignRef}
          </p>

          <div className="space-y-3">
            <div>
              <Label>Amount received (NGN)</Label>
              <Input
                type="number"
                min={0}
                value={payment.amount}
                onChange={(event) => setPayment({ ...payment, amount: event.target.value })}
              />
            </div>

            <div>
              <Label>Method</Label>
              <select
                className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                value={payment.method}
                onChange={(event) => setPayment({ ...payment, method: event.target.value })}
              >
                <option value="bank_transfer">Bank transfer</option>
                <option value="paystack">Paystack</option>
                <option value="flutterwave">Flutterwave</option>
                <option value="kora">Kora</option>
                <option value="cash">Cash</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <Label>Payment reference</Label>
              <Input
                value={payment.reference}
                onChange={(event) => setPayment({ ...payment, reference: event.target.value })}
                placeholder="Bank / provider reference"
              />
            </div>

            <div>
              <Label>Notes</Label>
              <Input
                value={payment.notes}
                onChange={(event) => setPayment({ ...payment, notes: event.target.value })}
              />
            </div>

            <p className="text-xs text-muted-foreground">
              Only confirm a payment you have actually received. This records verified direct
              revenue and moves the campaign to approval.
            </p>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPaying(null)}>Cancel</Button>
              <Button onClick={confirmPayment} disabled={busy === paying?.id || Number(payment.amount) <= 0}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Confirm payment
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(rejecting)} onOpenChange={(value) => !value && setRejecting(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject campaign</DialogTitle>
          </DialogHeader>

          <p className="text-sm text-muted-foreground">
            {rejecting?.advertiserName} · {rejecting?.campaignRef}
          </p>

          <textarea
            rows={4}
            className="w-full rounded-xl border border-input bg-transparent p-3 text-sm"
            placeholder="Reason shared with the advertiser"
            value={rejectReason}
            onChange={(event) => setRejectReason(event.target.value)}
          />

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button onClick={submitReject} disabled={!rejectReason.trim() || Boolean(busy)}>
              Reject campaign
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}