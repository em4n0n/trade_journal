"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

type Trade = {
  id: string;
  symbol: string;
  direction: string;
  entry: number;
  exit: number;
  risk: number;
  profitLoss: number;
  strategy?: string | null;
  notes?: string | null;
  createdAt: string;
};

export default function Home() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const [authData, setAuthData] = useState({ email: "", password: "", name: "" });
  const [tradeData, setTradeData] = useState({
    symbol: "",
    direction: "Long",
    entry: 0,
    exit: 0,
    risk: 0,
    profitLoss: 0,
    strategy: "",
    notes: "",
  });

  const fetchTrades = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/trades");
      const json = await response.json();
      if (response.ok) {
        setTrades(json.trades);
      } else {
        setMessage(json.error || "Could not load trades");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      fetchTrades();
    }
  }, [session]);

  const totalTrades = trades.length;
  const totalPnl = trades.reduce((sum, trade) => sum + trade.profitLoss, 0);
  const wins = trades.filter((trade) => trade.profitLoss > 0).length;
  const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
  const averageRisk = totalTrades > 0 ? trades.reduce((sum, trade) => sum + trade.risk, 0) / totalTrades : 0;

  const equityCurve = useMemo(() => {
    const sorted = [...trades].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    let cumulative = 0;
    return sorted.map((trade, idx) => {
      cumulative += trade.profitLoss;
      return { index: idx + 1, equity: cumulative, trade: trade.symbol };
    });
  }, [trades]);

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authData),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Registration failed");
      } else {
        setMessage("Registered, please sign in.");
      }
    } catch (err) {
      setMessage("Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const result = await signIn("credentials", {
      redirect: false,
      email: authData.email,
      password: authData.password,
    });
    if (result?.error) {
      setMessage(result.error);
    }
    setLoading(false);
  };

  const handleCreateTrade = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch("/api/trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tradeData),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Failed to add trade");
      } else {
        setMessage("Trade added successfully");
        setTradeData({ symbol: "", direction: "Long", entry: 0, exit: 0, risk: 0, profitLoss: 0, strategy: "", notes: "" });
        fetchTrades();
      }
    } catch (err) {
      setMessage("Failed to add trade.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/trades/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const result = await response.json();
        setMessage(result.error || "Failed to delete trade");
      } else {
        setMessage("Trade deleted");
        fetchTrades();
      }
    } catch (err) {
      setMessage("Failed to delete trade.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-10">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl font-bold">Trading Journal MVP</h1>

        {!session ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <form onSubmit={handleRegister} className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
              <h2 className="mb-2 text-lg font-semibold">Create account</h2>
              <input className="input" placeholder="Name" value={authData.name} onChange={(e) => setAuthData((s) => ({ ...s, name: e.target.value }))} />
              <input className="input" placeholder="Email" value={authData.email} onChange={(e) => setAuthData((s) => ({ ...s, email: e.target.value }))} />
              <input className="input" type="password" placeholder="Password" value={authData.password} onChange={(e) => setAuthData((s) => ({ ...s, password: e.target.value }))} />
              <button className="btn" type="submit" disabled={loading}>
                Register
              </button>
            </form>

            <form onSubmit={handleSignIn} className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
              <h2 className="mb-2 text-lg font-semibold">Sign in</h2>
              <input className="input" placeholder="Email" value={authData.email} onChange={(e) => setAuthData((s) => ({ ...s, email: e.target.value }))} />
              <input className="input" type="password" placeholder="Password" value={authData.password} onChange={(e) => setAuthData((s) => ({ ...s, password: e.target.value }))} />
              <button className="btn" type="submit" disabled={loading}>
                Sign in
              </button>
            </form>
          </div>
        ) : (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
              <div>
                <p className="text-sm text-slate-500">Signed in as {session.user?.email}</p>
                <p className="text-xs text-slate-400">ID: {session.user?.id || "private"}</p>
              </div>
              <button className="btn-secondary" onClick={() => signOut()}>
                Sign out
              </button>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <article className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                <h2 className="text-lg font-semibold">Add Trade</h2>
                <form onSubmit={handleCreateTrade} className="space-y-2">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input className="input" placeholder="Symbol" value={tradeData.symbol} onChange={(e) => setTradeData((s) => ({ ...s, symbol: e.target.value }))} />
                    <select className="input" value={tradeData.direction} onChange={(e) => setTradeData((s) => ({ ...s, direction: e.target.value }))}>
                      <option>Long</option>
                      <option>Short</option>
                    </select>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input className="input" type="number" placeholder="Entry" value={tradeData.entry} onChange={(e) => setTradeData((s) => ({ ...s, entry: Number(e.target.value) }))} />
                    <input className="input" type="number" placeholder="Exit" value={tradeData.exit} onChange={(e) => setTradeData((s) => ({ ...s, exit: Number(e.target.value) }))} />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input className="input" type="number" placeholder="Risk" value={tradeData.risk} onChange={(e) => setTradeData((s) => ({ ...s, risk: Number(e.target.value) }))} />
                    <input className="input" type="number" placeholder="Profit/Loss" value={tradeData.profitLoss} onChange={(e) => setTradeData((s) => ({ ...s, profitLoss: Number(e.target.value) }))} />
                  </div>
                  <input className="input" placeholder="Strategy" value={tradeData.strategy} onChange={(e) => setTradeData((s) => ({ ...s, strategy: e.target.value }))} />
                  <textarea className="input min-h-[80px]" placeholder="Notes" value={tradeData.notes} onChange={(e) => setTradeData((s) => ({ ...s, notes: e.target.value }))} />
                  <button className="btn" type="submit" disabled={loading}>
                    Add Trade
                  </button>
                </form>
              </article>

              <article className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                <h2 className="text-lg font-semibold">Stats</h2>
                <ul className="mt-2 space-y-1 text-sm">
                  <li>Total trades: {totalTrades}</li>
                  <li>Total P/L: ${totalPnl.toFixed(2)}</li>
                  <li>Win rate: {winRate.toFixed(1)}%</li>
                  <li>Average risk: ${averageRisk.toFixed(2)}</li>
                </ul>
              </article>
            </div>

            <article className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
              <h2 className="text-lg font-semibold">Equity Curve</h2>
              <div className="h-72 w-full">
                {equityCurve.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={equityCurve}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="index" tick={false} />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="equity" stroke="#2563eb" dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-sm text-slate-500">No trades yet.</p>
                )}
              </div>
            </article>

            <article className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
              <h2 className="text-lg font-semibold">Trade list</h2>
              {loading && <p>Loading...</p>}
              {trades.length === 0 && !loading ? <p className="text-sm text-slate-500">No trades yet.</p> : null}
              <div className="mt-2 space-y-2 overflow-auto max-h-80">
                {trades.map((trade) => (
                  <div key={trade.id} className="flex items-center justify-between rounded border border-slate-200 p-2">
                    <div>
                      <div className="font-semibold">{trade.symbol} ({trade.direction})</div>
                      <div className="text-xs text-slate-500">
                        Entry {trade.entry}, Exit {trade.exit}, P/L ${trade.profitLoss.toFixed(2)}, Risk ${trade.risk.toFixed(2)}
                      </div>
                    </div>
                    <button className="btn-secondary" onClick={() => handleDelete(trade.id)}>
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </article>
          </section>
        )}

        {message ? <p className="mt-4 rounded bg-amber-100 p-3 text-sm text-amber-900">{message}</p> : null}
      </div>
    </main>
  );
}
