import React from 'react';
import { HORN_PRESETS } from '../config/gameConfig.js';

export default function SettingsScreen({ settings, onUpdateSettings, onTestHornStart, onTestHornStop, onBack }) {
  return (
    <div className="mm-shell center">
      <div className="mm-card">
        <div className="mm-card-head">
          <div className="mm-card-title">SETTINGS</div>
          <button className="mm-back" onClick={onBack}>← Back</button>
        </div>

        <div className="set-row">
          <label>SFX & Engine Volume ({Math.round(settings.sfxVolume * 100)}%)</label>
          <input
            type="range" min="0" max="1" step="0.05"
            value={settings.sfxVolume}
            onChange={e => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
          />
        </div>

        <div className="set-row">
          <label>Music Volume ({Math.round(settings.musicVolume * 100)}%)</label>
          <input
            type="range" min="0" max="1" step="0.05"
            value={settings.musicVolume}
            onChange={e => onUpdateSettings({ musicVolume: Number(e.target.value) })}
          />
        </div>

        <div className="set-row">
          <label>Graphics Quality</label>
          <div className="pill-group">
            {['low', 'medium', 'high'].map(q => (
              <button
                key={q}
                className={`pill-btn${settings.quality === q ? ' active' : ''}`}
                onClick={() => onUpdateSettings({ quality: q })}
              >
                {q.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="set-row">
          <label>Horn Sound (Hold to test)</label>
          <div className="pill-group">
            {HORN_PRESETS.map(h => (
              <button
                key={h.id}
                className={`pill-btn${settings.hornId === h.id ? ' active' : ''}`}
                onClick={() => onUpdateSettings({ hornId: h.id })}
                onPointerDown={() => onTestHornStart(h.id)}
                onPointerUp={onTestHornStop}
                onPointerLeave={onTestHornStop}
              >
                {h.name}
              </button>
            ))}
          </div>
        </div>

        <div className="set-row">
          <label>Controls</label>
          <div className="pill-group">
            {['buttons', 'keyboard'].map(c => (
              <button
                key={c}
                className={`pill-btn${settings.controls === c ? ' active' : ''}`}
                onClick={() => onUpdateSettings({ controls: c })}
              >
                {c === 'buttons' ? 'Touch + Keys' : 'Keyboard Only'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
