import React, { useEffect, useMemo, useState } from "react";
import GamePanel from "./components/GamePanel.jsx";
import StatsPanel from "./components/StatsPanel.jsx";

const DEFAULT_ROUNDS = 5;

function loadName() {
  return localStorage.getItem("rt_name") || "";
}
function saveName(name) {
  localStorage.setItem("rt_name", name);
}

export default function App() {
  const [name, setName] = useState(loadName());
  const [results, setResults] = useState([]);
  const [lastSummary, setLastSummary] = useState(null);
  const [quote, setQuote] = useState("…");

  const apiBase = import.meta.env.VITE_API_BASE || "";

  useEffect(() => {
    saveName(name);
  }, [name]);

  // サードパーティAPI
  async function fetchDailyMessage() {
    try {
      const res = await fetch("https://www.boredapi.com/api/activity", { cache: "no-store" });
      if (!res.ok) throw new Error("bored api failed");
      const data = await res.json();
      setQuote(data.activity || "今日は自己ベストを狙おう！");
    } catch {
      setQuote("今日は自己ベストを狙おう！");
    }
  }

  useEffect(() => {
    fetchDailyMessage();
  }, []);

  const summary = useMemo(() => {
    if (results.length === 0) return null;
    const best = Math.min(...results);
    const avg = Math.round(results.reduce((a, b) => a + b, 0) / results.length);
    return { avg, best };
  }, [results]);

  async function submitScoreIfPossible(s) {
    if (!apiBase) return;

    const safeName = (name || "Anonymous").slice(0, 24);

    try {
      await fetch(`${apiBase}/api/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: safeName, avg_ms: s.avg, best_ms: s.best }),
      });
    } catch {
    }
  }

  function handleFinished(finalResults) {
    setResults(finalResults);
    const best = Math.min(...finalResults);
    const avg = Math.round(finalResults.reduce((a, b) => a + b, 0) / finalResults.length);
    const s = { avg, best };
    setLastSummary(s);
    submitScoreIfPossible(s);
  }

  return (
    <div className="app">
      <header className="header">
        <h1>反射神経テスト</h1>
        <p className="sub">今日のミッション：{quote}</p>
      </header>

      <section className="card">
        <div className="row">
          <label className="label">名前</label>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例：Amano"
            maxLength={24}
          />
        </div>
        <div className="hint">
          キーボード：<b>Space</b> / <b>Enter</b> で押せます（スマホはタップ）。
        </div>
      </section>

      <div className="grid">
        <section className="card">
          <GamePanel rounds={DEFAULT_ROUNDS} onFinished={handleFinished} onNewSession={() => setResults([])} />
        </section>

        <section className="card">
          <StatsPanel results={results} summary={summary} lastSummary={lastSummary} />
        </section>

        <section className="card">
          <h2>このアプリで使っている技術</h2>
          <ul className="list">
            <li><b>ブラウザAPI</b>：performance.now() で反応時間をミリ秒計測</li>
            <li><b>ブラウザAPI</b>：setTimeout() でランダム待機（早押し防止）</li>
            <li><b>サードパーティAPI</b>：Bored API から「今日のミッション」を取得</li>
            <li><b>ユーザー中心設計</b>：大きいボタン、キーボード操作（Space/Enter）、失敗メッセージ</li>
          </ul>
        </section>

      </div>

      <footer className="footer">
        <small>
          使用API：performance.now / setTimeout / サードパーティ(Bored API)
        </small>
      </footer>
    </div>
  );
}
