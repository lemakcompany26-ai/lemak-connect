const STYLES = {
  draft: "bg-slate-100 text-slate-600",
  pending_payment: "bg-amber-100 text-amber-700",
  pending_approval: "bg-blue-100 text-blue-700",
  active: "bg-emerald-100 text-emerald-700",
  paused: "bg-purple-100 text-purple-700",
  completed: "bg-slate-200 text-slate-700",
  rejected: "bg-red-100 text-red-700",
  inactive: "bg-slate-100 text-slate-600",
  pending: "bg-amber-100 text-amber-700",
  verified: "bg-emerald-100 text-emerald-700",
  not_started: "bg-slate-100 text-slate-600",
  failed: "bg-red-100 text-red-700"
};

export default function AdStatusBadge({ status }) {
  const key = String(status || "");
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${
        STYLES[key] || "bg-slate-100 text-slate-600"
      }`}
    >
      {key.replace(/_/g, " ") || "unknown"}
    </span>
  );
}