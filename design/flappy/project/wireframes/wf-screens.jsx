/* global React */
const { useMemo } = React;

// Viewport definitions
const VIEWPORTS = [
  { id: 'desktop',  label: 'Desktop',   w: 1200, h: 675, kind: 'landscape' },
  { id: 'laptop',   label: 'Laptop',    w: 1024, h: 576, kind: 'landscape' },
  { id: 'popoutL',  label: 'Popout L',  w: 800,  h: 450, kind: 'landscape' },
  { id: 'popoutS',  label: 'Popout S',  w: 400,  h: 225, kind: 'landscape-tiny' },
  { id: 'mobileL',  label: 'Mobile L',  w: 425,  h: 812, kind: 'portrait' },
  { id: 'mobileM',  label: 'Mobile M',  w: 375,  h: 667, kind: 'portrait' },
  { id: 'mobileS',  label: 'Mobile S',  w: 320,  h: 568, kind: 'portrait' },
];

// HUD region builder — adapts based on viewport kind
function getHudRegions(vp) {
  const { w, h, kind } = vp;
  if (kind === 'landscape') {
    return {
      topBar: { x: 0, y: 0, w, h: Math.max(44, h * 0.08) },
      sideBar: null,
      bottomBar: { x: 0, y: h - Math.max(60, h * 0.11), w, h: Math.max(60, h * 0.11) },
      gameArea: { x: 0, y: Math.max(44, h * 0.08), w, h: h - Math.max(44, h * 0.08) - Math.max(60, h * 0.11) },
    };
  }
  if (kind === 'landscape-tiny') {
    // Popout S — minimal HUD
    return {
      topBar: { x: 0, y: 0, w, h: 28 },
      sideBar: null,
      bottomBar: { x: 0, y: h - 38, w, h: 38 },
      gameArea: { x: 0, y: 28, w, h: h - 28 - 38 },
    };
  }
  // portrait
  return {
    topBar: { x: 0, y: 0, w, h: 56 },
    sideBar: null,
    bottomBar: { x: 0, y: h - 120, w, h: 120 },
    gameArea: { x: 0, y: 56, w, h: h - 56 - 120 },
  };
}

// === SCREEN RENDERERS ===

function ScreenLoading({ vp }) {
  const cx = vp.w / 2;
  const cy = vp.h / 2;
  const small = vp.w < 500;
  return (
    <div className="wf">
      <div className="wf-game" />
      <div className="wf-center">
        <div className="wf-logo" style={{ fontSize: small ? 14 : 22, padding: small ? '8px 16px' : '14px 28px' }}>
          FLAPPY
        </div>
        <div style={{
          width: small ? 120 : 200, height: 6, marginTop: 16,
          border: '1.5px solid #2a2a2a', borderRadius: 3,
          background: '#fff', position: 'relative', overflow: 'hidden'
        }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '60%', background: '#2a2a2a' }} />
        </div>
        <div style={{ marginTop: 10, fontSize: small ? 8 : 11, color: '#6b6b6b', letterSpacing: '0.1em' }}>
          LOADING ASSETS · 60%
        </div>
      </div>
      {!small && <div className="wf-anno" style={{ left: 12, bottom: 8 }}>v1.0.0</div>}
    </div>
  );
}

function ScreenIdle({ vp }) {
  const r = getHudRegions(vp);
  const portrait = vp.kind === 'portrait';
  const tiny = vp.kind === 'landscape-tiny';
  const cx = vp.w / 2;
  const cy = r.gameArea.y + r.gameArea.h / 2;

  return (
    <div className="wf">
      <div className="wf-game" />

      {/* Pipes hint */}
      <div className="wf-pipe top" style={{ left: vp.w * 0.55, top: 0, width: tiny ? 22 : 36, height: r.gameArea.y + r.gameArea.h * 0.35 }} />
      <div className="wf-pipe bottom" style={{ left: vp.w * 0.55, top: r.gameArea.y + r.gameArea.h * 0.65, width: tiny ? 22 : 36, height: r.gameArea.h * 0.35 }} />

      {/* Bird at center-left */}
      <div className="wf-bird" style={{ left: vp.w * 0.25 - 12, top: cy - 12, width: 24, height: 24 }} />

      {/* Ground */}
      <div className="wf-ground" style={{ height: tiny ? 10 : (portrait ? 18 : 22) }} />

      {/* Top bar */}
      {!tiny && (
        <>
          <div className="wf-chip" style={{ left: 12, top: 12 }}>
            <span className="lbl">BAL</span><span className="val">1,250.00</span>
          </div>
          <div className="wf-btn icon" style={{ right: 12, top: 12, width: portrait ? 40 : 32, height: portrait ? 40 : 32 }}>☰</div>
          <div className="wf-btn icon" style={{ right: portrait ? 60 : 50, top: 12, width: portrait ? 40 : 32, height: portrait ? 40 : 32 }}>♪</div>
        </>
      )}
      {tiny && (
        <div className="wf-chip" style={{ left: 6, top: 4, fontSize: 8, padding: '2px 5px' }}>
          <span className="val">1,250</span>
        </div>
      )}
      {tiny && <div className="wf-btn icon sm" style={{ right: 4, top: 2, width: 20, height: 20, fontSize: 10 }}>☰</div>}

      {/* CTA: Tap to start */}
      <div className="wf-center" style={{ top: cy }}>
        <div style={{
          fontSize: tiny ? 10 : (portrait ? 16 : 14),
          fontWeight: 700,
          background: 'rgba(255,255,255,0.9)',
          border: '1.5px solid #2a2a2a',
          borderRadius: 6,
          padding: tiny ? '4px 8px' : '8px 14px',
        }}>
          TAP TO FLAP
        </div>
      </div>

      {/* Bottom bar — bet controls + difficulty */}
      {!tiny && portrait && (
        <>
          {/* Difficulty selector (portrait — full row above bet) */}
          <div style={{ position: 'absolute', left: 12, right: 12, bottom: 70, display: 'flex', gap: 6 }}>
            {['EASY','MED','HARD','EXP'].map((d, i) => (
              <div key={d} className="wf-card" style={{
                flex: 1, height: 28, fontSize: 9, fontWeight: 700,
                background: i === 1 ? '#1a1a1a' : '#fff',
                color: i === 1 ? '#fff' : '#1a1a1a',
              }}>{d}</div>
            ))}
          </div>
          {/* Bet row */}
          <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
            <div className="wf-btn icon" style={{ position: 'static', width: 44, height: 44 }}>−</div>
            <div className="wf-chip lg" style={{ position: 'static', flex: 1, justifyContent: 'center' }}>
              <span className="lbl">BET</span><span className="val">1.00</span>
            </div>
            <div className="wf-btn icon" style={{ position: 'static', width: 44, height: 44 }}>+</div>
            <div className="wf-btn primary" style={{ position: 'static', height: 44, padding: '0 16px', fontSize: 13 }}>FLAP</div>
          </div>
          <div className="wf-anno" style={{ right: 12, bottom: 60 }}>radial menu →</div>
        </>
      )}
      {!tiny && !portrait && (
        <>
          {/* Difficulty centered */}
          <div style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', bottom: 12, display: 'flex', gap: 6 }}>
            {['EASY','MEDIUM','HARD','EXPERT'].map((d, i) => (
              <div key={d} className="wf-card" style={{
                width: 64, height: 32, fontSize: 9, fontWeight: 700,
                background: i === 1 ? '#1a1a1a' : '#fff',
                color: i === 1 ? '#fff' : '#1a1a1a',
              }}>{d}</div>
            ))}
          </div>
          {/* Bet left */}
          <div style={{ position: 'absolute', left: 12, bottom: 14, display: 'flex', gap: 6, alignItems: 'center' }}>
            <div className="wf-btn icon" style={{ position: 'static' }}>−</div>
            <div className="wf-chip lg" style={{ position: 'static' }}>
              <span className="lbl">BET</span><span className="val">1.00</span>
            </div>
            <div className="wf-btn icon" style={{ position: 'static' }}>+</div>
          </div>
          {/* FLAP right */}
          <div className="wf-btn primary" style={{ right: 12, bottom: 14, height: 36, padding: '0 24px', fontSize: 13 }}>FLAP</div>
          <div className="wf-btn" style={{ right: 130, bottom: 14, height: 36, padding: '0 12px' }}>AUTO</div>
          <div className="wf-btn" style={{ right: 178, bottom: 14, height: 36, padding: '0 12px' }}>TURBO</div>
        </>
      )}
      {tiny && (
        <>
          <div className="wf-chip" style={{ left: 4, bottom: 6, fontSize: 8, padding: '2px 5px' }}>
            <span className="val">×1.00</span>
          </div>
          <div className="wf-btn primary" style={{ right: 4, bottom: 4, height: 28, padding: '0 14px', fontSize: 10 }}>FLAP</div>
        </>
      )}
    </div>
  );
}

function ScreenPlay({ vp }) {
  const r = getHudRegions(vp);
  const portrait = vp.kind === 'portrait';
  const tiny = vp.kind === 'landscape-tiny';

  return (
    <div className="wf">
      <div className="wf-game" />
      {/* Pipes */}
      <div className="wf-pipe top" style={{ left: vp.w * 0.45, top: 0, width: tiny ? 22 : 36, height: r.gameArea.y + r.gameArea.h * 0.42 }} />
      <div className="wf-pipe bottom" style={{ left: vp.w * 0.45, top: r.gameArea.y + r.gameArea.h * 0.62, width: tiny ? 22 : 36, height: r.gameArea.h * 0.38 }} />
      <div className="wf-pipe top" style={{ left: vp.w * 0.75, top: 0, width: tiny ? 22 : 36, height: r.gameArea.y + r.gameArea.h * 0.28 }} />
      <div className="wf-pipe bottom" style={{ left: vp.w * 0.75, top: r.gameArea.y + r.gameArea.h * 0.55, width: tiny ? 22 : 36, height: r.gameArea.h * 0.45 }} />

      {/* Fruit */}
      <div className="wf-card" style={{ position: 'absolute', left: vp.w * 0.6, top: r.gameArea.y + r.gameArea.h * 0.4, width: 18, height: 18, borderRadius: '50%', fontSize: 8 }}>★</div>

      {/* Bird mid-flight */}
      <div className="wf-bird" style={{ left: vp.w * 0.22, top: r.gameArea.y + r.gameArea.h * 0.4, width: 24, height: 24 }} />

      {/* Ground */}
      <div className="wf-ground" style={{ height: tiny ? 10 : (portrait ? 18 : 22) }} />

      {/* Multiplier — center top, dominant */}
      {!tiny && (
        <div style={{
          position: 'absolute',
          left: '50%', transform: 'translateX(-50%)',
          top: portrait ? 64 : 56,
          background: 'rgba(0,0,0,0.85)',
          color: '#fff',
          padding: portrait ? '8px 18px' : '10px 24px',
          borderRadius: 8,
          border: '2px solid #fff',
          fontSize: portrait ? 24 : 32,
          fontWeight: 900,
          letterSpacing: '-0.02em',
        }}>×3.42</div>
      )}
      {tiny && (
        <div style={{
          position: 'absolute',
          left: '50%', transform: 'translateX(-50%)',
          top: 30,
          background: 'rgba(0,0,0,0.85)',
          color: '#fff',
          padding: '3px 8px',
          borderRadius: 4,
          fontSize: 13,
          fontWeight: 900,
        }}>×3.42</div>
      )}

      {/* HUD: balance + win */}
      {!tiny && (
        <>
          <div className="wf-chip" style={{ left: 12, top: 12 }}>
            <span className="lbl">BAL</span><span className="val">1,249.00</span>
          </div>
          <div className="wf-chip" style={{ left: 12, top: 44 }}>
            <span className="lbl">WIN</span><span className="val">3.42</span>
          </div>
          <div className="wf-btn icon" style={{ right: 12, top: 12 }}>⏸</div>
        </>
      )}
      {tiny && (
        <>
          <div className="wf-chip" style={{ left: 4, top: 4, fontSize: 7, padding: '1px 4px' }}>×3.42</div>
          <div className="wf-btn icon sm" style={{ right: 4, top: 2, width: 20, height: 20, fontSize: 9 }}>⏸</div>
        </>
      )}

      {/* Bonus buttons (STAR / SHIELD) — game-side */}
      {!tiny && (
        <>
          <div style={{
            position: 'absolute',
            right: portrait ? 12 : 12,
            bottom: portrait ? 140 : 70,
            display: 'flex', flexDirection: 'column', gap: 8
          }}>
            <div className="wf-btn icon lg" style={{ position: 'static', background: '#fff' }}>★</div>
            <div className="wf-btn icon lg" style={{ position: 'static', background: '#fff' }}>🛡</div>
          </div>
          <div className="wf-anno" style={{ right: 60, bottom: portrait ? 160 : 100 }}>↑ bonus rail</div>
        </>
      )}

      {/* Bottom: collected count + difficulty pill (read-only during play) */}
      {!tiny && !portrait && (
        <>
          <div className="wf-chip lg" style={{ left: 12, bottom: 14 }}>
            <span className="lbl">PIPES</span><span className="val">7</span>
          </div>
          <div className="wf-chip" style={{ left: 130, bottom: 18 }}>
            <span className="val">MEDIUM</span>
          </div>
          <div className="wf-chip lg" style={{ right: 12, bottom: 14 }}>
            <span className="lbl">×</span><span className="val">3.42</span>
          </div>
          <div className="wf-btn primary" style={{ right: 130, bottom: 14, height: 36, padding: '0 18px' }}>CASH OUT</div>
        </>
      )}
      {!tiny && portrait && (
        <>
          <div style={{ position: 'absolute', left: 12, right: 12, bottom: 64, display: 'flex', gap: 8 }}>
            <div className="wf-chip lg" style={{ position: 'static', flex: 1, justifyContent: 'center' }}>
              <span className="lbl">PIPES</span><span className="val">7</span>
            </div>
            <div className="wf-chip lg" style={{ position: 'static', flex: 1, justifyContent: 'center' }}>
              <span className="lbl">WIN</span><span className="val">3.42</span>
            </div>
          </div>
          <div className="wf-btn primary" style={{ left: 12, right: 12, bottom: 12, height: 44, fontSize: 13, width: 'auto' }}>CASH OUT · 3.42</div>
        </>
      )}
      {tiny && (
        <div className="wf-btn primary" style={{ right: 4, bottom: 4, left: 4, height: 28, fontSize: 10, width: 'auto' }}>CASH OUT 3.42</div>
      )}
    </div>
  );
}

function ScreenWin({ vp, big }) {
  const tiny = vp.kind === 'landscape-tiny';
  const portrait = vp.kind === 'portrait';
  return (
    <div className="wf">
      <div className="wf-game" />
      <div className="wf-scrim" />
      <div className="wf-center">
        <div style={{
          fontSize: tiny ? 8 : 11,
          letterSpacing: '0.2em',
          color: '#fff',
          marginBottom: tiny ? 4 : 8,
          fontWeight: 700,
        }}>{big ? 'BIG WIN!' : 'YOU WIN'}</div>
        <div className="wf-bignum" style={{
          color: '#fff',
          fontSize: tiny ? 32 : (portrait ? 56 : 80),
        }}>+24.50</div>
        <div style={{
          fontSize: tiny ? 7 : 10,
          color: 'rgba(255,255,255,0.7)',
          marginTop: tiny ? 2 : 6,
          letterSpacing: '0.05em',
        }}>×24.5 MULTIPLIER · 12 PIPES</div>
        <div style={{ marginTop: tiny ? 8 : 20, display: 'flex', gap: 8, justifyContent: 'center' }}>
          <div className="wf-btn" style={{
            position: 'static',
            background: 'rgba(255,255,255,0.15)',
            color: '#fff',
            borderColor: '#fff',
            height: tiny ? 22 : 36,
            padding: tiny ? '0 8px' : '0 16px',
            fontSize: tiny ? 9 : 11,
          }}>SHARE</div>
          <div className="wf-btn primary" style={{
            position: 'static',
            background: '#fff',
            color: '#1a1a1a',
            height: tiny ? 22 : 36,
            padding: tiny ? '0 10px' : '0 20px',
            fontSize: tiny ? 9 : 11,
          }}>PLAY AGAIN</div>
        </div>
      </div>
      {!tiny && <div className="wf-anno" style={{ left: 12, top: 12, color: '#fff' }}>scrim 45% · auto-dismiss 4s</div>}
    </div>
  );
}

function ScreenPartialWin({ vp }) {
  const tiny = vp.kind === 'landscape-tiny';
  const portrait = vp.kind === 'portrait';
  return (
    <div className="wf">
      <div className="wf-game" />
      <div className="wf-scrim" style={{ background: 'rgba(0,0,0,0.35)' }} />
      <div className="wf-center">
        <div style={{
          fontSize: tiny ? 8 : 11,
          letterSpacing: '0.2em',
          color: '#fff',
          marginBottom: tiny ? 4 : 8,
        }}>CASHED OUT</div>
        <div className="wf-bignum" style={{
          color: '#fff',
          fontSize: tiny ? 24 : (portrait ? 44 : 60),
        }}>+2.40</div>
        <div style={{
          fontSize: tiny ? 7 : 10,
          color: 'rgba(255,255,255,0.7)',
          marginTop: tiny ? 2 : 6,
        }}>×2.4 · BET 1.00 · 4 PIPES</div>
        <div style={{ marginTop: tiny ? 8 : 16 }}>
          <div className="wf-btn primary" style={{
            position: 'static',
            background: '#fff', color: '#1a1a1a',
            height: tiny ? 22 : 36,
            padding: tiny ? '0 10px' : '0 20px',
            fontSize: tiny ? 9 : 11,
          }}>NEXT ROUND</div>
        </div>
      </div>
    </div>
  );
}

function ScreenCrash({ vp }) {
  const tiny = vp.kind === 'landscape-tiny';
  const portrait = vp.kind === 'portrait';
  const r = getHudRegions(vp);
  return (
    <div className="wf">
      <div className="wf-game" />
      {/* Pipe + bird mid-collision */}
      <div className="wf-pipe top" style={{ left: vp.w * 0.45, top: 0, width: tiny ? 22 : 36, height: r.gameArea.y + r.gameArea.h * 0.45 }} />
      <div className="wf-bird" style={{ left: vp.w * 0.45 - 8, top: r.gameArea.y + r.gameArea.h * 0.45 - 8, width: 22, height: 22, background: '#6b6b6b' }} />
      <div className="wf-scrim" style={{ background: 'rgba(0,0,0,0.55)' }} />
      <div className="wf-center">
        <div style={{
          fontSize: tiny ? 8 : 11,
          letterSpacing: '0.2em',
          color: '#fff',
          marginBottom: tiny ? 4 : 8,
        }}>CRASHED</div>
        <div className="wf-bignum" style={{
          color: '#fff',
          fontSize: tiny ? 24 : (portrait ? 44 : 60),
        }}>×0.00</div>
        <div style={{
          fontSize: tiny ? 7 : 10,
          color: 'rgba(255,255,255,0.7)',
          marginTop: tiny ? 2 : 6,
        }}>BET 1.00 · 6 PIPES BEFORE CRASH</div>
        <div style={{ marginTop: tiny ? 8 : 16, display: 'flex', gap: 8, justifyContent: 'center' }}>
          <div className="wf-btn" style={{
            position: 'static',
            background: 'transparent', color: '#fff', borderColor: '#fff',
            height: tiny ? 22 : 36,
            padding: tiny ? '0 8px' : '0 16px',
            fontSize: tiny ? 9 : 11,
          }}>HOME</div>
          <div className="wf-btn primary" style={{
            position: 'static',
            background: '#fff', color: '#1a1a1a',
            height: tiny ? 22 : 36,
            padding: tiny ? '0 10px' : '0 20px',
            fontSize: tiny ? 9 : 11,
          }}>RETRY</div>
        </div>
      </div>
    </div>
  );
}

function ScreenBonusOverlay({ vp }) {
  const tiny = vp.kind === 'landscape-tiny';
  const portrait = vp.kind === 'portrait';
  const cardsCount = tiny ? 3 : 5;
  const cardW = tiny ? 32 : (portrait ? 60 : 76);
  const cardH = cardW * 1.4;
  return (
    <div className="wf">
      <div className="wf-game" />
      <div className="wf-scrim" />
      <div className="wf-center" style={{ width: '90%' }}>
        <div style={{
          fontSize: tiny ? 8 : 12,
          letterSpacing: '0.2em',
          color: '#fff',
          marginBottom: tiny ? 6 : 14,
          fontWeight: 700,
          textAlign: 'center',
        }}>PICK A CARD</div>
        <div style={{ display: 'flex', gap: tiny ? 4 : 8, justifyContent: 'center' }}>
          {Array.from({ length: cardsCount }).map((_, i) => (
            <div key={i} style={{
              width: cardW, height: cardH,
              background: i === 2 ? '#fff' : 'rgba(255,255,255,0.15)',
              border: '1.5px solid #fff',
              borderRadius: 6,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: i === 2 ? '#1a1a1a' : '#fff',
              fontSize: tiny ? 9 : 14,
              fontWeight: 700,
              transform: i === 2 ? 'translateY(-6px) scale(1.05)' : 'none',
            }}>{i === 2 ? '★' : '?'}</div>
          ))}
        </div>
        <div style={{
          fontSize: tiny ? 7 : 10,
          color: 'rgba(255,255,255,0.7)',
          marginTop: tiny ? 6 : 14,
          textAlign: 'center',
        }}>{cardsCount} cards · choose 1</div>
      </div>
    </div>
  );
}

function ScreenSettings({ vp }) {
  const tiny = vp.kind === 'landscape-tiny';
  const portrait = vp.kind === 'portrait';
  const panelW = portrait ? vp.w - 32 : Math.min(380, vp.w - 80);
  const panelH = portrait ? vp.h * 0.7 : Math.min(360, vp.h - 60);
  return (
    <div className="wf">
      <div className="wf-game" />
      <div className="wf-scrim" />
      <div className="wf-panel" style={{
        left: '50%', top: '50%',
        transform: 'translate(-50%, -50%)',
        width: panelW, height: panelH,
        padding: tiny ? 8 : 16,
      }}>
        <div className="wf-panel-title">SETTINGS</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: tiny ? 4 : 10, fontSize: tiny ? 8 : 11 }}>
          {[
            ['Sound', 'ON'],
            ['Music', 'ON'],
            ['Haptics', 'OFF'],
            ['Quick Spin', 'OFF'],
            ['Language', 'EN'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #e0e0d8' }}>
              <span style={{ color: '#6b6b6b' }}>{k}</span>
              <span style={{ fontWeight: 700 }}>{v}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: tiny ? 6 : 14 }}>
          <div className="wf-btn" style={{ position: 'static', flex: 1, height: tiny ? 22 : 32, fontSize: tiny ? 8 : 10 }}>RULES</div>
          <div className="wf-btn" style={{ position: 'static', flex: 1, height: tiny ? 22 : 32, fontSize: tiny ? 8 : 10 }}>PAYTABLE</div>
          <div className="wf-btn" style={{ position: 'static', flex: 1, height: tiny ? 22 : 32, fontSize: tiny ? 8 : 10 }}>HISTORY</div>
        </div>
        <div className="wf-btn primary" style={{
          position: 'absolute', left: tiny ? 8 : 16, right: tiny ? 8 : 16, bottom: tiny ? 8 : 16,
          height: tiny ? 24 : 36, fontSize: tiny ? 9 : 11,
          width: 'auto',
        }}>RESUME</div>
      </div>
    </div>
  );
}

function ScreenPaytable({ vp }) {
  const tiny = vp.kind === 'landscape-tiny';
  const portrait = vp.kind === 'portrait';
  const panelW = portrait ? vp.w - 24 : Math.min(420, vp.w - 60);
  const panelH = portrait ? vp.h - 80 : Math.min(380, vp.h - 50);
  const cols = tiny ? 2 : (portrait ? 2 : 3);
  return (
    <div className="wf">
      <div className="wf-game" />
      <div className="wf-scrim" />
      <div className="wf-panel" style={{
        left: '50%', top: '50%',
        transform: 'translate(-50%, -50%)',
        width: panelW, height: panelH,
        padding: tiny ? 8 : 14,
        overflow: 'hidden',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: tiny ? 6 : 10 }}>
          <div className="wf-panel-title" style={{ margin: 0 }}>PAYTABLE</div>
          <div style={{ fontSize: tiny ? 7 : 9, color: '#6b6b6b' }}>RTP 96.5%</div>
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: tiny ? 4 : 8,
        }}>
          {[
            ['★', 'STAR', '×5'],
            ['🛡', 'SHIELD', 'PROTECT'],
            ['🍎', 'APPLE', '×1.2'],
            ['🍌', 'BANANA', '×1.5'],
            ['🍇', 'GRAPE', '×2'],
            ['💎', 'GEM', '×10'],
          ].slice(0, tiny ? 4 : 6).map(([icon, name, val]) => (
            <div key={name} style={{
              border: '1px solid #c8c8c0',
              borderRadius: 4,
              padding: tiny ? 4 : 8,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: tiny ? 1 : 4,
              fontSize: tiny ? 7 : 10,
            }}>
              <div style={{ fontSize: tiny ? 12 : 20 }}>{icon}</div>
              <div style={{ fontWeight: 700 }}>{name}</div>
              <div style={{ color: '#6b6b6b' }}>{val}</div>
            </div>
          ))}
        </div>
        {!tiny && (
          <div style={{ marginTop: 10, fontSize: 9, color: '#6b6b6b', lineHeight: 1.5 }}>
            Pass through pipes to grow multiplier · Cash out anytime · Crash = ×0
          </div>
        )}
        <div className="wf-btn icon" style={{ right: 8, top: 8, width: 24, height: 24, fontSize: 12 }}>×</div>
      </div>
    </div>
  );
}

// === MAP ===
const SCREENS = {
  loading:    { label: 'Loading',     render: ScreenLoading },
  idle:       { label: 'Idle / Menu', render: ScreenIdle },
  play:       { label: 'In-Game',     render: ScreenPlay },
  partial:    { label: 'Partial Win', render: ScreenPartialWin },
  bigwin:     { label: 'Big Win',     render: (p) => <ScreenWin {...p} big /> },
  crash:      { label: 'Crash',       render: ScreenCrash },
  bonus:      { label: 'Bonus Overlay', render: ScreenBonusOverlay },
  settings:   { label: 'Settings',    render: ScreenSettings },
  paytable:   { label: 'Paytable',    render: ScreenPaytable },
};

const SCREEN_ORDER = ['loading','idle','play','partial','bigwin','crash','bonus','settings','paytable'];

window.WF = { VIEWPORTS, SCREENS, SCREEN_ORDER };
