import React, { useEffect, useMemo, useState } from "react";
import GamePanel from "./components/GamePanel.jsx";
import StatsPanel from "./components/StatsPanel.jsx";

const DEFAULT_ROUNDS = 5;

export default function App() {
  const [results, setResults] = useState([]); // ms
  const [lastSummary, setLastSummary] = useState(null); // {avg, best}
  const [quote, setQuote] = useState("読み込み中…");
  const [quoteTime, setQuoteTime] = useState(null);

  // サードパーティAPI
  async function fetchDailyMessage() {
    try {
      // キャッシュ回避（同じ文言が続くのを防ぐ）
      const url = `https://api.adviceslip.com/advice?ts=${Date.now()}`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error("advice api failed");
      const data = await res.json();

      const msg = data?.slip?.advice ? `ミッション：${data.slip.advice}` : "ミッション：自己ベストを狙おう！";
      setQuote(msg);
      setQuoteTime(new Date());
    } catch {
      setQuote("ミッション：自己ベストを狙おう！");
      setQuoteTime(new Date());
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

  function handleFinished(finalResults) {
    setResults(finalResults);
    const best = Math.min(...finalResults);
    const avg = Math.round(finalResults.reduce((a, b) => a + b, 0) / finalResults.length);
    const s = { avg, best };
    setLastSummary(s);
  }

  return (
    <div className="app">
      <header className="header">
        <h1>反射神経テスト（React）</h1>
        <p className="sub">
          {quote}
          {quoteTime && (
            <span className="muted">（取得：{quoteTime.toLocaleTimeString()}）</span>
          )}
        </p>
        <button className="miniBtn" onClick={fetchDailyMessage}>ミッション更新</button>
      </header>

      <section className="card">
        <div className="hint">
          キーボード：<b>Space</b> / <b>Enter</b> で押せます（スマホはタップ）。
        </div>
        <div className="hint">
          ※「待て」の間に押すと <b>フライング（反則）</b> になります。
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
          <h2>使用技術</h2>
          <ul className="list">
            <li><b>ブラウザAPI</b>：performance.now() で反応時間をミリ秒計測</li>
            <li><b>ブラウザAPI</b>：setTimeout() でランダム待機（早押し防止）</li>
            <li><b>サードパーティAPI</b>：Advice Slip API でミッション文言を取得</li>
            <li><b>ユーザー中心設計</b>：大きいボタン、キーボード操作（Space/Enter）</li>
          </ul>
        </section>
      </div>

      <footer className="footer">
        <small>使用API：performance.now / setTimeout /（任意）Vibration /（任意）Web Audio / サードパーティ(Advice Slip)</small>
      </footer>
    </div>
  );
}
