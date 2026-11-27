import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Loader2, Plus } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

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
import { formatNaira } from "@/lib/format";

const RANGES = [
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
  { value: 90, label: "Last 90 days" }
];

const SOURCES = ["direct", "adsense", "monetag", "adsterra"];

function groupSeries(series, groupBy) {
  if (!series || groupBy === "daily") return series || [];

  const map = new Map();

  for (const row of series) {
    let key = row.date;

    if (groupBy === "monthly") {
      key = row.date.slice(0, 7);
    } else {
      const date = new Date(`${row.date}T00:00:00Z`);
      const day = date.getUTCDay();
      const offset = day === 0 ? 6 : day - 1;
      date.setUTCDate(date.getUTCDate() - offset);
      key = date.toISOString().slice(0, 10);
    }

    if (!map.has(key)) {
      map.set(key, { date: key, direct: 0, adsense: 0, monetag: 0, adsterra: 0 });
    }

    const bucket = map.get(key);
    bucket.direct += row.direct || 0;
    bucket.adsense += row.adsense || 0;
    bucket.monetag += row.monetag || 0;
    bucket.adsterra += row.adsterra || 0;
  }

  return Array.from(map.values());
}

export default function RevenuePanel() {
  const [days, setDays] = useState(30);
  const [groupBy, setGroupBy] = useState("daily");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    source: "adsense",
    amount: "",
    impressions: "",
    clicks: "",
    isVerified: false,
    note: ""
  });

  const call = useCallback(async (payload) => {
    const res = await base44.functions.invoke("adAdmin", payload);
    return res?.data || res;
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const result = await call({ action: "revenue", days });
      if (!result?.ok) throw new Error(result?.error || "Unable to load revenue");
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [call, days]);

  useEffect(() => {
    load();
  }, [load]);

  const chartSeries = useMemo(() => groupSeries(data?.series, groupBy), [data, groupBy]);

  const exportCsv = () => {
    if (!data?.series) return;
    const header = ["Period", "Direct", "AdSense", "Monetag", "Adsterra"];
    const rows = chartSeries.map((row) => [
      row.date,
      row.direct || 0,
      row.adsense || 0,
      row.monetag || 0,
      row.adsterra || 0
    ]);
    const csv = [header, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lemak-ad-revenue-${groupBy}-${days}d.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const saveRevenue = async () => {
    try {
      setSaving(true);
      setError("");
      const result = await call({
        action: "record_revenue",
        data: {
          ...form,
          amount: Number(form.amount),
          impressions: Number(form.impressions || 0),
          clicks: Number(form.clicks || 0)
        }
      });
      if (!result?.ok) throw new Error(result?.error || "Unable to record revenue");
      setOpen(false);
      setForm({ ...form, amount: "", impressions: "", clicks: "", note: "" });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const totals = data?.totals || {};

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold">Revenue analytics</h2>
          <p className="text-xs text-muted-foreground">
            Verified network earnings come from provider reports you record. Estimates are
            always labelled.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
          >
            {RANGES.map((range) => (
              <option key={range.value} value={range.value}>{range.label}</option>
            ))}
          </select>

          <select
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
            value={groupBy}
            onChange={(event) => setGroupBy(event.target.value)}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>

          <Button variant="outline" onClick={exportCsv} disabled={!data}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>

          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Record revenue
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-muted-foreground">Direct revenue</p>
            <p className="mt-1 text-xl font-extrabold">{formatNaira(totals.direct || 0)}</p>
            <p className="text-[10px] text-emerald-600">Verified payments</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-muted-foreground">Network verified</p>
            <p className="mt-1 text-xl font-extrabold">{formatNaira(totals.verifiedNetwork || 0)}</p>
            <p className="text-[10px] text-muted-foreground">From provider reports</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-muted-foreground">Network estimated</p>
            <p className="mt-1 text-xl font-extrabold text-amber-600">
              {formatNaira(totals.estimatedNetwork || 0)}
            </p>
            <p className="text-[10px] text-amber-600">Estimate — not verified</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-muted-foreground">Total recorded</p>
            <p className="mt-1 text-xl font-extrabold">{formatNaira(totals.total || 0)}</p>
            <p className="text-[10px] text-muted-foreground">All sources</p>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" /> Loading revenue...
        </p>
      ) : (
        <>
          <Card>
            <CardContent className="p-4">
              <h3 className="font-bold">Daily revenue</h3>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} minTickGap={20} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(value) => formatNaira(value)} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="direct" name="Direct" fill="#2563EB" stackId="a" />
                    <Bar dataKey="adsense" name="AdSense" fill="#0EA5E9" stackId="a" />
                    <Bar dataKey="monetag" name="Monetag" fill="#F59E0B" stackId="a" />
                    <Bar dataKey="adsterra" name="Adsterra" fill="#8B5CF6" stackId="a" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardContent className="p-4">
                <h3 className="font-bold">By source</h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="py-2">Source</th>
                        <th className="py-2">Verified</th>
                        <th className="py-2">Estimated</th>
                        <th className="py-2">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.bySource || []).map((row) => (
                        <tr key={row.source} className="border-b last:border-0">
                          <td className="py-2 capitalize">{row.source}</td>
                          <td className="py-2">{formatNaira(row.verified)}</td>
                          <td className="py-2 text-amber-600">
                            {row.estimated ? formatNaira(row.estimated) : "—"}
                          </td>
                          <td className="py-2 font-semibold">{formatNaira(row.amount)}</td>
                        </tr>
                      ))}
                      {(data?.bySource || []).length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-muted-foreground">
                            No revenue recorded in this period.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h3 className="font-bold">Top campaigns</h3>
                <div className="mt-3 space-y-2">
                  {(data?.topCampaigns || []).map((campaign) => (
                    <div key={campaign.id} className="rounded-xl border border-border p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold">{campaign.advertiserName}</p>
                        <span className="text-xs text-muted-foreground capitalize">{campaign.status}</span>
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{campaign.headline}</p>
                      <p className="mt-1 text-xs">
                        {campaign.impressions} impressions · {campaign.clicks} clicks ·{" "}
                        {formatNaira(campaign.price)}
                      </p>
                    </div>
                  ))}

                  {(data?.topCampaigns || []).length === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                      No campaign activity yet.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record advertising revenue</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(event) => setForm({ ...form, date: event.target.value })}
              />
            </div>

            <div>
              <Label>Source</Label>
              <select
                className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                value={form.source}
                onChange={(event) => setForm({ ...form, source: event.target.value })}
              >
                {SOURCES.map((source) => (
                  <option key={source} value={source} className="capitalize">{source}</option>
                ))}
              </select>
            </div>

            <div>
              <Label>Amount (NGN)</Label>
              <Input
                type="number"
                min={0}
                value={form.amount}
                onChange={(event) => setForm({ ...form, amount: event.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Impressions</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.impressions}
                  onChange={(event) => setForm({ ...form, impressions: event.target.value })}
                />
              </div>
              <div>
                <Label>Clicks</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.clicks}
                  onChange={(event) => setForm({ ...form, clicks: event.target.value })}
                />
              </div>
            </div>

            <label className="flex items-start gap-2 text-sm">
              <Checkbox
                checked={form.isVerified}
                onCheckedChange={(checked) => setForm({ ...form, isVerified: Boolean(checked) })}
              />
              <span>
                Taken from an actual provider report
                <span className="block text-xs text-muted-foreground">
                  Leave unchecked to record an estimate. Estimates are never shown as verified.
                </span>
              </span>
            </label>

            <div>
              <Label>Note</Label>
              <Input
                value={form.note}
                onChange={(event) => setForm({ ...form, note: event.target.value })}
                placeholder="e.g. AdSense October payout"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={saveRevenue} disabled={saving || Number(form.amount) <= 0}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save revenue
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}