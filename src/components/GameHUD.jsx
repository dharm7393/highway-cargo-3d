import React from 'react';

export default function GameHUD({ hud, showTouch, countdown, banner, onPause, onInput, onNitro, onHornStart, onHornStop }) {
  const bindTouch = (key) => ({
    onPointerDown: (e) => { e.preventDefault(); onInput(key, true); },
    onPointerUp: (e) => { e.preventDefault(); onInput(key, false); },
    onPointerCancel: () => onInput(key, false),
    onPointerLeave: () => onInput(key, false)
  });

  const stabColor = hud.stability > 55 ? '#22c55e' : hud.stability > 28 ? '#f59e0b' : '#ef4444';
  const nitroLabel = hud.nitroBurst ? 'BOOST!' : hud.nitro >= 99.5 ? 'READY' : `${Math.round(hud.nitro)}%`;

  return (
    <>
      <div className="hud-tl">
        <button className="hud-pause-btn" onClick={onPause} aria-label="Pause">❚❚</button>
        {hud.modeId === 'race' && <div className="hud-pill">POS<span>{hud.position}/{hud.totalRacers}</span></div>}
        {hud.modeId !== 'endless' && <div className="hud-pill">LAP<span>{hud.lap}/{hud.totalLaps}</span></div>}
        {hud.modeId === 'time_trial' && <div className="hud-pill">TIME<span>{Math.ceil(hud.timeLeft)}s</span></div>}
        {hud.modeId === 'endless' && <div className="hud-pill">DIST<span>{hud.distanceKm.toFixed(2)} km</span></div>}
      </div>

      <div className="hud-tr">
        <div className="speed-card">
          <div className="speed-num">{hud.kmh}</div>
          <div className="speed-lbl">KM/H</div>
        </div>

        <div
          className={`bar-card clickable${hud.nitroBurst ? ' active' : ''}`}
          onPointerDown={(e) => { e.preventDefault(); onNitro(); }}
        >
          <div className="bar-meta"><span>NITRO (1-TAP)</span><span>{nitroLabel}</span></div>
          <div className="bar-track"><div className="bar-fill nitro" style={{ width: `${hud.nitro}%` }} /></div>
        </div>

        <div className="bar-card">
          <div className="bar-meta"><span>CARGO ROPES</span><span>{Math.round(hud.stability)}%</span></div>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${hud.stability}%`, background: stabColor }} /></div>
        </div>
      </div>

      {countdown && (
        <div className={`countdown-big${countdown === 'GO!' ? ' go' : ''}`}>{countdown}</div>
      )}
      {banner && <div className="banner-pill">{banner}</div>}

      {showTouch && (
        <>
          <div className="ctrl-bl">
            <button className="touch-btn" {...bindTouch('left')} aria-label="Steer Left">‹</button>
            <button className="touch-btn" {...bindTouch('right')} aria-label="Steer Right">›</button>
            <button
              className="touch-btn horn"
              aria-label="Horn"
              onPointerDown={(e) => { e.preventDefault(); onHornStart(); }}
              onPointerUp={(e) => { e.preventDefault(); onHornStop(); }}
              onPointerCancel={onHornStop}
              onPointerLeave={onHornStop}
            >
              📯
            </button>
          </div>
          <div className="ctrl-br">
            <button className="pedal-btn brake" {...bindTouch('brake')}>BRAKE</button>
            <button className="pedal-btn gas" {...bindTouch('gas')}>GAS</button>
          </div>
        </>
      )}
    </>
  );
}
