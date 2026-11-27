import { useCallback, useEffect, useState } from "react";
import { Megaphone, RefreshCw } from "lucide-react";

import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdsOverview from "@/components/admin/ads/AdsOverview";
import ProvidersPanel from "@/components/admin/ads/ProvidersPanel";
import PlacementsPanel from "@/components/admin/ads/PlacementsPanel";
import CampaignsPanel from "@/components/admin/ads/CampaignsPanel";
import RevenuePanel from "@/components/admin/ads/RevenuePanel";

export default function AdminAds() {
  const [tab, setTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await base44.functions.invoke("adAdmin", { action: "overview" });
      const data = res?.data || res;
      if (!data?.ok) throw new Error(data?.error || "Unable to load advertising overview");
      setOverview(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-extrabold">Advertisement management</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Providers, placements, campaigns and revenue — all managed from here.
          </p>
        </div>

        <Button variant="outline" onClick={loadOverview} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="providers">Providers</TabsTrigger>
          <TabsTrigger value="placements">Placements</TabsTrigger>
          <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-5">
          <AdsOverview
            data={overview}
            loading={loading}
            onOpenCampaigns={() => setTab("campaigns")}
          />
        </TabsContent>

        <TabsContent value="providers" className="mt-5">
          <ProvidersPanel onChanged={loadOverview} />
        </TabsContent>

        <TabsContent value="placements" className="mt-5">
          <PlacementsPanel onChanged={loadOverview} />
        </TabsContent>

        <TabsContent value="campaigns" className="mt-5">
          <CampaignsPanel onChanged={loadOverview} />
        </TabsContent>

        <TabsContent value="revenue" className="mt-5">
          <RevenuePanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}