/* Flappy — shared screen components
   Реалистичный игровой UI: фон, HUD, кнопки, панели бонусов */

// ========== SCENE BACKGROUND ==========
function FlappyScene({ children, time = 'day', noBird = false, birdY = 0.45, dim = false }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, overflow: 'hidden',
      background: time === 'day'
        ? 'linear-gradient(180deg, #4FC3F7 0%, #81D4FA 50%, #B3E5FC 100%)'
        : 'linear-gradient(180deg, #1A237E 0%, #3949AB 60%, #5C6BC0 100%)',
    }}>
      {/* Distant hills */}
      <svg viewBox="0 0 1200 400" preserveAspectRatio="none" style={{
        position: 'absolute', bottom: '12%', left: 0, width: '100%', height: '35%', opacity: 0.6
      }}>
        <path d="M0,400 L0,250 Q150,180 300,220 T600,200 T900,230 T1200,210 L1200,400 Z"
              fill={time === 'day' ? '#A5D6A7' : '#5C6BC0'} />
      </svg>
      <svg viewBox="0 0 1200 400" preserveAspectRatio="none" style={{
        position: 'absolute', bottom: '12%', left: 0, width: '100%', height: '28%'
      }}>
        <path d="M0,400 L0,300 Q200,220 400,260 T800,250 T1200,270 L1200,400 Z"
              fill={time === 'day' ? '#81C784' : '#3949AB'} />
      </svg>

      {/* Clouds */}
      <Cloud x="8%" y="12%" scale={0.8} />
      <Cloud x="65%" y="8%" scale={1.1} />
      <Cloud x="80%" y="22%" scale={0.6} />
      <Cloud x="25%" y="28%" scale={0.7} />

      {/* Bird */}
      {!noBird && (
        <div style={{
          position: 'absolute', left: '28%', top: `${birdY * 100}%`,
          transform: 'translate(-50%, -50%)', filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.25))',
          zIndex: 5,
        }}>
          <CartoonBird size={72} />
        </div>
      )}

      {children}

      {/* Ground */}
      <div style={{
        position: 'absolute', left: 0, right: 0, bottom: 0, height: '12%',
        background: 'linear-gradient(180deg, #7CB342 0%, #558B2F 25%, #BF8E5A 30%, #8D6E40 100%)',
        borderTop: '4px solid #2E7D32',
      }}>
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '20%',
          background: 'repeating-linear-gradient(90deg, #9CCC65 0 24px, #689F38 24px 48px)',
          opacity: 0.4,
        }}/>
      </div>

      {dim && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }} />
      )}
    </div>
  );
}

function Cloud({ x, y, scale = 1 }) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `scale(${scale})`, opacity: 0.95 }}>
      <svg width="120" height="60" viewBox="0 0 120 60">
        <ellipse cx="30" cy="40" rx="28" ry="20" fill="white"/>
        <ellipse cx="60" cy="32" rx="32" ry="24" fill="white"/>
        <ellipse cx="90" cy="38" rx="26" ry="20" fill="white"/>
      </svg>
    </div>
  );
}

// ========== CARTOON BIRD (SVG fallback if asset doesn't load) ==========
function CartoonBird({ size = 72, dead = false }) {
  return (
    <div style={{ width: size, height: size, position: 'relative', transform: dead ? 'rotate(180deg)' : 'none' }}>
      <img src="assets/bird.png" alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
    </div>
  );
}

// ========== PIPE ==========
function Pipe({ x, gapY, gapH, height = '100%' }) {
  return (
    <div style={{ position: 'absolute', left: x, top: 0, bottom: '12%', width: 70, pointerEvents: 'none' }}>
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: `${gapY}%`,
        background: 'linear-gradient(90deg, #2E7D32 0%, #66BB6A 30%, #C5E1A5 50%, #66BB6A 70%, #2E7D32 100%)',
        border: '3px solid #1B5E20', borderTop: 'none', borderRadius: '0 0 4px 4px',
      }}>
        <div style={{
          position: 'absolute', bottom: -4, left: -8, right: -8, height: 28,
          background: 'linear-gradient(90deg, #2E7D32, #66BB6A 30%, #C5E1A5 50%, #66BB6A 70%, #2E7D32)',
          border: '3px solid #1B5E20', borderRadius: 6,
        }}/>
      </div>
      <div style={{
        position: 'absolute', top: `${gapY + gapH}%`, left: 0, right: 0, bottom: 0,
        background: 'linear-gradient(90deg, #2E7D32 0%, #66BB6A 30%, #C5E1A5 50%, #66BB6A 70%, #2E7D32 100%)',
        border: '3px solid #1B5E20', borderBottom: 'none', borderRadius: '4px 4px 0 0',
      }}>
        <div style={{
          position: 'absolute', top: -4, left: -8, right: -8, height: 28,
          background: 'linear-gradient(90deg, #2E7D32, #66BB6A 30%, #C5E1A5 50%, #66BB6A 70%, #2E7D32)',
          border: '3px solid #1B5E20', borderRadius: 6,
        }}/>
      </div>
    </div>
  );
}

// ========== HUD CHIPS ==========
function HudChip({ label, value, color = 'dark', size = 'md' }) {
  const sizes = { sm: { p: '4px 10px', v: 14, l: 9 }, md: { p: '6px 14px', v: 18, l: 11 }, lg: { p: '8px 20px', v: 24, l: 12 }};
  const s = sizes[size];
  const bg = color === 'gold'
    ? 'linear-gradient(180deg, #FFD740, #FFA000)'
    : color === 'red'
    ? 'linear-gradient(180deg, #EF5350, #B71C1C)'
    : 'rgba(0, 30, 60, 0.55)';
  return (
    <div style={{
      background: bg, backdropFilter: 'blur(8px)',
      border: '3px solid ' + (color === 'gold' ? '#3E2723' : 'rgba(255,255,255,0.25)'),
      borderRadius: 999, padding: s.p, display: 'inline-flex', alignItems: 'center', gap: 6,
      color: color === 'gold' ? '#3E2723' : 'white', fontFamily: 'Lilita One, system-ui',
      textShadow: color === 'gold' ? '0 1px 0 rgba(255,255,255,0.4)' : '0 2px 0 rgba(0,0,0,0.5)',
      boxShadow: '0 4px 0 rgba(40,20,0,0.25)',
    }}>
      {label && <span style={{ fontFamily: 'Nunito', fontWeight: 800, fontSize: s.l, textTransform: 'uppercase', opacity: 0.75, letterSpacing: 0.5 }}>{label}</span>}
      <span style={{ fontSize: s.v }}>{value}</span>
    </div>
  );
}

// ========== BIG MULTIPLIER ==========
function BigMultiplier({ value, size = 96 }) {
  return (
    <div style={{
      fontFamily: 'Lilita One, system-ui', fontSize: size,
      color: '#FFD740', letterSpacing: 2, lineHeight: 1,
      textShadow: [
        '-3px 0 0 #3E2723','3px 0 0 #3E2723','0 -3px 0 #3E2723','0 3px 0 #3E2723',
        '-3px -3px 0 #3E2723','3px -3px 0 #3E2723','-3px 3px 0 #3E2723','3px 3px 0 #3E2723',
        '0 6px 0 #D84315','0 10px 16px rgba(0,0,0,0.5)',
      ].join(','),
    }}>{value}×</div>
  );
}

// ========== CARTOON BUTTON ==========
function FBButton({ children, color = 'green', size = 'md', icon, onClick, disabled, style = {} }) {
  const sizes = {
    xl: { fs: 32, px: 36, py: 18, mh: 72, br: 22 },
    lg: { fs: 22, px: 24, py: 12, mh: 56, br: 20 },
    md: { fs: 16, px: 18, py: 10, mh: 44, br: 16 },
    sm: { fs: 13, px: 14, py: 7, mh: 36, br: 12 },
  };
  const colors = {
    green: 'linear-gradient(180deg, #66BB6A, #1B5E20)',
    orange: 'linear-gradient(180deg, #FF7043, #D84315)',
    red: 'linear-gradient(180deg, #EF5350, #B71C1C)',
    blue: 'linear-gradient(180deg, #42A5F5, #0D47A1)',
    yellow: 'linear-gradient(180deg, #FFD740, #FFA000)',
    purple: 'linear-gradient(180deg, #AB47BC, #4527A0)',
    gray: 'linear-gradient(180deg, #BDBDBD, #616161)',
  };
  const s = sizes[size];
  const isYellow = color === 'yellow';
  return (
    <button onClick={onClick} disabled={disabled} style={{
      fontFamily: 'Lilita One, system-ui', fontSize: s.fs,
      padding: `${s.py}px ${s.px}px`, minHeight: s.mh,
      border: '4px solid #3E2723', borderRadius: s.br,
      background: colors[color], color: isYellow ? '#3E2723' : 'white',
      textShadow: isYellow ? '0 2px 0 rgba(255,255,255,0.4)' : '0 2px 0 rgba(0,0,0,0.3)',
      letterSpacing: 0.5, textTransform: 'uppercase',
      cursor: disabled ? 'not-allowed' : 'pointer',
      boxShadow: '0 5px 0 rgba(40,20,0,0.4), 0 8px 14px rgba(40,20,0,0.2)',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      position: 'relative', filter: disabled ? 'grayscale(0.7) brightness(0.85)' : 'none',
      ...style,
    }}>
      {icon && <span style={{ fontSize: s.fs * 1.1 }}>{icon}</span>}
      <span style={{ position: 'relative', zIndex: 1 }}>{children}</span>
      <span style={{
        position: 'absolute', inset: '4px 8px 50% 8px',
        borderRadius: s.br - 4,
        background: 'linear-gradient(180deg, rgba(255,255,255,0.45), rgba(255,255,255,0))',
        pointerEvents: 'none',
      }}/>
    </button>
  );
}

// ========== ICON BUTTON ==========
function IconBtn({ icon, color = 'cream', size = 48, onClick, badge }) {
  const bg = color === 'cream'
    ? 'linear-gradient(180deg, #FFF8E1, #FFE082)'
    : color === 'red' ? 'linear-gradient(180deg, #EF5350, #B71C1C)'
    : color === 'blue' ? 'linear-gradient(180deg, #42A5F5, #0D47A1)'
    : 'linear-gradient(180deg, #66BB6A, #1B5E20)';
  return (
    <button onClick={onClick} style={{
      width: size, height: size, borderRadius: '50%', border: '4px solid #3E2723',
      background: bg, cursor: 'pointer', position: 'relative',
      boxShadow: '0 4px 0 rgba(40,20,0,0.4), 0 6px 12px rgba(40,20,0,0.2)',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.45, color: color === 'cream' ? '#3E2723' : 'white',
    }}>
      <span style={{
        position: 'absolute', inset: '3px 4px 50% 4px', borderRadius: '50%',
        background: 'linear-gradient(180deg, rgba(255,255,255,0.5), rgba(255,255,255,0))',
        pointerEvents: 'none',
      }}/>
      <span style={{ position: 'relative' }}>{icon}</span>
      {badge !== undefined && (
        <span style={{
          position: 'absolute', top: -4, right: -4, minWidth: 22, height: 22,
          padding: '0 6px', borderRadius: 999, background: '#E53935',
          border: '2px solid #3E2723', color: 'white', fontFamily: 'Lilita One',
          fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>{badge}</span>
      )}
    </button>
  );
}

// ========== PANEL ==========
function Panel({ title, children, color = 'cream', style = {}, headerColor = 'orange' }) {
  const bg = color === 'cream' ? 'linear-gradient(180deg, #FFF8E1, #FFE082)'
    : color === 'blue' ? 'linear-gradient(180deg, #64B5F6, #0D47A1)'
    : 'linear-gradient(180deg, #9575CD, #4527A0)';
  const headerBg = headerColor === 'orange' ? 'linear-gradient(180deg, #FF7043, #D84315)'
    : headerColor === 'green' ? 'linear-gradient(180deg, #66BB6A, #1B5E20)'
    : 'linear-gradient(180deg, #FFD740, #FFA000)';
  return (
    <div style={{
      background: bg, border: '4px solid #3E2723', borderRadius: 24,
      boxShadow: '0 8px 0 rgba(40,20,0,0.35), 0 12px 24px rgba(40,20,0,0.25)',
      overflow: 'hidden', position: 'relative', ...style,
    }}>
      {title && (
        <div style={{
          background: headerBg, color: 'white', textAlign: 'center',
          padding: '10px 24px', fontFamily: 'Lilita One', fontSize: 22,
          textTransform: 'uppercase', letterSpacing: 1, borderBottom: '4px solid #3E2723',
          textShadow: '0 2px 0 rgba(0,0,0,0.3)',
        }}>{title}</div>
      )}
      {children}
    </div>
  );
}

// ========== BONUS CARD (для overlay выбора) ==========
function BonusCard({ icon, title, mult, sel, onClick }) {
  return (
    <button onClick={onClick} style={{
      width: 130, height: 180, padding: 0, border: 'none', cursor: 'pointer',
      background: 'transparent', position: 'relative',
      transform: sel ? 'translateY(-6px)' : 'none',
      transition: 'transform 200ms',
    }}>
      <div style={{
        width: '100%', height: '100%', borderRadius: 16,
        background: 'linear-gradient(180deg, #5E35B1 0%, #311B92 100%)',
        border: '4px solid #FFD740',
        boxShadow: sel
          ? '0 0 0 4px white, 0 0 24px #FFD740, 0 8px 0 rgba(40,20,0,0.4)'
          : '0 8px 0 rgba(40,20,0,0.4), 0 12px 20px rgba(40,20,0,0.25)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: 12, position: 'relative', overflow: 'hidden',
      }}>
        {/* Star burst bg */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(circle at 50% 40%, rgba(255,215,64,0.5), transparent 60%)',
        }}/>
        <div style={{ fontSize: 56, marginBottom: 8, position: 'relative', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.3))' }}>{icon}</div>
        <div style={{
          fontFamily: 'Lilita One', fontSize: 14, color: 'white',
          textTransform: 'uppercase', letterSpacing: 1,
          textShadow: '0 2px 0 rgba(0,0,0,0.4)', position: 'relative',
        }}>{title}</div>
        {mult && (
          <div style={{
            marginTop: 6, padding: '4px 12px', borderRadius: 999,
            background: 'linear-gradient(180deg, #FFD740, #FFA000)',
            border: '2px solid #3E2723', fontFamily: 'Lilita One', fontSize: 14,
            color: '#3E2723', position: 'relative',
          }}>{mult}</div>
        )}
      </div>
    </button>
  );
}

// Expose globally
Object.assign(window, { FlappyScene, Cloud, CartoonBird, Pipe, HudChip, BigMultiplier, FBButton, IconBtn, Panel, BonusCard });
