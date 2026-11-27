import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  ChevronRight,
  History as HistoryIcon,
  Loader2,
  Phone,
  RefreshCw
} from "lucide-react";

import { base44 } from "@/api/base44Client";
import AdSlot from "@/components/ads/AdSlot";
import NumberServiceList from "@/components/vnum/NumberServiceList";
import { formatNaira } from "@/lib/format";

const getErr = (error) =>
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

const STATUS_STYLES = {
  active: "bg-blue-50 text-blue-700",
  completed: "bg-emerald-50 text-emerald-700",
  expired: "bg-amber-50 text-amber-700",
  cancelled: "bg-slate-100 text-slate-600"
};

function StatusPill({ status }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
        STATUS_STYLES[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

export default function VirtualNumbers() {
  const navigate = useNavigate();

  const [servers, setServers] = useState([]);
  const [server, setServer] = useState("");
  const [services, setServices] = useState([]);
  const [countries, setCountries] = useState([]);
  const [country, setCountry] = useState("");
  const [prices, setPrices] = useState({});
  const [history, setHistory] = useState({ ongoing: [], history: [] });

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [loadingServices, setLoadingServices] = useState(false);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [buying, setBuying] = useState("");
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const call = useCallback(async (payload) => {
    const response = await base44.functions.invoke("virtualNumbers", payload);
    const data = response?.data || response;
    if (!data?.success) {
      throw new Error(data?.error || "Request failed.");
    }
    return data;
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      setHistoryLoading(true);
      const data = await call({ action: "history" });
      setHistory({
        ongoing: data.ongoing || [],
        history: data.history || []
      });
    } catch {
      // History is secondary — never block the catalog on it.
    } finally {
      setHistoryLoading(false);
    }
  }, [call]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const data = await call({ action: "catalog" });
        if (!active) return;
        const list = data.servers || [];
        setServers(list);
        const first = list.find((item) => item.available);
        if (first) setServer(first.id);
        else setError("No live number provider is available right now.");
      } catch (err) {
        if (active) setError(getErr(err));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [call, refreshKey]);

  useEffect(() => {
    if (!server) return;
    let cancelled = false;

    (async () => {
      try {
        setLoadingServices(true);
        setError("");
        setServices([]);
        setCountries([]);
        setCountry("");
        setPrices({});

        const [serviceData, countryData] = await Promise.all([
          call({ action: "services", serverId: server }),
          call({ action: "countries", serverId: server })
        ]);

        if (cancelled) return;

        setServices(serviceData.services || []);
        const list = countryData.countries || [];
        setCountries(list);
        setCountry(list[0]?.id || "");
      } catch (err) {
        if (!cancelled) setError(getErr(err));
      } finally {
        if (!cancelled) setLoadingServices(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [server, call, refreshKey]);

  useEffect(() => {
    if (!services.length) return;
    if (server === "b" && !country) return;

    let cancelled = false;

    (async () => {
      try {
        setLoadingPrices(true);
        const ids = services.map((item) => item.id).slice(0, 100);
        const data = await call({
          action: "prices",
          serverId: server,
          country,
          services: ids
        });
        if (!cancelled) setPrices(data.prices || {});
      } catch {
        if (!cancelled) setPrices({});
      } finally {
        if (!cancelled) setLoadingPrices(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [services, server, country, call]);

  const buy = async (item) => {
    const livePrice = Number(prices[item.id]?.customerPrice);

    if (!Number.isFinite(livePrice) || livePrice <= 0) {
      setError("The live price is still loading. Please wait a moment and try again.");
      return;
    }

    if (server === "b" && !country) {
      setError("Please choose a country first.");
      return;
    }

    const countryName =
      countries.find((entry) => entry.id === country)?.name ||
      country ||
      "United States";

    const confirmed = window.confirm(
      `Buy ${item.name} for ${formatNaira(livePrice)}?`
    );

    if (!confirmed) return;

    try {
      setBuying(item.id);
      setError("");

      const data = await call({
        action: "order",
        serverId: server,
        service: item.id,
        country,
        countryName
      });

      if (!data?.rentalId) {
        throw new Error("The order could not be created.");
      }

      await loadHistory();
      navigate(`/app/virtual-numbers/order/${data.rentalId}`);
    } catch (err) {
      setError(getErr(err));
    } finally {
      setBuying("");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-3 text-sm text-slate-500">
            Connecting to live number providers...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl pb-10">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Virtual Numbers
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real numbers from live providers. Your code appears in chat the moment
            it arrives.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            loadHistory();
            setRefreshKey((key) => key + 1);
          }}
          className="rounded-full border border-blue-200 bg-white p-2 text-blue-600"
          aria-label="Refresh"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      <AdSlot placement="virtual_numbers_top" className="mb-4" />

      {error && (
        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* ONGOING NUMBERS */}
      {!historyLoading && history.ongoing.length > 0 && (
        <section className="mb-5">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <Phone className="h-4 w-4 text-blue-600" /> Ongoing numbers
          </h2>

          <div className="space-y-2">
            {history.ongoing.map((item) => (
              <Link
                key={item.id}
                to={`/app/virtual-numbers/order/${item.id}`}
                className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-white p-3 shadow-sm"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Phone className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-blue-600">
                    {item.service} · {item.country}
                  </p>
                  <p className="truncate font-mono text-base font-extrabold text-slate-900">
                    {item.handle}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatNaira(item.amount)}
                    {item.expiresAt
                      ? ` · until ${new Date(item.expiresAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit"
                        })}`
                      : ""}
                  </p>
                </div>

                <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-blue-600">
                  Chat <ChevronRight className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* HISTORY */}
      {!historyLoading && history.history.length > 0 && (
        <details className="mb-5 rounded-2xl border border-blue-100 bg-white">
          <summary className="flex cursor-pointer items-center justify-between p-3 text-sm font-bold text-slate-700">
            <span className="flex items-center gap-2">
              <HistoryIcon className="h-4 w-4 text-blue-600" /> Number history
            </span>
            <span className="text-xs font-semibold text-slate-400">
              {history.history.length}
            </span>
          </summary>

          <div className="divide-y divide-blue-50 border-t border-blue-50">
            {history.history.map((item) => (
              <Link
                key={item.id}
                to={`/app/virtual-numbers/order/${item.id}`}
                className="flex items-center justify-between gap-3 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {item.handle || item.rentalRef}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {item.service} · {item.country}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <StatusPill status={item.status} />
                  {item.refundStatus === "REFUNDED" && (
                    <p className="mt-0.5 text-[10px] font-bold text-emerald-600">
                      Refunded {formatNaira(item.refundAmount)}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </details>
      )}

      {/* SERVER */}
      <section className="mb-4">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Choose a live server
        </p>

        <div className="grid grid-cols-2 gap-3">
          {servers.map((item) => {
            const selected = server === item.id;

            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.available}
                onClick={() => setServer(item.id)}
                className={`rounded-2xl border-2 p-3 text-left transition ${
                  selected
                    ? "border-blue-600 bg-blue-50"
                    : "border-blue-100 bg-white"
                } ${!item.available ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-extrabold text-slate-900">
                    {item.name}
                  </p>
                  {selected && <CheckCircle2 className="h-4 w-4 text-blue-600" />}
                </div>

                <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                  {item.available ? "Live · real numbers" : "Unavailable"}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* COUNTRY */}
      {server === "b" && countries.length > 0 && (
        <section className="mb-4">
          <label
            htmlFor="vn-country"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500"
          >
            Country
          </label>

          <select
            id="vn-country"
            value={country}
            onChange={(event) => {
              setCountry(event.target.value);
              setPrices({});
            }}
            className="h-11 w-full rounded-2xl border border-blue-200 bg-white px-3 text-sm font-semibold text-slate-800"
          >
            {countries.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </section>
      )}

      {/* SERVICES */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">
            Available services
          </h2>
          {loadingPrices && (
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Live prices
            </span>
          )}
        </div>

        {loadingServices ? (
          <div className="rounded-2xl border border-blue-100 bg-white p-8 text-center">
            <Loader2 className="mx-auto h-5 w-5 animate-spin text-blue-600" />
            <p className="mt-2 text-sm text-slate-500">
              Loading live services...
            </p>
          </div>
        ) : (
          <NumberServiceList
            services={services}
            prices={prices}
            loadingPrices={loadingPrices}
            buying={buying}
            onBuy={buy}
          />
        )}
      </section>
    </div>
  );
}