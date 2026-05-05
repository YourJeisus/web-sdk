/* global React, UI */
const { useState, useEffect, useMemo } = React;
const {
  VIEWPORTS, SCREENS, getTier,
  Sky, GameField,
  BalanceChip, WinChip, MultDisplay, DiffGroup, BetStepper, BonusBtn,
} = UI;

// ============ SCREEN: LOADING ============
function ScreenLoading({ vp, tier }) {
  const [pct, setPct] = useState(15);
  useEffect(() => {
    const t = setInterval(() => setPct(p => p >= 100 ? 15 : p + 3), 120);
    return () => clearInterval(t);
  }, []);
  const small = tier === 'xs' || tier === 'sm-port';
  return (
    <>
      <Sky vp={vp} />
      <div style={{
        position: 'absolute', inset: 0, display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: small ? 16 : 28,
      }}>
        <div className="logo-flappy" style={{ fontSize: tier === 'xs' ? 24 : (small ? 38 : 64) }}>
          Flappy
          <span className="sub" style={{ fontSize: tier === 'xs' ? 6 : (small ? 9 : 13) }}>Multiplier</span>
        </div>
        <div className="load-bar" style={{ width: tier === 'xs' ? 140 : (small ? 200 : 300) }}>
          <div className="fill" style={{ width: `${pct}%` }} />
          <div className="shine" style={{ left: `${pct - 10}%` }} />
        </div>
        <div style={{ color: '#6b3d05', fontWeight: 700, fontSize: small ? 10 : 13, letterSpacing: '0.15em' }}>
          LOADING · {pct}%
        </div>
      </div>
      <UI.Ground vp={vp} tier={tier} />
    </>
  );
}

// ============ SCREEN: IDLE ============
function ScreenIdle({ vp, tier, difficulty, onDiff, bet, onBet, onPlay, onOpenBet }) {
  const small = tier === 'xs';
  return (
    <>
      <Sky vp={vp} />
      <GameField vp={vp} tier={tier} state="idle" />

      {/* Top HUD: balance + sound + menu */}
      {small && (
        <div className="hud-top" style={{ padding: 6 }}>
          <BalanceChip value="1,250" />
          <div style={{ display: 'flex', gap: 4 }}>
            <button className="icon-btn xs" aria-label="sound">♪</button>
            <button className="icon-btn xs" aria-label="menu">☰</button>
          </div>
        </div>
      )}
      {!small && (
        <div className="hud-top">
          <BalanceChip />
          <div style={{ display: 'flex', gap: 8 }}>
            <button className={`icon-btn${tier === 'sm-land' ? ' sm' : ''}`} aria-label="sound">♪</button>
            <button className={`icon-btn${tier === 'sm-land' ? ' sm' : ''}`} aria-label="menu">☰</button>
          </div>
        </div>
      )}

      {/* Bonus shop rail — buy STAR / SHIELD before takeoff (idle only) */}
      {!small && (
        <div style={{
          position: 'absolute',
          left: tier === 'sm-port' ? 8 : 14,
          top: '50%',
          transform: 'translateY(-50%)',
          display: 'flex', flexDirection: 'column', gap: 10,
          zIndex: 25,
        }}>
          <BonusBtn kind="star" cost="0.50" size={tier === 'sm-land' || tier === 'sm-port' ? 'sm' : ''} />
          <BonusBtn kind="shield" cost="1.00" size={tier === 'sm-land' || tier === 'sm-port' ? 'sm' : ''} />
        </div>
      )}

      {/* Center hint */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: '38%',
        textAlign: 'center', zIndex: 10, pointerEvents: 'none',
      }}>
        <div className="tap-hint" style={{ fontSize: tier === 'xs' ? 10 : (tier === 'sm-port' ? 14 : 22) }}>
          Tap to flap!
        </div>
      </div>

      {/* Bottom HUD */}
      {tier === 'xs' && (
        <div className="hud-bottom" style={{ padding: 4 }}>
          <div className="action-row">
            <button className="sec-btn sm" style={{ padding: '3px 6px', fontSize: 8 }}>AUTO</button>
            <div className="center-cluster">
              <BetStepper value={bet} size="sm" onMinus={() => onBet(-1)} onPlus={() => onBet(1)} onBetClick={onOpenBet} />
              <button className="primary-btn xs" onClick={onPlay}>FLAP</button>
            </div>
            <button className="sec-btn sm" style={{ padding: '3px 6px', fontSize: 8 }}>TURBO</button>
          </div>
        </div>
      )}
      {tier === 'sm-land' && (
        <div className="hud-bottom" style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'stretch' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <DiffGroup value={difficulty} onChange={onDiff} size="sm" />
          </div>
          <div className="action-row">
            <button className="sec-btn sm">AUTO</button>
            <div className="center-cluster">
              <BetStepper value={bet} size="sm" onMinus={() => onBet(-1)} onPlus={() => onBet(1)} onBetClick={onOpenBet} />
              <button className="primary-btn sm" onClick={onPlay}>FLAP</button>
            </div>
            <button className="sec-btn sm">TURBO</button>
          </div>
        </div>
      )}
      {tier === 'md' && (
        <div className="hud-bottom" style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'stretch' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <DiffGroup value={difficulty} onChange={onDiff} />
          </div>
          <div className="action-row">
            <button className="sec-btn">AUTO</button>
            <div className="center-cluster">
              <BetStepper value={bet} onMinus={() => onBet(-1)} onPlus={() => onBet(1)} onBetClick={onOpenBet} />
              <button className="primary-btn" onClick={onPlay}>FLAP</button>
            </div>
            <button className="sec-btn">TURBO</button>
          </div>
        </div>
      )}
      {tier === 'sm-port' && (
        <div className="hud-bottom" style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
          <DiffGroup value={difficulty} onChange={onDiff} size="sm" />
          <div className="action-row" style={{ width: '100%' }}>
            <button className="sec-btn sm">AUTO</button>
            <div className="center-cluster">
              <BetStepper value={bet} size="sm" onMinus={() => onBet(-1)} onPlus={() => onBet(1)} onBetClick={onOpenBet} />
              <button className="primary-btn" onClick={onPlay}>FLAP</button>
            </div>
            <button className="sec-btn sm">TURBO</button>
          </div>
        </div>
      )}
    </>
  );
}

// ============ SCREEN: PLAY ============
// Comments from Alex addressed:
// - No pause button; only sound (active) + menu (disabled during play)
// - No CASH OUT button; FLAP center, AUTO/TURBO sides
// - No bonus cards on field (those are idle-only)
// - Multiplier hero at top center
function ScreenPlay({ vp, tier, difficulty, bet, onBet, onOpenBet }) {
  const small = tier === 'xs';
  const mSize = tier === 'xs' ? 'xs' : (tier === 'sm-land' || tier === 'sm-port' ? 'sm' : '');
  const iconCls = tier === 'sm-land' ? 'icon-btn sm' : (small ? 'icon-btn xs' : 'icon-btn');
  return (
    <>
      <Sky vp={vp} />
      <GameField vp={vp} tier={tier} state="play" />

      {/* Multiplier hero */}
      <div style={{
        position: 'absolute', left: '50%', top: small ? 4 : (tier === 'sm-port' ? 12 : 18),
        transform: 'translateX(-50%)', zIndex: 25,
      }}>
        <MultDisplay value="×3.42" size={mSize} />
      </div>

      {/* Top HUD: balance + sound (active) + menu (disabled during play) */}
      <div className="hud-top" style={small ? { padding: 4 } : undefined}>
        <BalanceChip value={small ? '1,249' : '1,249.00'} size={small ? 'sm' : ''} />
        <div style={{ display: 'flex', gap: small ? 4 : 8 }}>
          <button className={iconCls} aria-label="sound">♪</button>
          <button className={iconCls} aria-label="menu" disabled style={{ opacity: 0.4, cursor: 'not-allowed' }}>☰</button>
        </div>
      </div>

      {/* Bottom HUD: AUTO | (BET + FLAP) | TURBO  — same shape on every tier */}
      {small && (
        <div className="hud-bottom" style={{ padding: 4 }}>
          <div className="action-row">
            <button className="sec-btn sm" style={{ padding: '3px 6px', fontSize: 8 }}>AUTO</button>
            <div className="center-cluster">
              <BetStepper value={bet} size="sm" onMinus={() => onBet(-1)} onPlus={() => onBet(1)} onBetClick={onOpenBet} />
              <button className="primary-btn xs">FLAP</button>
            </div>
            <button className="sec-btn sm" style={{ padding: '3px 6px', fontSize: 8 }}>TURBO</button>
          </div>
        </div>
      )}
      {tier === 'sm-land' && (
        <div className="hud-bottom">
          <div className="action-row">
            <button className="sec-btn sm">AUTO</button>
            <div className="center-cluster">
              <BetStepper value={bet} size="sm" onMinus={() => onBet(-1)} onPlus={() => onBet(1)} onBetClick={onOpenBet} />
              <button className="primary-btn sm">FLAP</button>
            </div>
            <button className="sec-btn sm">TURBO</button>
          </div>
        </div>
      )}
      {tier === 'md' && (
        <div className="hud-bottom">
          <div className="action-row">
            <button className="sec-btn">AUTO</button>
            <div className="center-cluster">
              <BetStepper value={bet} onMinus={() => onBet(-1)} onPlus={() => onBet(1)} onBetClick={onOpenBet} />
              <button className="primary-btn">FLAP</button>
            </div>
            <button className="sec-btn">TURBO</button>
          </div>
        </div>
      )}
      {tier === 'sm-port' && (
        <div className="hud-bottom">
          <div className="action-row">
            <button className="sec-btn sm">AUTO</button>
            <div className="center-cluster">
              <BetStepper value={bet} size="sm" onMinus={() => onBet(-1)} onPlus={() => onBet(1)} onBetClick={onOpenBet} />
              <button className="primary-btn">FLAP</button>
            </div>
            <button className="sec-btn sm">TURBO</button>
          </div>
        </div>
      )}
    </>
  );
}

// ============ RESULT SCREENS ============
function ResultScreen({ vp, tier, kind, onReplay }) {
  const sizeCls = tier === 'xs' ? 'xs' : (tier === 'sm-land' || tier === 'sm-port' ? 'sm' : '');
  const isBig = kind === 'bigwin';
  const data = {
    bigwin:  { title: 'BIG WIN!',     amount: '+24.50', sub: '×24.5  ·  12 pipes' },
    partial: { title: 'CASHED OUT',   amount: '+2.40',  sub: '×2.4  ·  4 pipes' },
    crash:   { title: 'CRASHED',      amount: '×0.00',  sub: 'BET 1.00  ·  6 pipes' },
  }[kind];

  return (
    <>
      <Sky vp={vp} />
      <GameField vp={vp} tier={tier} state={kind === 'crash' ? 'crash' : 'play'} />
      <div className={`scrim${kind === 'crash' ? ' dark' : ''}${isBig ? ' bigwin' : ''}`} />
      {isBig && <div className="rays" />}
      <div className="overlay-card">
        <div className={`result-banner${kind === 'crash' ? ' crash' : ''}${isBig ? ' bigwin' : ''}${sizeCls ? ' ' + sizeCls : ''}`}>
          {isBig && <div className="crown">★★★</div>}
          <div className="rb-title">{data.title}</div>
          <div className="rb-amount">{data.amount}</div>
          <div className="rb-sub">{data.sub}</div>
          <div className="rb-actions">
            <button className={`sec-btn${tier === 'xs' ? ' sm' : ''}`}>{kind === 'crash' ? 'HOME' : 'SHARE'}</button>
            <button className={`primary-btn${tier === 'xs' ? ' xs' : (sizeCls ? ' sm' : '')}`} onClick={onReplay}>
              {kind === 'crash' ? 'RETRY' : 'PLAY AGAIN'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ============ BONUS OVERLAY ============
function ScreenBonus({ vp, tier }) {
  const small = tier === 'xs';
  const portrait = tier === 'sm-port';
  const cardCount = small ? 3 : 5;
  // Larger cards so big typography reads on every viewport
  const cardW = small ? 78 : (portrait ? 96 : (tier === 'sm-land' ? 108 : 158));
  const cardH = cardW * 1.45;
  const [revealed, setRevealed] = useState(null);

  // Pre-baked prize tiers per card position (in real game these'd be RNG)
  const CARDS = cardCount === 3
    ? [
        { mult: '×1.5',  amount: '+1.50',  tier: 'bronze' },
        { mult: '×5',    amount: '+5.00',  tier: 'gold' },
        { mult: '×10',   amount: '+10.00', tier: 'ruby' },
      ]
    : [
        { mult: '×1.5',  amount: '+1.50',  tier: 'bronze' },
        { mult: '×3',    amount: '+3.00',  tier: 'silver' },
        { mult: '×5',    amount: '+5.00',  tier: 'gold' },
        { mult: '×10',   amount: '+10.00', tier: 'ruby' },
        { mult: '×25',   amount: '+25.00', tier: 'diamond' },
      ];

  return (
    <>
      <Sky vp={vp} />
      <GameField vp={vp} tier={tier} state="idle" />
      <div className="scrim" />
      <div className="overlay-card" style={{ width: '94%' }}>
        <div className="tap-hint" style={{ fontSize: small ? 13 : (portrait ? 20 : 26), marginBottom: small ? 10 : 18 }}>
          {revealed === null ? 'Pick a card!' : 'Lucky pick!'}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: small ? 8 : 16, perspective: 1400 }}>
          {CARDS.map((card, i) => (
            <div
              key={i}
              className={`pick-card${revealed === i ? ' revealed' : ''}${revealed !== null && revealed !== i ? ' dimmed' : ''}`}
              style={{ width: cardW, height: cardH, '--pcw': `${cardW}px` }}
              onClick={() => revealed === null && setRevealed(i)}
            >
              <div className="pick-card-inner">
                <div className="pick-card-face pick-card-back">
                  <div className="pick-card-back-crest">
                    <div className="pcb-f">F</div>
                  </div>
                </div>
                <div className={`pick-card-face pick-card-front tier-${card.tier}`}>
                  <div className="pick-card-front-sparkle" />
                  <div className="pick-card-prize">
                    <div className="pcp-ribbon">PRIZE</div>
                    <div className="pcp-mult">{card.mult}</div>
                    <div className="pcp-amount-chip">
                      <div className="pcp-coin">$</div>
                      <div className="pcp-amount">{card.amount}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        {revealed !== null && (
          <div style={{ marginTop: small ? 14 : 26, display: 'flex', justifyContent: 'center' }}>
            <div className="chip" style={{ fontSize: small ? 13 : 18, padding: small ? '7px 14px' : '12px 22px' }}>
              <div className="chip-icon" style={{ background: 'linear-gradient(180deg, #6ee06a, #2bb13a)' }}>+</div>
              <div>
                <div className="lbl">YOU WON</div>
                <div className="val">{CARDS[revealed].amount}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ============ SETTINGS ============
function ScreenSettings({ vp, tier, onClose }) {
  const small = tier === 'xs';
  const w = small ? vp.w - 24 : (tier === 'sm-port' ? vp.w - 32 : Math.min(380, vp.w - 80));
  const h = small ? vp.h - 30 : 'auto';
  const [opts, setOpts] = useState({ sound: true, music: true, haptics: false, autoSpin: false });
  return (
    <>
      <Sky vp={vp} />
      <GameField vp={vp} tier={tier} state="idle" />
      <div className="scrim" />
      <div className="modal" style={{ width: w, padding: small ? 10 : 18, fontSize: small ? 11 : 14 }}>
        <button className="icon-btn sm modal-close" onClick={onClose}>×</button>
        <div className="modal-title" style={{ fontSize: small ? 13 : 18 }}>Settings</div>
        {Object.entries({ Sound: 'sound', Music: 'music', Haptics: 'haptics', 'Auto-Spin': 'autoSpin' }).map(([label, key]) => (
          <div className="modal-row" key={key} style={{ padding: small ? '6px 4px' : '10px 6px' }}>
            <span className="row-label" style={{ fontSize: small ? 11 : 14 }}>{label}</span>
            <div className={`toggle${opts[key] ? ' on' : ''}`} onClick={() => setOpts({ ...opts, [key]: !opts[key] })} />
          </div>
        ))}
        <div style={{ display: 'flex', gap: 6, marginTop: small ? 8 : 14 }}>
          <button className={`sec-btn${small ? ' sm' : ''}`} style={{ flex: 1 }}>Rules</button>
          <button className={`sec-btn${small ? ' sm' : ''}`} style={{ flex: 1 }}>History</button>
        </div>
        <button className={`primary-btn green${small ? ' sm' : ''}`} style={{ width: '100%', marginTop: small ? 8 : 14 }} onClick={onClose}>
          Resume
        </button>
      </div>
    </>
  );
}

// ============ PAYTABLE ============
function ScreenPaytable({ vp, tier, onClose }) {
  const small = tier === 'xs';
  const portrait = tier === 'sm-port';
  const w = small ? vp.w - 16 : (portrait ? vp.w - 24 : Math.min(480, vp.w - 60));
  const cols = small ? 4 : (portrait ? 4 : 4);
  const items = [
    { icon: 'render/apple.png',         name: 'APPLE',     mult: '×1.5' },
    { icon: 'render/banana.png',        name: 'BANANA',    mult: '×2' },
    { icon: 'render/strawberry.png',    name: 'BERRY',     mult: '×3' },
    { icon: 'render/star_fruit.png',    name: 'STAR',      mult: '×5' },
    { icon: 'render/golden_ananas.png', name: 'GOLDEN',    mult: '×10' },
    { icon: 'render/armor.png',         name: 'SHIELD',    mult: 'PROTECT' },
    { icon: 'render/bad_apple.png',     name: 'ROTTEN',    mult: '×0.5' },
    { icon: 'render/bad_chernika.png',  name: 'BOMB',      mult: 'CRASH' },
  ];
  return (
    <>
      <Sky vp={vp} />
      <GameField vp={vp} tier={tier} state="idle" />
      <div className="scrim" />
      <div className="modal" style={{ width: w, padding: small ? 10 : 18 }}>
        <button className="icon-btn sm modal-close" onClick={onClose}>×</button>
        <div className="modal-title" style={{ fontSize: small ? 13 : 18, marginBottom: small ? 6 : 12 }}>Paytable</div>
        <div style={{ fontSize: small ? 8 : 10, color: '#6b3d05', textAlign: 'center', marginTop: -6, marginBottom: 8, fontWeight: 700, letterSpacing: '0.1em' }}>
          RTP 96.5%
        </div>
        <div className="paytable-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: small ? 4 : 8 }}>
          {items.map(it => (
            <div className="paytable-cell" key={it.name} style={{ padding: small ? '4px 2px 2px' : '8px 6px 6px' }}>
              <div className="pt-icon" style={{
                width: small ? 24 : 40,
                height: small ? 24 : 40,
                backgroundImage: `url(${it.icon})`,
              }} />
              <div className="pt-name" style={{ fontSize: small ? 7 : 10 }}>{it.name}</div>
              <div className="pt-mult" style={{ fontSize: small ? 9 : 13 }}>{it.mult}</div>
            </div>
          ))}
        </div>
        {!small && (
          <div style={{ marginTop: 10, fontSize: 11, color: '#6b3d05', lineHeight: 1.5, textAlign: 'center', fontWeight: 600 }}>
            Pass pipes → grow multiplier · Cash out anytime · Bomb = ×0
          </div>
        )}
      </div>
    </>
  );
}

window.SCREENS = {
  loading:  ScreenLoading,
  idle:     ScreenIdle,
  play:     ScreenPlay,
  partial:  (p) => <ResultScreen {...p} kind="partial" />,
  bigwin:   (p) => <ResultScreen {...p} kind="bigwin" />,
  crash:    (p) => <ResultScreen {...p} kind="crash" />,
  bonus:    ScreenBonus,
  settings: ScreenSettings,
  paytable: ScreenPaytable,
};
