import React from 'react';

export function PauseModal({ onResume, onRestart, onSettings, onMainMenu }) {
  return (
    <div className="mm-shell center">
      <div className="mm-card">
        <div className="mm-card-title">PAUSED</div>
        <button className="mm-btn primary" onClick={onResume}><span>▶ Resume</span><span>›</span></button>
        <button className="mm-btn" onClick={onRestart}><span>↻ Restart Race</span><span>›</span></button>
        <button className="mm-btn" onClick={onSettings}><span>⚙ Settings</span><span>›</span></button>
        <button className="mm-btn danger" onClick={onMainMenu}><span>🏠 Main Menu</span><span>›</span></button>
      </div>
    </div>
  );
}

export function ResultModal({ result, onRetry, onNextLevel, onMainMenu }) {
  const isWin = result.type === 'finish' && result.won;
  return (
    <div className="mm-shell center">
      <div className="mm-card">
        <div className="mm-card-title" style={{ color: isWin ? '#4ade80' : '#f87171' }}>
          {isWin ? `RACE COMPLETE — POS ${result.position}/6!` : 'MISSION FAILED'}
        </div>
        <div className="card-desc">
          {result.type === 'fail'
            ? result.reason
            : isWin
            ? `Stars Earned: ${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)} • Next level unlocked!`
            : `Finished P${result.position}. Finish in the Top 3 with all cargo safe to win!`}
        </div>
        {isWin && result.level < 10 && (
          <button className="mm-btn primary" onClick={onNextLevel}><span>▶ Next Level (LVL {result.level + 1})</span><span>›</span></button>
        )}
        <button className={`mm-btn${!isWin ? ' primary' : ''}`} onClick={onRetry}><span>↻ Retry</span><span>›</span></button>
        <button className="mm-btn" onClick={onMainMenu}><span>🏠 Main Menu</span><span>›</span></button>
      </div>
    </div>
  );
}

export function ExitConfirmModal({ onYes, onNo }) {
  return (
    <div className="mm-shell center">
      <div className="mm-card">
        <div className="mm-card-title">EXIT GAME?</div>
        <div className="card-desc">Are you sure you want to stop the game and audio?</div>
        <div className="pill-group" style={{ justifyContent: 'flex-end' }}>
          <button className="mm-back" onClick={onNo}>No</button>
          <button className="mm-btn danger" style={{ width: 'auto', padding: '9px 22px' }} onClick={onYes}>Yes, Exit</button>
        </div>
      </div>
    </div>
  );
}

export function ThanksScreen({ onBackToMenu }) {
  return (
    <div className="mm-shell center">
      <div className="mm-card" style={{ textAlign: 'center', alignItems: 'center' }}>
        <div className="mm-title" style={{ fontSize: 34 }}>THANKS FOR PLAYING!</div>
        <div className="card-desc">Highway Cargo simulation and audio have been stopped cleanly.</div>
        <button className="mm-btn primary" onClick={onBackToMenu}><span>← Back to Main Menu</span><span>›</span></button>
      </div>
    </div>
  );
}
