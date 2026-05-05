/* global React */
const { useState, useEffect, useRef, useMemo } = React;

// === VIEWPORT TIERS ===
// Returns "tier" used by all screens to scale UI components.
// xs = popout S (very tight), sm = mobile or popout L, md = laptop/desktop landscape
function getTier(w, h) {
  if (w < 460 && h < 300) return 'xs'; // popout S
  if (w < 850 && h <= 470) return 'sm-land'; // popout L
  if (w < 460) return 'sm-port'; // mobile
  return 'md';
}

const VIEWPORTS = [
  { id: 'desktop',  label: 'Desktop',   w: 1200, h: 675 },
  { id: 'laptop',   label: 'Laptop',    w: 1024, h: 576 },
  { id: 'popoutL',  label: 'Popout L',  w: 800,  h: 450 },
  { id: 'popoutS',  label: 'Popout S',  w: 400,  h: 225 },
  { id: 'mobileL',  label: 'Mobile L',  w: 425,  h: 812 },
  { id: 'mobileM',  label: 'Mobile M',  w: 375,  h: 667 },
  { id: 'mobileS',  label: 'Mobile S',  w: 320,  h: 568 },
];

const SCREENS = [
  { id: 'loading',  label: 'Loading' },
  { id: 'idle',     label: 'Idle' },
  { id: 'play',     label: 'Play' },
  { id: 'partial',  label: 'Partial' },
  { id: 'bigwin',   label: 'Big Win' },
  { id: 'crash',    label: 'Crash' },
  { id: 'bonus',    label: 'Bonus' },
  { id: 'settings', label: 'Settings' },
  { id: 'paytable', label: 'Paytable' },
];

// === SHARED LAYERS ===

function Sky({ vp }) {
  return (
    <div className="bg-layer">
      <img className="bg-img" src="render/bg.png" alt="" />
    </div>
  );
}

function Ground({ vp, tier }) {
  const h = tier === 'xs' ? 32 : (tier === 'sm-land' ? 52 : (tier === 'sm-port' ? 76 : 92));
  return <div className="ground-strip" style={{ height: h }} />;
}

// Modular pipes: cap (pipe_up.png, ~1.55:1 aspect) sits at the gap edge,
// body (pipe_part.png) tiles to fill the rest. Works at any height.
// Body and cap share the SAME width (capWidth) so there's no inset step at the seam.
function Pipe({ left, gapTop, gapHeight, fieldH, width }) {
  const capAspect = 308 / 198;              // pipe_up.png natural ratio (W/H)
  const bodyWidth = width * 1.18;           // match cap width — no step at the seam
  const bodyLeft = -(bodyWidth - width) / 2;
  const capWidth = bodyWidth;
  const capLeft = bodyLeft;
  const capHeight = capWidth / capAspect;
  const bodyOverlap = capHeight * 0.62;     // cap art has body baked in below the rim — overlap so seam disappears

  const botTop = gapTop + gapHeight;
  const botHeight = fieldH - botTop;

  return (
    <>
      {/* TOP pipe: body fills from top, cap at the bottom edge (flipped) facing into gap */}
      <div className="pipe-wrap" style={{ left, top: 0, width, height: gapTop }}>
        <div className="pipe-body" style={{ left: bodyLeft, width: bodyWidth, top: 0, height: Math.max(0, gapTop - bodyOverlap) }} />
        <img className="pipe-cap-img flip" src="render/pipe_up.png"
             style={{ width: capWidth, left: capLeft, top: gapTop - capHeight }} alt="" />
      </div>
      {/* BOTTOM pipe: cap at top facing into gap, body fills downward */}
      <div className="pipe-wrap" style={{ left, top: botTop, width, height: botHeight }}>
        <img className="pipe-cap-img" src="render/pipe_up.png"
             style={{ width: capWidth, left: capLeft, top: 0 }} alt="" />
        <div className="pipe-body" style={{ left: bodyLeft, width: bodyWidth, top: bodyOverlap, height: `calc(100% - ${bodyOverlap}px)` }} />
      </div>
    </>
  );
}

function Bird({ x, y, size = 60, rotation = -8 }) {
  return (
    <div className="bird" style={{
      left: x - size / 2,
      top: y - size / 2,
      width: size, height: size,
      transform: `rotate(${rotation}deg)`,
    }} />
  );
}

const FRUIT_URL = {
  apple: 'render/apple.png',
  banana: 'render/banana.png',
  strawberry: 'render/strawberry.png',
  star: 'render/star_fruit.png',
  golden: 'render/golden_ananas.png',
  bad: 'render/bad_apple.png',
  bad2: 'render/bad_chernika.png',
  armor: 'render/armor.png',
  good: 'render/apple.png',
};

function Fruit({ x, y, kind = 'apple', size = 38 }) {
  const url = FRUIT_URL[kind] || FRUIT_URL.apple;
  return (
    <div className="fruit" style={{
      left: x - size / 2,
      top: y - size / 2,
      width: size, height: size,
      backgroundImage: `url(${url})`,
    }} />
  );
}

// === GAME FIELD COMPOSER ===
// Builds pipes + bird + fruits sized for viewport
function GameField({ vp, tier, state }) {
  const W = vp.w, H = vp.h;
  // ground height
  const groundH = tier === 'xs' ? 32 : (tier === 'sm-land' ? 52 : (tier === 'sm-port' ? 76 : 92));
  // top hud reserved
  const topH = tier === 'xs' ? 0 : (tier === 'sm-port' ? 56 : 0);
  // Pipes extend slightly INTO the ground so they meet the grass line — no visible gap.
  // ground.png has grass at the top ~25%; pipes need to go past that.
  const groundOverlap = groundH * 0.35;
  const fieldH = H - groundH + groundOverlap;
  const pipeW = tier === 'xs' ? 28 : (tier === 'sm-land' ? 44 : (tier === 'sm-port' ? 56 : 70));
  const gapH = tier === 'xs' ? fieldH * 0.45 : fieldH * 0.36;

  // Bird/fruit sizes
  const birdSize = tier === 'xs' ? 24 : (tier === 'sm-land' ? 36 : (tier === 'sm-port' ? 48 : 64));
  const fruitSize = tier === 'xs' ? 18 : (tier === 'sm-land' ? 26 : (tier === 'sm-port' ? 32 : 42));

  // Bird position
  const birdX = state === 'idle' ? W * 0.32 : W * 0.28;
  const birdY = state === 'crash' ? fieldH * 0.55 : fieldH * 0.5;
  const birdRot = state === 'crash' ? 30 : (state === 'play' ? -12 : -4);

  // Pipe positions for play state
  const showPipes = state !== 'loading';
  const pipes = state === 'idle'
    ? [{ left: W * 0.62, gapTop: fieldH * 0.32, key: 'p0' }]
    : state === 'crash'
    ? [{ left: W * 0.36, gapTop: fieldH * 0.18, key: 'pc', narrow: true }]
    : [
        { left: W * 0.45, gapTop: fieldH * 0.3, key: 'p1' },
        { left: W * 0.78, gapTop: fieldH * 0.18, key: 'p2' },
      ];

  // Fruits during play — variety from render set (no SUPER GAME cards on field!)
  const fruits = state === 'play' ? [
    { x: W * 0.58, y: fieldH * 0.46, kind: 'apple', key: 'f1' },
    { x: W * 0.72, y: fieldH * 0.62, kind: 'banana', key: 'f2' },
    { x: W * 0.92, y: fieldH * 0.34, kind: 'star', key: 'f3' },
    { x: W * 1.05, y: fieldH * 0.55, kind: 'strawberry', key: 'f4' },
  ].filter(f => f.x < W * 1.0) : state === 'idle' ? [
    { x: W * 0.5, y: fieldH * 0.32, kind: 'apple', key: 'fi' },
  ] : [];

  return (
    <>
      {showPipes && pipes.map(p => (
        <Pipe key={p.key}
          left={p.left} gapTop={p.gapTop} gapHeight={gapH}
          fieldH={fieldH} width={pipeW}
        />
      ))}
      {fruits.map(f => (
        <Fruit key={f.key} x={f.x} y={f.y} kind={f.kind} size={fruitSize} />
      ))}
      {state !== 'loading' && (
        <Bird x={birdX} y={birdY} size={birdSize} rotation={birdRot} />
      )}
      <Ground vp={vp} tier={tier} />
    </>
  );
}

// === HUD ELEMENTS ===

function BalanceChip({ value = '1,250.00', size = '' }) {
  const cls = `chip${size ? ' ' + size : ''}`;
  return (
    <div className={cls}>
      <div className="chip-icon">$</div>
      <div>
        <div className="lbl">Balance</div>
        <div className="val">{value}</div>
      </div>
    </div>
  );
}

function WinChip({ value = '0.00', size = '' }) {
  const cls = `chip${size ? ' ' + size : ''}`;
  return (
    <div className={cls}>
      <div className="chip-icon" style={{ background: 'linear-gradient(180deg, #6ee06a, #2bb13a)' }}>+</div>
      <div>
        <div className="lbl">Win</div>
        <div className="val">{value}</div>
      </div>
    </div>
  );
}

function MultDisplay({ value = '×3.42', size = '' }) {
  return (
    <div className={`mult-display${size ? ' ' + size : ''}`}>
      <div className="mult-label">Multiplier</div>
      <div className="mult-value">{value}</div>
    </div>
  );
}

function DiffGroup({ value = 'MEDIUM', onChange, size = '', compact = false }) {
  const opts = compact ? ['EZ', 'MD', 'HD', 'EX'] : ['EASY', 'MEDIUM', 'HARD', 'EXPERT'];
  const vals = ['EASY', 'MEDIUM', 'HARD', 'EXPERT'];
  return (
    <div className={`diff-group${size ? ' ' + size : ''}`}>
      {opts.map((label, i) => (
        <button
          key={vals[i]}
          className={`diff-pill${size === 'sm' ? ' sm' : ''}${value === vals[i] ? ' active' : ''}`}
          onClick={() => onChange?.(vals[i])}
        >{label}</button>
      ))}
    </div>
  );
}

function BetStepper({ value = '1.00', onMinus, onPlus, size = '', onBetClick }) {
  return (
    <div className={`bet-stepper${size ? ' ' + size : ''}`}>
      <button className="step" onClick={onMinus}>−</button>
      <button className="bet-amount" onClick={onBetClick} type="button">
        <div className="lbl">BET</div>
        <div className="val">{value}</div>
      </button>
      <button className="step" onClick={onPlus}>+</button>
    </div>
  );
}

// Bonus button — CSS-drawn SUPER GAME card. Gold rim, glossy purple/blue interior,
// conic sparkle, icon (star fruit or armor) sits on top.
function BonusBtn({ kind = 'star', cost = '0.50', size = '' }) {
  const icon = kind === 'star' ? 'render/star_fruit.png' : 'render/bird_armor.png';
  return (
    <button className={`bonus-btn${size ? ' ' + size : ''}${kind === 'shield' ? ' has-armor' : ''}`}>
      <span className="bonus-card">
        <span className="bonus-card-sparkle" />
        <span className="bonus-card-shine" />
      </span>
      <div className="bonus-icon" style={{ backgroundImage: `url(${icon})` }} />
      {size !== 'xs' && <div className="bonus-cost">${cost}</div>}
    </button>
  );
}

window.UI = {
  VIEWPORTS, SCREENS, getTier,
  Sky, Ground, Pipe, Bird, Fruit, GameField,
  BalanceChip, WinChip, MultDisplay, DiffGroup, BetStepper, BonusBtn,
};
