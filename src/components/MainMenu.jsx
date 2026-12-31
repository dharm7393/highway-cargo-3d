import React from 'react';

export default function MainMenu({ onNavigate }) {
  const items = [
    { id: 'play', label: 'Play', ico: '▶', primary: true },
    { id: 'levels', label: 'Levels', ico: '🏁' },
    { id: 'garage', label: 'Garage', ico: '🚛' },
    { id: 'settings', label: 'Settings', ico: '⚙' },
    { id: 'howto', label: 'How to Play', ico: '📖' },
    { id: 'exit', label: 'Exit', ico: '⏻', danger: true }
  ];

  return (
    <div className="mm-shell">
      <div className="mm-panel">
        <div className="mm-badge">🏔 Himalayan 10-Wheeler Edition</div>
        <div className="mm-title">HIGHWAY CARGO</div>
        <div className="mm-sub">
          Full manual 3D Indian truck racing. Keep every drum, sack, and crate safe to the finish line.
        </div>
        <div className="mm-nav">
          {items.map(it => (
            <button
              key={it.id}
              className={`mm-btn${it.primary ? ' primary' : ''}${it.danger ? ' danger' : ''}`}
              onClick={() => onNavigate(it.id)}
            >
              <span>{it.ico} &nbsp;{it.label}</span>
              <span>›</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
