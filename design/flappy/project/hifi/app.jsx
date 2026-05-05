/* global React, ReactDOM, UI, SCREENS, Tweaks */
const { useState, useEffect, useMemo, useRef } = React;
const { useTweaks, TweaksPanel, TweakSection, TweakRadio, TweakSelect, TweakSlider } = window;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "viewport": "desktop",
  "screen": "bonus",
  "difficulty": "MEDIUM",
  "showWires": false
}/*EDITMODE-END*/;

function Stage({ vp, children }) {
  const ref = useRef(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const onResize = () => {
      const pad = 24;
      const sx = (window.innerWidth - pad * 2) / vp.w;
      const sy = (window.innerHeight - pad * 2 - 80) / vp.h;
      setScale(Math.min(1, sx, sy));
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [vp.w, vp.h]);
  return (
    <div className="stage" ref={ref} style={{
      width: vp.w, height: vp.h,
      transform: `scale(${scale})`, transformOrigin: 'center',
    }}>
      {children}
    </div>
  );
}

const BET_PRESETS = [0.10, 0.50, 1.00, 2.50, 5.00, 10.00];

function BetModal({ tier, value, onPick, onClose }) {
  const small = tier === 'xs' || tier === 'sm-land' || tier === 'sm-port';
  const w = small ? (tier === 'xs' ? 220 : 280) : 340;
  return (
    <>
      <div className="scrim dark" onClick={onClose} />
      <div className="overlay-card">
        <div className="settings-card" style={{ width: w }}>
          <div className="settings-title">CHOOSE BET</div>
          <div className="bet-modal-presets">
            {BET_PRESETS.map(p => (
              <button
                key={p}
                className={`bet-preset${Math.abs(parseFloat(value) - p) < 0.001 ? ' active' : ''}`}
                onClick={() => { onPick(p); onClose(); }}
              >${p.toFixed(2)}</button>
            ))}
          </div>
          <button className="sec-btn" style={{ width: '100%', marginTop: 8 }} onClick={onClose}>CLOSE</button>
        </div>
      </div>
    </>
  );
}

function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [bet, setBetAmt] = useState(1.0);
  const [betModal, setBetModal] = useState(false);

  const vp = UI.VIEWPORTS.find(v => v.id === tweaks.viewport) || UI.VIEWPORTS[0];
  const tier = UI.getTier(vp.w, vp.h);
  const Screen = SCREENS[tweaks.screen] || SCREENS.idle;

  const onBet = (delta) => setBetAmt(b => Math.max(0.1, Math.min(100, +(b + delta * 0.5).toFixed(2))));
  const onDiff = (d) => setTweak('difficulty', d);
  const onPlay = () => setTweak('screen', 'play');
  const onOpenBet = () => setBetModal(true);

  return (
    <>
      <Stage vp={vp}>
        <Screen
          vp={vp}
          tier={tier}
          difficulty={tweaks.difficulty}
          onDiff={onDiff}
          bet={bet.toFixed(2)}
          onBet={onBet}
          onOpenBet={onOpenBet}
          onPlay={onPlay}
          onClose={() => setTweak('screen', 'idle')}
          onReplay={() => setTweak('screen', 'idle')}
        />
        {betModal && <BetModal tier={tier} value={bet.toFixed(2)} onPick={(v) => setBetAmt(v)} onClose={() => setBetModal(false)} />}
      </Stage>

      <TweaksPanel title="Tweaks">
        <TweakSection title="View">
          <TweakSelect
            label="Viewport"
            value={tweaks.viewport}
            onChange={v => setTweak('viewport', v)}
            options={UI.VIEWPORTS.map(v => ({ value: v.id, label: `${v.label} (${v.w}×${v.h})` }))}
          />
          <TweakSelect
            label="Screen"
            value={tweaks.screen}
            onChange={v => setTweak('screen', v)}
            options={UI.SCREENS.map(s => ({ value: s.id, label: s.label }))}
          />
        </TweakSection>
        <TweakSection title="Game">
          <TweakRadio
            label="Difficulty"
            value={tweaks.difficulty}
            onChange={v => setTweak('difficulty', v)}
            options={[
              { value: 'EASY', label: 'Easy' },
              { value: 'MEDIUM', label: 'Med' },
              { value: 'HARD', label: 'Hard' },
              { value: 'EXPERT', label: 'Exp' },
            ]}
          />
        </TweakSection>
      </TweaksPanel>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
