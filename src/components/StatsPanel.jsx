import React from "react";

export default function StatsPanel({ results, summary, lastSummary }) {
  return (
    <div>
      <h2>統計</h2>

      {!summary ? (
        <p className="muted">ゲームを完走すると平均・ベストが出ます。</p>
      ) : (
        <div className="stats">
          <div className="statBox">
            <div className="statLabel">平均</div>
            <div className="statValue">{summary.avg} ms</div>
          </div>
          <div className="statBox">
            <div className="statLabel">ベスト</div>
            <div className="statValue">{summary.best} ms</div>
          </div>
          <div className="statBox">
            <div className="statLabel">回数</div>
            <div className="statValue">{results.length}</div>
          </div>
        </div>
      )}

      {lastSummary && (
        <p className="muted">
          直近：平均 <b>{lastSummary.avg}</b> ms / ベスト <b>{lastSummary.best}</b> ms
        </p>
      )}
    </div>
  );
}
