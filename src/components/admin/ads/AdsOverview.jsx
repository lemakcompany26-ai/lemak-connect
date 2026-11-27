import {
  AlertTriangle,
  BarChart3,
  Banknote,
  Clock3,
  Eye,
  Megaphone,
  MousePointerClick,
  Users
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatNaira } from "@/lib/format";
import AdStatusBadge from "./AdStatusBadge";

function Stat({ icon: Icon, label, value, hint, tone = "text-primary" }) {
  return (
    <Card>
      <CardContent className="p-4">
        <Icon className={`h-5 w-5 ${tone}`} />
        <p className="mt-2 text-xl font-extrabold">{value}</p>
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
        {hint && <p className="mt-0.5 text-[10px] text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export default function AdsOverview({ data, loading, onOpenCampaigns }) {
  if (loading && !data) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Loading advertising overview...</p>;
  }

  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Megaphone} label="Active campaigns" value={stats.activeCampaigns || 0} />
        <Stat icon={Users} label="Advertisers" value={stats.advertisers || 0} />
        <Stat icon={Eye} label="Recorded impressions" value={stats.impressions || 0} />
        <Stat icon={MousePointerClick} label="Recorded clicks" value={stats.clicks || 0} />
        <Stat
          icon={Banknote}
          label="Direct advertising revenue"
          value={formatNaira(stats.directRevenue || 0)}
          hint="Confirmed advertiser payments"
        />
        <Stat
          icon={BarChart3}
          label="Verified network earnings"
          value={formatNaira(stats.verifiedNetworkEarnings || 0)}
          hint="From recorded provider reports"
        />
        <Stat
          icon={BarChart3}
          label="Estimated network earnings"
          value={formatNaira(stats.estimatedNetworkEarnings || 0)}
          hint="Estimates only — not verified"
          tone="text-amber-500"
        />
        <Stat
          icon={Clock3}
          label="Pending campaigns"
          value={stats.pending || 0}
          hint={`${stats.pendingPayment || 0} awaiting payment`}
          tone="text-amber-500"
        />
      </div>

      {stats.expired > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {stats.expired} active campaign{stats.expired === 1 ? "" : "s"} passed the end date.
          Pause or complete them to keep the schedule accurate.
        </div>
      )}

      <div className="rounded-2xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
        Direct revenue comes from confirmed advertiser payments. Network earnings are shown
        only from figures recorded against an actual provider report; anything else is
        labelled as an estimate and never presented as verified income.
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Recent campaigns</h3>
              <Button size="sm" variant="ghost" onClick={onOpenCampaigns}>
                Manage
              </Button>
            </div>

            <div className="mt-3 space-y-2">
              {(data?.recentCampaigns || []).map((campaign) => (
                <div
                  key={campaign.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border p-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{campaign.advertiserName}</p>
                    <p className="truncate text-xs text-muted-foreground">{campaign.headline}</p>
                  </div>
                  <AdStatusBadge status={campaign.status} />
                </div>
              ))}

              {(data?.recentCampaigns || []).length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No campaigns yet.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <h3 className="font-bold">Provider status</h3>

            <div className="mt-3 space-y-2">
              {(data?.providers || []).map((provider) => (
                <div
                  key={provider.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border p-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {provider.name}
                      {provider.isDefault ? " · default" : ""}
                    </p>
                    <p className="text-xs capitalize text-muted-foreground">
                      verification: {String(provider.websiteVerificationStatus || "").replace(/_/g, " ")}
                    </p>
                  </div>
                  <AdStatusBadge status={provider.status} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}