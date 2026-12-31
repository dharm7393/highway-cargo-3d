import React, { useEffect, useRef, useState } from 'react';
import { HighwayCargoEngine } from './engine/HighwayCargoEngine.js';
import { LEVELS, loadProgress, saveProgress, loadSettings, saveSettings } from './config/gameConfig.js';
import MainMenu from './components/MainMenu.jsx';
import PlayFlow from './components/PlayFlow.jsx';
import GarageScreen from './components/GarageScreen.jsx';
import SettingsScreen from './components/SettingsScreen.jsx';
import GameHUD from './components/GameHUD.jsx';
import { PauseModal, ResultModal, ExitConfirmModal, ThanksScreen } from './components/PauseAndResult.jsx';

export default function App() {
  const mountRef = useRef(null);
  const engineRef = useRef(null);

  const [screen, setScreen] = useState('main'); // main | play | levels | garage | settings | howto | exit | thanks | playing | paused | result
  const [prevScreen, setPrevScreen] = useState('main');
  const [progress, setProgress] = useState(loadProgress);
  const [settings, setSettings] = useState(loadSettings);
  const [selection, setSelection] = useState({
    modeId: 'race',
    mapId: 'mumbai_port',
    themeId: 'sunset',
    level: 1,
    truckColorId: 'classic_blue'
  });

  const [hud, setHud] = useState({
    kmh: 0, position: 6, totalRacers: 6, lap: 1, totalLaps: 3,
    nitro: 100, nitroBurst: false, stability: 100, timeLeft: 110, distanceKm: 0, modeId: 'race'
  });
  const [countdown, setCountdown] = useState('');
  const [banner, setBanner] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    const eng = new HighwayCargoEngine(mountRef.current, {
      onHudUpdate: (data) => setHud(data),
      onCountdown: (txt, isGo) => {
        setCountdown(txt);
        if (isGo) setTimeout(() => setCountdown(''), 850);
      },
      onBanner: (txt) => {
        setBanner(txt);
        setTimeout(() => setBanner(''), 1400);
      },
      onFinish: (info) => {
        if (info.won) {
          setProgress(prev => {
            const next = {
              ...prev,
              completedLevel: Math.max(prev.completedLevel, info.level),
              stars: { ...prev.stars, [info.level]: Math.max(prev.stars[info.level] || 0, info.stars) }
            };
            saveProgress(next);
            return next;
          });
        }
        setResult({ type: 'finish', ...info });
        setScreen('result');
      },
      onFail: (info) => {
        setResult({ type: 'fail', ...info });
        setScreen('result');
      }
    });
    eng.applySettings(settings);
    engineRef.current = eng;
    return () => eng.dispose();
  }, []);

  // Keyboard controls (including Hold-to-Honk H key & One-Tap Shift Nitro)
  useEffect(() => {
    const onDown = (e) => {
      const eng = engineRef.current;
      if (!eng) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') eng.input.gas = true;
      if (k === 's' || e.key === 'ArrowDown' || e.code === 'Space') eng.input.brake = true;
      if (k === 'a' || e.key === 'ArrowLeft') eng.input.left = true;
      if (k === 'd' || e.key === 'ArrowRight') eng.input.right = true;
      if (e.key === 'Shift') eng.triggerNitroBurst();
      if (k === 'h' && !e.repeat) eng.audio.startHorn();
      if (k === 'escape' && screen === 'playing') { eng.setPaused(true); setScreen('paused'); }
    };
    const onUp = (e) => {
      const eng = engineRef.current;
      if (!eng) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') eng.input.gas = false;
      if (k === 's' || e.key === 'ArrowDown' || e.code === 'Space') eng.input.brake = false;
      if (k === 'a' || e.key === 'ArrowLeft') eng.input.left = false;
      if (k === 'd' || e.key === 'ArrowRight') eng.input.right = false;
      if (k === 'h') eng.audio.stopHorn();
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); };
  }, [screen]);

  const updateSelection = (patch) => {
    setSelection(prev => {
      const next = { ...prev, ...patch };
      if (patch.truckColorId && engineRef.current) engineRef.current.setTruckColor(patch.truckColorId);
      if ((patch.mapId || patch.themeId) && engineRef.current && screen !== 'playing') {
        engineRef.current.applyWorldConfig(next);
      }
      return next;
    });
  };

  const updateSettings = (patch) => {
    setSettings(prev => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      engineRef.current?.applySettings(next);
      return next;
    });
  };

  const startRace = (overrideSel) => {
    const cfg = overrideSel || selection;
    setResult(null);
    setScreen('playing');
    engineRef.current?.startRace(cfg);
  };

  const goMainMenu = () => {
    engineRef.current?.returnToMenu();
    setResult(null);
    setScreen('main');
  };

  return (
    <>
      <div ref={mountRef} className="canvas-mount" />

      {screen === 'main' && (
        <MainMenu onNavigate={(id) => { setPrevScreen('main'); setScreen(id); }} />
      )}

      {(screen === 'play' || screen === 'levels') && (
        <PlayFlow
          initialStep={screen === 'levels' ? 'level' : 'mode'}
          selection={selection}
          onChangeSelection={updateSelection}
          progress={progress}
          onStartRace={() => startRace()}
          onBackToMenu={goMainMenu}
        />
      )}

      {screen === 'garage' && (
        <GarageScreen
          truckColorId={selection.truckColorId}
          onSelectColor={(truckColorId) => updateSelection({ truckColorId })}
          onBack={() => setScreen('main')}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          settings={settings}
          onUpdateSettings={updateSettings}
          onTestHornStart={(id) => engineRef.current?.audio.startHorn(id)}
          onTestHornStop={() => engineRef.current?.audio.stopHorn()}
          onBack={() => setScreen(prevScreen)}
        />
      )}

      {screen === 'howto' && (
        <div className="mm-shell center">
          <div className="mm-card">
            <div className="mm-card-head">
              <div className="mm-card-title">HOW TO PLAY</div>
              <button className="mm-back" onClick={() => setScreen('main')}>← Back</button>
            </div>
            <div className="card-desc">
              • <strong>W / S (or ↑ / ↓)</strong>: Gas &amp; Brake • <strong>A / D (or ← / →)</strong>: Full manual steering<br />
              • <strong>Shift (or NITRO bar)</strong>: One-tap full-tank Nitro boost (refills after empty)<br />
              • <strong>H (or 📯 button)</strong>: Hold-to-honk Indian truck horn (3 sounds in Settings)<br />
              • <strong>Cargo &amp; Rollover Rule</strong>: Hard impacts or sharp turns at high speed flip trucks — keep all cargo safe and finish Top 3!
            </div>
          </div>
        </div>
      )}

      {screen === 'exit' && (
        <ExitConfirmModal
          onNo={() => setScreen('main')}
          onYes={() => { engineRef.current?.stopAll(); setScreen('thanks'); }}
        />
      )}

      {screen === 'thanks' && <ThanksScreen onBackToMenu={goMainMenu} />}

      {screen === 'playing' && (
        <GameHUD
          hud={hud}
          showTouch={settings.controls !== 'keyboard'}
          countdown={countdown}
          banner={banner}
          onPause={() => { engineRef.current?.setPaused(true); setScreen('paused'); }}
          onInput={(k, v) => { if (engineRef.current) engineRef.current.input[k] = v; }}
          onNitro={() => engineRef.current?.triggerNitroBurst()}
          onHornStart={() => engineRef.current?.audio.startHorn()}
          onHornStop={() => engineRef.current?.audio.stopHorn()}
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          onResume={() => { engineRef.current?.setPaused(false); setScreen('playing'); }}
          onRestart={() => startRace()}
          onSettings={() => { setPrevScreen('paused'); setScreen('settings'); }}
          onMainMenu={goMainMenu}
        />
      )}

      {screen === 'result' && result && (
        <ResultModal
          result={result}
          onRetry={() => startRace()}
          onNextLevel={() => {
            const nextLvl = LEVELS.find(l => l.id === selection.level + 1);
            if (nextLvl) {
              const nextSel = { ...selection, level: nextLvl.id, mapId: nextLvl.mapId, themeId: nextLvl.themeId };
              setSelection(nextSel);
              startRace(nextSel);
            } else goMainMenu();
          }}
          onMainMenu={goMainMenu}
        />
      )}
    </>
  );
}
