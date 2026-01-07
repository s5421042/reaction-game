import React, { useEffect, useRef, useState } from "react";

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function vibrate(pattern) {
  try {
    navigator.vibrate?.(pattern);
  } catch {}
}

function beep(ok = true) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = ok ? 880 : 220;
    g.gain.value = 0.05;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    setTimeout(() => {
      o.stop();
      ctx.close();
    }, 80);
  } catch {}
}

export default function GamePanel({ rounds = 5, onFinished, onNewSession }) {
  const [phase, setPhase] = useState("idle");
  const [round, setRound] = useState(1);
  const [message, setMessage] = useState("START を押して開始");
  const [last, setLast] = useState(null); 
  const [history, setHistory] = useState([]);

  const goAtRef = useRef(0);
  const timerRef = useRef(null);

  function clearTimer() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function resetAll() {
    clearTimer();
    setPhase("idle");
    setRound(1);
    setMessage("START を押して開始");
    setLast(null);
    setHistory([]);
    onNewSession?.();
  }

  function startRound() {
    clearTimer();
    setLast(null);

    setPhase("waiting");
    setMessage("待て…（早押しは失敗）");

    const delay = rand(1000, 4000);
    timerRef.current = setTimeout(() => {
      goAtRef.current = performance.now();
      setPhase("go");
      setMessage("いま！押せ！");
    }, delay);
  }

  function finishRound(ms) {
    setLast(ms);
    setHistory((prev) => [...prev, ms]);
    setPhase("roundResult");
    setMessage(`結果：${ms} ms`);
    vibrate(30);
    beep(true);

    // 次ラウンド or 終了
    setTimeout(() => {
      if (round >= rounds) {
        setPhase("finished");
        setMessage("終了！おつかれさま");
        onFinished?.([...history, ms]);
      } else {
        setRound((r) => r + 1);
        startRound();
      }
    }, 700);
  }

  function falseStart() {
    clearTimer();
    setLast("falseStart");
    setPhase("roundResult");
    setMessage("フライング！この回は無効");
    vibrate([60, 40, 60]);
    beep(false);

    setTimeout(() => {
      // フライングはラウンド消費しない
      startRound();
    }, 900);
  }

  function handlePress() {
    if (phase === "idle") {
      startRound();
      return;
    }
    if (phase === "waiting") {
      falseStart();
      return;
    }
    if (phase === "go") {
      const ms = Math.max(0, Math.round(performance.now() - goAtRef.current));
      finishRound(ms);
      return;
    }
    if (phase === "finished") {
      resetAll();
      return;
    }
  }

  // キーボード対応
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        handlePress();
      }
    };
    window.addEventListener("keydown", onKey, { passive: false });
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, round, history]);

  useEffect(() => () => clearTimer(), []);

  const buttonText =
    phase === "idle" ? "START" : phase === "waiting" ? "（待て）" : phase === "go" ? "TAP!" : phase === "finished" ? "もう一度" : "…";

  const disabled = phase === "waiting" || phase === "roundResult";

  return (
    <div>
      <h2>ゲーム</h2>
      <p className="phase">Round {round} / {rounds}</p>
      <p className="msg">{message}</p>

      <button className="bigButton" onClick={handlePress} disabled={disabled}>
        {buttonText}
      </button>

      <div className="miniRow">
        <button className="ghost" onClick={resetAll}>リセット</button>
      </div>

      <div className="history">
        <h3>履歴</h3>
        {history.length === 0 ? (
          <p className="muted">まだありません</p>
        ) : (
          <ol>
            {history.map((ms, i) => (
              <li key={i}>{ms} ms</li>
            ))}
          </ol>
        )}
        {last === "falseStart" && <p className="warn">フライングは無効扱いです</p>}
      </div>
    </div>
  );
}
