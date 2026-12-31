import React from 'react';
import { TRUCK_COLORS } from '../config/gameConfig.js';

export default function GarageScreen({ truckColorId, onSelectColor, onBack }) {
  return (
    <div className="mm-shell">
      <div className="mm-card">
        <div className="mm-card-head">
          <div className="mm-card-title">GARAGE — TRUCK PAINT</div>
          <button className="mm-back" onClick={onBack}>← Back</button>
        </div>
        <div className="card-desc">Pick a cabin color — your 3D Indian truck updates live in the background!</div>
        <div className="card-grid">
          {TRUCK_COLORS.map(c => (
            <button
              key={c.id}
              className={`opt-card padded${truckColorId === c.id ? ' selected' : ''}`}
              onClick={() => onSelectColor(c.id)}
            >
              <div className="card-row">
                <span className="card-title">{c.name}</span>
                <span className="swatch-dot" style={{ background: c.swatch }} />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
