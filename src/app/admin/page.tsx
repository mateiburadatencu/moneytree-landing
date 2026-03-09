"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Stats {
  revenue: {
    total: number;
    chatRevenue: number;
    totalPurchases: number;
    chatUnlocks: number;
    avgOrderValue: number;
  };
  analytics: {
    tierCounts: Record<string, number>;
    planCounts: Record<string, number>;
    last30Days: { date: string; count: number }[];
  };
  reviews: {
    items: {
      id: string;
      session_id: string;
      rating: number;
      review_text: string | null;
      created_at: string;
    }[];
    avgRating: number;
    total: number;
  };
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => {
        if (!r.ok) throw new Error("Unauthorized");
        return r.json();
      })
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-zinc-500 text-lg">Loading dashboard...</div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-red-400 text-lg">{error || "Failed to load"}</div>
      </div>
    );
  }

  const maxDailyCount = Math.max(...stats.analytics.last30Days.map((d) => d.count), 1);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <nav className="border-b border-zinc-800/50 bg-[#0a0a0a]/80 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-emerald-400 text-xl">🌳</span>
            <span className="font-bold text-lg">MoneyTree</span>
          </Link>
          <span className="text-xs text-zinc-600 bg-zinc-900 px-3 py-1 rounded-full border border-zinc-800">
            Admin Panel
          </span>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <h1 className="text-2xl font-bold mb-8">Dashboard</h1>

        {/* Revenue Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          <StatCard
            label="Total Revenue"
            value={`€${stats.revenue.total.toFixed(2)}`}
            accent="emerald"
          />
          <StatCard
            label="Total Purchases"
            value={stats.revenue.totalPurchases.toString()}
            accent="blue"
          />
          <StatCard
            label="Avg Order Value"
            value={`€${stats.revenue.avgOrderValue.toFixed(2)}`}
            accent="purple"
          />
          <StatCard
            label="Chat Add-ons"
            value={`${stats.revenue.chatUnlocks} (€${stats.revenue.chatRevenue.toFixed(2)})`}
            accent="amber"
          />
        </div>

        {/* Analytics */}
        <div className="grid lg:grid-cols-3 gap-6 mb-10">
          {/* Purchases last 30 days */}
          <div className="lg:col-span-2 rounded-2xl bg-zinc-900/50 border border-zinc-800 p-6">
            <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-6">
              Purchases — Last 30 Days
            </h2>
            <div className="flex items-end gap-[3px] h-40">
              {stats.analytics.last30Days.map((d) => (
                <div
                  key={d.date}
                  className="group relative flex-1 flex flex-col items-center justify-end"
                >
                  <div
                    className="w-full bg-emerald-500/60 hover:bg-emerald-500 rounded-t transition-colors min-h-[2px]"
                    style={{
                      height: `${Math.max((d.count / maxDailyCount) * 100, 2)}%`,
                    }}
                  />
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 hidden group-hover:block bg-zinc-800 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-10">
                    {d.date.slice(5)}: {d.count}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-2 text-[10px] text-zinc-600">
              <span>{stats.analytics.last30Days[0]?.date.slice(5)}</span>
              <span>{stats.analytics.last30Days[stats.analytics.last30Days.length - 1]?.date.slice(5)}</span>
            </div>
          </div>

          {/* Breakdowns */}
          <div className="space-y-4">
            <div className="rounded-2xl bg-zinc-900/50 border border-zinc-800 p-6">
              <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">
                By Tier
              </h2>
              <div className="space-y-3">
                <BreakdownRow
                  label="Basic"
                  count={stats.analytics.tierCounts.basic || 0}
                  total={stats.revenue.totalPurchases}
                  color="bg-zinc-500"
                />
                <BreakdownRow
                  label="MAX"
                  count={stats.analytics.tierCounts.max || 0}
                  total={stats.revenue.totalPurchases}
                  color="bg-pink-500"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-zinc-900/50 border border-zinc-800 p-6">
              <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">
                By Plan
              </h2>
              <div className="space-y-3">
                <BreakdownRow
                  label="1 Idea"
                  count={stats.analytics.planCounts["1-idea"] || 0}
                  total={stats.revenue.totalPurchases}
                  color="bg-blue-500"
                />
                <BreakdownRow
                  label="5 Ideas"
                  count={stats.analytics.planCounts["5-ideas"] || 0}
                  total={stats.revenue.totalPurchases}
                  color="bg-emerald-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Reviews */}
        <div className="rounded-2xl bg-zinc-900/50 border border-zinc-800 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">
              Reviews
            </h2>
            <div className="flex items-center gap-3 text-sm">
              <span className="text-zinc-500">{stats.reviews.total} total</span>
              <span className="text-amber-400 font-semibold">
                ★ {stats.reviews.avgRating.toFixed(1)} avg
              </span>
            </div>
          </div>

          {stats.reviews.items.length === 0 ? (
            <p className="text-sm text-zinc-600 text-center py-8">No reviews yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-zinc-500 text-xs uppercase tracking-wider border-b border-zinc-800">
                    <th className="pb-3 pr-4">Rating</th>
                    <th className="pb-3 pr-4">Review</th>
                    <th className="pb-3 pr-4">Session</th>
                    <th className="pb-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {stats.reviews.items.map((r) => (
                    <tr key={r.id} className="hover:bg-zinc-800/30">
                      <td className="py-3 pr-4">
                        <span className="text-amber-400 font-semibold">
                          {"★".repeat(r.rating)}
                          <span className="text-zinc-700">{"★".repeat(5 - r.rating)}</span>
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-zinc-400 max-w-md truncate">
                        {r.review_text || (
                          <span className="text-zinc-700 italic">No text</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11px] text-zinc-600">
                        {r.session_id.slice(0, 20)}...
                      </td>
                      <td className="py-3 text-zinc-600 whitespace-nowrap">
                        {new Date(r.created_at).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: "emerald" | "blue" | "purple" | "amber";
}) {
  const colors = {
    emerald: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    blue: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    purple: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    amber: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  };

  return (
    <div className={`rounded-2xl border p-6 ${colors[accent]}`}>
      <p className="text-xs uppercase tracking-wider opacity-70 mb-2">{label}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
    </div>
  );
}

function BreakdownRow({
  label,
  count,
  total,
  color,
}: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? (count / total) * 100 : 0;

  return (
    <div>
      <div className="flex items-center justify-between text-sm mb-1">
        <span className="text-zinc-300">{label}</span>
        <span className="text-zinc-500">
          {count} ({pct.toFixed(0)}%)
        </span>
      </div>
      <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
