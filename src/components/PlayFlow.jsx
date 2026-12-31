import React, { useState } from 'react';
import { MODES, MAPS, THEMES, LEVELS, TRUCK_COLORS } from '../config/gameConfig.js';
import MapPreviewSVG from './MapPreviewSVG.jsx';

const STEPS = ['mode', 'map', 'theme', 'level', 'color', 'summary'];

export default function PlayFlow({ initialStep = 'mode', selection, onChangeSelection, progress, onStartRace, onBackToMenu }) {
  const [stepIdx, setStepIdx] = useState(Math.max(0, STEPS.indexOf(initialStep)));
  const step = STEPS[stepIdx];

  const handleBack = () => {
    if (stepIdx === 0) onBackToMenu();
    else setStepIdx(stepIdx - 1);
  };
  const handleNext = () => {
    if (stepIdx < STEPS.length - 1) setStepIdx(stepIdx + 1);
  };

  const titles = {
    mode: '1. SELECT MODE',
    map: '2. SELECT MAP',
    theme: '3. SELECT THEME',
    level: '4. SELECT LEVEL (1–10)',
    color: '5. TRUCK COLOR',
    summary: '6. READY TO RACE'
  };

  const modeObj = MODES.find(m => m.id === selection.modeId) || MODES[0];
  const mapObj = MAPS.find(m => m.id === selection.mapId) || MAPS[0];
  const themeObj = THEMES.find(t => t.id === selection.themeId) || THEMES[1];
  const levelObj = LEVELS.find(l => l.id === selection.level) || LEVELS[0];
  const colorObj = TRUCK_COLORS.find(c => c.id === selection.truckColorId) || TRUCK_COLORS[0];

  return (
    <div className="mm-shell">
      <div className="mm-card wide">
        <div className="mm-card-head">
          <div className="mm-card-title">{titles[step]}</div>
          <button className="mm-back" onClick={handleBack}>← Back</button>
        </div>

        {step === 'mode' && (
          <div className="card-grid">
            {MODES.map(m => (
              <button
                key={m.id}
                className={`opt-card padded${selection.modeId === m.id ? ' selected' : ''}`}
                onClick={() => onChangeSelection({ modeId: m.id })}
              >
                <div className="card-title">{m.name}</div>
                <div className="card-desc">{m.desc}</div>
              </button>
            ))}
          </div>
        )}

        {step === 'map' && (
          <div className="card-grid">
            {MAPS.map(m => {
              const locked = progress.completedLevel < m.unlockAfterLevel;
              const selected = !locked && selection.mapId === m.id;
              return (
                <button
                  key={m.id}
                  disabled={locked}
                  className={`opt-card${locked ? ' locked' : ''}${selected ? ' selected' : ''}`}
                  onClick={() => !locked && onChangeSelection({ mapId: m.id })}
                >
                  <div className="map-svg-wrap">
                    <MapPreviewSVG mapId={m.id} />
                    {locked && (
                      <div className="lock-overlay">
                        <div className="lock-ico">🔒</div>
                        <div className="lock-txt">{m.unlockText}</div>
                      </div>
                    )}
                  </div>
                  <div className="card-body">
                    <div className="card-row">
                      <span className="card-title">{m.name}</span>
                      <span className={`diff-pill ${m.diffClass}`}>{m.difficulty}</span>
                    </div>
                    <div className="card-desc">{m.roadType}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {step === 'theme' && (
          <div className="card-grid">
            {THEMES.map(t => (
              <button
                key={t.id}
                className={`opt-card padded${selection.themeId === t.id ? ' selected' : ''}`}
                onClick={() => onChangeSelection({ themeId: t.id })}
              >
                <div className="card-row">
                  <span className="card-title">{t.name}</span>
                  <span>{t.rain ? '🌧' : t.headlights ? '🌙' : t.id === 'sunset' ? '🌅' : '☀'}</span>
                </div>
                <div className="card-desc">{t.desc}</div>
              </button>
            ))}
          </div>
        )}

        {step === 'level' && (
          <div className="level-grid">
            {LEVELS.map(lv => {
              const locked = lv.id > progress.completedLevel + 1;
              const stars = progress.stars[lv.id] || 0;
              return (
                <button
                  key={lv.id}
                  disabled={locked}
                  className={`opt-card padded${locked ? ' locked' : ''}${selection.level === lv.id ? ' selected' : ''}`}
                  onClick={() => !locked && onChangeSelection({ level: lv.id })}
                >
                  <div className="card-row">
                    <span className="card-title">LVL {lv.id}</span>
                    <span>{locked ? '🔒' : '★'.repeat(stars) + '☆'.repeat(3 - stars)}</span>
                  </div>
                  <div className="card-desc"><strong>{lv.name}</strong><br />{lv.desc}</div>
                </button>
              );
            })}
          </div>
        )}

        {step === 'color' && (
          <div className="card-grid">
            {TRUCK_COLORS.map(c => (
              <button
                key={c.id}
                className={`opt-card padded${selection.truckColorId === c.id ? ' selected' : ''}`}
                onClick={() => onChangeSelection({ truckColorId: c.id })}
              >
                <div className="card-row">
                  <span className="card-title">{c.name}</span>
                  <span className="swatch-dot" style={{ background: c.swatch }} />
                </div>
              </button>
            ))}
          </div>
        )}

        {step === 'summary' && (
          <div className="summary-box">
            <div><strong>Mode</strong>{modeObj.name}</div>
            <div><strong>Map</strong>{mapObj.name} ({mapObj.roadType})</div>
            <div><strong>Theme</strong>{themeObj.name}</div>
            <div><strong>Level</strong>Level {levelObj.id} — {levelObj.name}</div>
            <div><strong>Truck Color</strong>{colorObj.name}</div>
          </div>
        )}

        <div className="flow-footer">
          <div className="card-desc">Step {stepIdx + 1} of {STEPS.length}</div>
          {step === 'summary' ? (
            <button className="mm-btn primary" style={{ width: 'auto', minWidth: 220 }} onClick={onStartRace}>
              <span>▶ Start Race</span><span>›</span>
            </button>
          ) : (
            <button className="mm-btn primary" style={{ width: 'auto', minWidth: 180 }} onClick={handleNext}>
              <span>Next</span><span>›</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
