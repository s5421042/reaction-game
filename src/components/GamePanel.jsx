import React, { useEffect, useRef, useState } from "react";

function randMs(min, max) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

export default function GamePanel({ rounds = 5, onFinished, onNewSession }) {
  // phase: "IDLE" | "WAIT" | "GO" | "DONE"
  const [phase, setPhase] = useState("IDLE");
  const [round, setRound] = useState(1);
  const [message, setMessage] = useState("START を押して開始");
  const [history, setHistory] = useState([]); // ms
  const [foulCount, setFoulCount] = useState(0);

  const goAtRef = useRef(null);
  const timerRef = useRef(null);

  function resetAll() {
    clearTimeout(timerRef.current);
    timerRef.current = null;
    goAtRef.current = null;
    setPhase("IDLE");
    setRound(1);
    setHistory([]);
    setFoulCount(0);
    setMessage("START を押して開始");
    onNewSession?.();
  }

  function startRound() {
    clearTimeout(timerRef.current);
    timerRef.current = null;

    setPhase("WAIT");
    setMessage("待て…（フライングすると反則）");
    goAtRef.current = null;

    // 800〜2500msのランダム待機
    const wait = randMs(800, 2500);
    timerRef.current = setTimeout(() => {
      goAtRef.current = performance.now();
      setPhase("GO");
      setMessage("今！押せ！");
      if (navigator.vibrate) navigator.vibrate(30);
    }, wait);
  }

  function startGame() {
    setRound(1);
    setHistory([]);
    setFoulCount(0);
    startRound();
  }

  function finishRound(ms) {
    const nextHistory = [...history, ms];
    setHistory(nextHistory);

    if (round >= rounds) {
      setPhase("DONE");
      setMessage("完走！統計を確認してください。");
      onFinished?.(nextHistory);
      return;
    }

    setRound((r) => r + 1);
    // 次のラウンドへ
    setTimeout(() => startRound(), 700);
  }

  // クリック/キー入力を常に監視して反則判定する
  useEffect(() => {
    function onPress(e) {
      // Space/Enter以外のキーは無視（クリックはOK）
      const isKey = e.type === "keydown";
      if (isKey) {
        const k = e.key;
        if (!(k === " " || k === "Enter")) return;
        e.preventDefault();
      }

      if (phase === "IDLE" || phase === "DONE") return;

      // GO前に押したら反則
      if (phase === "WAIT") {
        setFoulCount((c) => c + 1);
        setMessage("フライング！もう一度…");
        clearTimeout(timerRef.current);
        timerRef.current = null;
        goAtRef.current = null;

        // 同じラウンドをやり直し
        setTimeout(() => startRound(), 800);
        return;
      }

      // GO中なら反応時間計測
      if (phase === "GO") {
        const start = goAtRef.current;
        if (!start) return; // 念のため
        const ms = Math.max(0, Math.round(performance.now() - start));
        setMessage(`反応時間：${ms} ms`);
        setPhase("WAIT"); // 連打防止（次ラウンド準備）
        finishRound(ms);
      }
    }

    window.addEventListener("keydown", onPress, { passive: false });
    window.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onPress);
      window.removeEventListener("pointerdown", onPress);
    };
  }, [phase, round, rounds, history]);

  return (
    <div>
      <h2>ゲーム</h2>
      <p className="muted">Round {Math.min(round, rounds)} / {rounds}</p>

      <div className="gameMsg">{message}</div>

      <div className="gameActions">
        {phase === "IDLE" && (
          <button className="primaryBtn" onClick={startGame}>START</button>
        )}
        {(phase === "WAIT" || phase === "GO") && (
          <button className="primaryBtn" onClick={() => { /* クリックは監視で拾う */ }}>
            {phase === "WAIT" ? "WAIT…" : "PUSH!"}
          </button>
        )}
        <button className="ghostBtn" onClick={resetAll}>リセット</button>
      </div>

      <div className="historyBox">
        <h3>履歴</h3>
        {history.length === 0 ? (
          <p className="muted">まだありません</p>
        ) : (
          <ul className="list">
            {history.map((ms, i) => (
              <li key={i}>Round {i + 1}: {ms} ms</li>
            ))}
          </ul>
        )}
        <p className="muted">反則回数：{foulCount}</p>
      </div>
    </div>
  );
}
