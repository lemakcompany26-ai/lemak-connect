import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  LayoutTemplate,
  Loader2,
  Megaphone,
  Users
} from "lucide-react";

import { base44 } from "@/api/base44Client";
import AdvertiseForm from "@/components/ads/AdvertiseForm";
import { formatNaira } from "@/lib/format";

const BENEFITS = [
  {
    icon: Users,
    title: "Reach active customers",
    description:
      "Your advert appears to people already buying airtime, data, bills and digital services."
  },
  {
    icon: LayoutTemplate,
    title: "Choose your position",
    description:
      "Landing page, dashboard, service pages and marketplace — pick where your business appears."
  },
  {
    icon: BarChart3,
    title: "Measured performance",
    description:
      "Every campaign records impressions and clicks so you can see how it performs."
  }
];

export default function Advertise() {
  const [placements, setPlacements] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Advertise with Lemak Connect";

    (async () => {
      try {
        const res = await base44.functions.invoke("adPublic", {
          action: "placements_public"
        });
        const data = res?.data || res;
        setPlacements(data?.placements || []);
        setSettings(data?.settings || {});
      } catch {
        setPlacements([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-black text-primary-foreground">
              L
            </div>
            <div className="leading-none">
              <p className="text-sm font-black text-primary">LEMAK</p>
              <p className="text-sm font-black text-foreground">CONNECT</p>
            </div>
          </Link>

          <Link
            to="/"
            className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" /> Back to app
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <section className="overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground md:p-10">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
            <Megaphone className="h-3.5 w-3.5" /> ADVERTISE WITH LEMAK CONNECT
          </span>

          <h1 className="mt-5 max-w-2xl text-3xl font-black leading-tight md:text-5xl">
            Put your business in front of customers who are ready to buy.
          </h1>

          <p className="mt-4 max-w-2xl text-sm text-blue-50 md:text-base">
            Advertise on the Lemak Connect landing page, dashboard, service pages and
            marketplace. Choose a position, submit your creative, and go live after approval.
          </p>

          <a
            href="#campaign-form"
            className="mt-6 inline-flex rounded-full bg-white px-6 py-3 text-sm font-extrabold text-primary"
          >
            Start your campaign
          </a>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-3">
          {BENEFITS.map((benefit) => (
            <div key={benefit.title} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <benefit.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 font-bold">{benefit.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{benefit.description}</p>
            </div>
          ))}
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-black">Available advertising positions</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Rates are per day in Nigerian Naira and are confirmed by our team.
          </p>

          {loading ? (
            <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading positions...
            </div>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {placements.map((placement) => (
                <div
                  key={placement.key}
                  className="rounded-2xl border border-border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold">{placement.name}</p>
                      <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                        {String(placement.position || "").replace(/_/g, " ")}
                      </p>
                    </div>
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  </div>

                  <p className="mt-4 text-lg font-extrabold text-primary">
                    {placement.dailyRate > 0 ? `${formatNaira(placement.dailyRate)}/day` : "Request a quote"}
                  </p>
                  {placement.dailyRate > 0 && (
                    <p className="text-xs text-muted-foreground">
                      7 days: {formatNaira(placement.dailyRate * 7)} · 30 days:{" "}
                      {formatNaira(placement.dailyRate * 30)}
                    </p>
                  )}
                </div>
              ))}

              {placements.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Advertising positions are being configured. Please check back shortly.
                </p>
              )}
            </div>
          )}
        </section>

        <section id="campaign-form" className="mt-12 scroll-mt-20">
          {settings.allowDirectAds === false ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
              Direct advertising is currently closed. Contact {settings.contactEmail || "our team"} to
              be notified when positions open.
            </div>
          ) : (
            <AdvertiseForm placements={placements} settings={settings} />
          )}
        </section>
      </main>

      <footer className="mt-12 border-t border-border py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Lemak Connect. All advertisements are labelled.
      </footer>
    </div>
  );
}