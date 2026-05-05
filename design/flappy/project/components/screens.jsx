/* Flappy — Screens components
   Все 9 игровых экранов в виде React-компонентов.
   Каждый принимает { w, h } — размер артборда. */

// ============== HUD (overlay поверх игрового поля) ==============
function GameHUD({ size, mult, balance, bet, win, difficulty, onMenu, autoOn, turboOn }) {
  const isMicro = size === 'xs';
  const isSmall = size === 'sm';
  const isMobile = size === 'mobile';

  if (isMicro) {
    // Popout S — минимум HUD
    return (
      <>
        <div style={{ position: 'absolute', top: 8, left: 8, right: 8, display: 'flex', justifyContent: 'space-between', zIndex: 10 }}>
          <HudChip label="" value={balance} size="sm" color="dark"/>
          <HudChip label="" value={`${bet}`} size="sm" color="gold"/>
        </div>
        <div style={{ position: 'absolute', top: '32%', left: 0, right: 0, textAlign: 'center', zIndex: 10 }}>
          <div style={{ fontFamily: 'Lilita One', fontSize: 38, color: '#FFD740',
            textShadow: '-2px 0 0 #3E2723,2px 0 0 #3E2723,0 -2px 0 #3E2723,0 2px 0 #3E2723,0 4px 0 #D84315' }}>{mult}×</div>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Top bar */}
      <div style={{
        position: 'absolute', top: isSmall ? 8 : 12, left: isSmall ? 8 : 16, right: isSmall ? 8 : 16,
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, zIndex: 10,
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <HudChip label="Balance" value={balance} size={isSmall ? 'sm' : 'md'}/>
          {!isSmall && <HudChip label="Bet" value={bet} size="sm" color="gold"/>}
        </div>

        {/* Big multiplier center-top */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', paddingTop: isSmall ? 0 : 8 }}>
          <BigMultiplier value={mult} size={isSmall ? 56 : isMobile ? 64 : 88}/>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
          <IconBtn icon="☰" color="cream" size={isSmall ? 36 : 44} onClick={onMenu}/>
          {!isSmall && <HudChip label="Win" value={win} size="sm" color="dark"/>}
        </div>
      </div>

      {/* Difficulty pill (left side) */}
      {!isSmall && (
        <div style={{ position: 'absolute', left: 16, bottom: isMobile ? 110 : 90, zIndex: 10 }}>
          <div style={{
            background: 'linear-gradient(180deg, #FF7043, #D84315)',
            border: '3px solid #3E2723', borderRadius: 999,
            padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 6,
            boxShadow: '0 4px 0 rgba(40,20,0,0.3)',
          }}>
            <span style={{ fontFamily: 'Nunito', fontWeight: 800, fontSize: 10, color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase' }}>Mode</span>
            <span style={{ fontFamily: 'Lilita One', fontSize: 14, color: 'white', textShadow: '0 2px 0 rgba(0,0,0,0.4)' }}>{difficulty}</span>
          </div>
        </div>
      )}

      {/* Auto/Turbo indicators */}
      {(autoOn || turboOn) && !isSmall && (
        <div style={{ position: 'absolute', right: 16, bottom: isMobile ? 110 : 90, zIndex: 10, display: 'flex', gap: 6, flexDirection: 'column' }}>
          {autoOn && <Badge color="purple">AUTO</Badge>}
          {turboOn && <Badge color="red">TURBO</Badge>}
        </div>
      )}
    </>
  );
}

function Badge({ children, color = 'red' }) {
  const bg = color === 'purple' ? 'linear-gradient(180deg, #AB47BC, #4527A0)' : 'linear-gradient(180deg, #EF5350, #B71C1C)';
  return (
    <div style={{
      background: bg, border: '3px solid #3E2723', borderRadius: 999,
      padding: '4px 12px', fontFamily: 'Lilita One', fontSize: 12,
      color: 'white', textShadow: '0 2px 0 rgba(0,0,0,0.4)', letterSpacing: 1,
      boxShadow: '0 3px 0 rgba(40,20,0,0.3)',
    }}>{children}</div>
  );
}

// ============== BOTTOM BAR (Bet controls) ==============
function BottomBar({ size, bet, balance, difficulty, autoOn, turboOn, onPlay, onAuto, onTurbo, onBetMinus, onBetPlus, onDifficulty, layout = 'horizontal' }) {
  const isMicro = size === 'xs';
  const isSmall = size === 'sm';
  const isMobile = size === 'mobile';

  if (isMicro) {
    return (
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 48,
        background: 'linear-gradient(180deg, rgba(40,20,0,0.5), rgba(40,20,0,0.85))',
        backdropFilter: 'blur(8px)', borderTop: '3px solid rgba(255,255,255,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px', zIndex: 20,
      }}>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <IconBtn icon="−" color="red" size={28}/>
          <div style={{ fontFamily: 'Lilita One', fontSize: 13, color: '#FFD740', minWidth: 32, textAlign: 'center' }}>{bet}</div>
          <IconBtn icon="+" color="green" size={28}/>
        </div>
        <FBButton color="orange" size="sm" onClick={onPlay}>FLAP</FBButton>
      </div>
    );
  }

  // Mobile portrait: layout с радиальным меню
  if (layout === 'radial' || (isMobile && layout !== 'horizontal')) {
    return (
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, padding: '12px 16px 24px',
        background: 'linear-gradient(180deg, transparent, rgba(40,20,0,0.65) 25%)',
        zIndex: 20,
      }}>
        {/* Bet pill row */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 14,
        }}>
          <IconBtn icon="−" color="red" size={42} onClick={onBetMinus}/>
          <div style={{
            background: 'linear-gradient(180deg, #FFF8E1, #FFE082)',
            border: '4px solid #3E2723', borderRadius: 999,
            padding: '8px 24px', minWidth: 130, textAlign: 'center',
            boxShadow: '0 4px 0 rgba(40,20,0,0.3) inset, 0 4px 0 rgba(40,20,0,0.4)',
          }}>
            <div style={{ fontFamily: 'Nunito', fontWeight: 800, fontSize: 9, color: 'rgba(62,39,35,0.6)', textTransform: 'uppercase', letterSpacing: 1 }}>Bet</div>
            <div style={{ fontFamily: 'Lilita One', fontSize: 22, color: '#3E2723', lineHeight: 1 }}>${bet.toFixed(2)}</div>
          </div>
          <IconBtn icon="+" color="green" size={42} onClick={onBetPlus}/>
        </div>

        {/* Main FLAP button + side actions */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <IconBtn icon={autoOn ? '⏸' : 'A'} color={autoOn ? 'red' : 'cream'} size={52} onClick={onAuto}/>
          <button onClick={onPlay} style={{
            flex: 1, height: 76, border: '5px solid #3E2723', borderRadius: 38,
            background: 'linear-gradient(180deg, #FFA726, #E65100)',
            fontFamily: 'Lilita One', fontSize: 28, color: 'white',
            textShadow: '0 3px 0 rgba(0,0,0,0.4)', letterSpacing: 2,
            boxShadow: '0 6px 0 rgba(40,20,0,0.5), 0 10px 20px rgba(217,67,21,0.5)',
            cursor: 'pointer', position: 'relative', overflow: 'hidden',
          }}>
            <span style={{
              position: 'absolute', inset: '5px 12px 50% 12px', borderRadius: 30,
              background: 'linear-gradient(180deg, rgba(255,255,255,0.5), rgba(255,255,255,0))',
            }}/>
            <span style={{ position: 'relative' }}>FLAP!</span>
          </button>
          <IconBtn icon={turboOn ? '⚡' : '»'} color={turboOn ? 'red' : 'cream'} size={52} onClick={onTurbo}/>
        </div>
      </div>
    );
  }

  // Desktop: horizontal layout
  return (
    <div style={{
      position: 'absolute', bottom: 0, left: 0, right: 0, height: isSmall ? 64 : 84,
      background: 'linear-gradient(180deg, rgba(40,20,0,0.4), rgba(40,20,0,0.85))',
      borderTop: '4px solid rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: isSmall ? '0 12px' : '0 24px', gap: 16, zIndex: 20,
    }}>
      {/* Left — difficulty + bet -/+ */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button onClick={onDifficulty} style={{
          background: 'linear-gradient(180deg, #FF7043, #D84315)',
          border: '3px solid #3E2723', borderRadius: 16, padding: '8px 14px',
          fontFamily: 'Lilita One', fontSize: 14, color: 'white', cursor: 'pointer',
          textShadow: '0 2px 0 rgba(0,0,0,0.4)', boxShadow: '0 4px 0 rgba(40,20,0,0.3)',
          textTransform: 'uppercase', letterSpacing: 1,
        }}>{difficulty} ▾</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <IconBtn icon="−" color="red" size={isSmall ? 36 : 44} onClick={onBetMinus}/>
          <div style={{
            background: 'linear-gradient(180deg, #FFF8E1, #FFE082)',
            border: '3px solid #3E2723', borderRadius: 12,
            padding: '6px 14px', minWidth: isSmall ? 80 : 110, textAlign: 'center',
          }}>
            <div style={{ fontFamily: 'Nunito', fontWeight: 800, fontSize: 9, color: 'rgba(62,39,35,0.6)', textTransform: 'uppercase' }}>Bet</div>
            <div style={{ fontFamily: 'Lilita One', fontSize: isSmall ? 16 : 20, color: '#3E2723', lineHeight: 1 }}>${bet.toFixed(2)}</div>
          </div>
          <IconBtn icon="+" color="green" size={isSmall ? 36 : 44} onClick={onBetPlus}/>
        </div>
      </div>

      {/* Center — Big play button */}
      <button onClick={onPlay} style={{
        height: isSmall ? 52 : 68, padding: isSmall ? '0 30px' : '0 44px',
        border: '4px solid #3E2723', borderRadius: 999,
        background: 'linear-gradient(180deg, #FFA726, #E65100)',
        fontFamily: 'Lilita One', fontSize: isSmall ? 22 : 30, color: 'white',
        textShadow: '0 3px 0 rgba(0,0,0,0.4)', letterSpacing: 2,
        boxShadow: '0 6px 0 rgba(40,20,0,0.5), 0 10px 20px rgba(217,67,21,0.5)',
        cursor: 'pointer', position: 'relative',
      }}>
        <span style={{
          position: 'absolute', inset: '4px 12px 50% 12px', borderRadius: 999,
          background: 'linear-gradient(180deg, rgba(255,255,255,0.5), rgba(255,255,255,0))',
        }}/>
        <span style={{ position: 'relative' }}>FLAP!</span>
      </button>

      {/* Right — turbo, auto */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <IconBtn icon="⚡" color={turboOn ? 'red' : 'cream'} size={isSmall ? 36 : 44} onClick={onTurbo}/>
        <IconBtn icon="A" color={autoOn ? 'red' : 'cream'} size={isSmall ? 36 : 44} onClick={onAuto}/>
        {!isSmall && <IconBtn icon="ⓘ" color="cream" size={44}/>}
      </div>
    </div>
  );
}

// ============== SCREENS ==============

function ScreenLoading({ size = 'desktop', progress = 64 }) {
  return (
    <FlappyScene>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', zIndex: 5 }}>
        <div style={{
          fontFamily: 'Lilita One', fontSize: size === 'xs' ? 32 : size === 'sm' ? 48 : 76, color: '#FFD740',
          textShadow: '-3px 0 #3E2723,3px 0 #3E2723,0 -3px #3E2723,0 3px #3E2723,0 6px 0 #D84315',
          letterSpacing: 2, marginBottom: 12,
        }}>FLAPPY</div>
        <div style={{ animation: 'bob 1.5s ease-in-out infinite', marginBottom: 24 }}>
          <CartoonBird size={size === 'xs' ? 48 : size === 'sm' ? 80 : 110}/>
        </div>
        {size !== 'xs' && (
          <>
            <div style={{
              width: size === 'sm' ? 200 : 280, height: 18, borderRadius: 999,
              background: 'rgba(0,0,0,0.4)', border: '3px solid #3E2723', overflow: 'hidden',
              boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.4)',
            }}>
              <div style={{
                height: '100%', width: `${progress}%`,
                background: 'linear-gradient(180deg, #FFD740, #FFA000)',
                borderRight: '2px solid #3E2723',
                transition: 'width 300ms',
              }}/>
            </div>
            <div style={{ marginTop: 12, fontFamily: 'Lilita One', fontSize: 14, color: 'white',
              textShadow: '0 2px 0 rgba(0,0,0,0.5)' }}>Loading {progress}%</div>
          </>
        )}
      </div>
    </FlappyScene>
  );
}

function ScreenIdle({ size = 'desktop' }) {
  const isMicro = size === 'xs';
  const isSmall = size === 'sm';
  const isMobile = size === 'mobile';

  return (
    <FlappyScene birdY={0.4}>
      {/* Decorative pipe pair (preview of game) */}
      <div style={{ position: 'absolute', right: '15%', top: 0, bottom: '12%', width: 60, opacity: 0.6 }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '35%',
          background: 'linear-gradient(90deg, #2E7D32, #66BB6A 30%, #C5E1A5 50%, #66BB6A 70%, #2E7D32)',
          border: '3px solid #1B5E20'}}/>
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '35%',
          background: 'linear-gradient(90deg, #2E7D32, #66BB6A 30%, #C5E1A5 50%, #66BB6A 70%, #2E7D32)',
          border: '3px solid #1B5E20'}}/>
      </div>

      {/* Big title */}
      {!isMicro && (
        <div style={{
          position: 'absolute', top: isSmall ? 30 : isMobile ? 60 : 50,
          left: '50%', transform: 'translateX(-50%) rotate(-3deg)',
          fontFamily: 'Lilita One', fontSize: isSmall ? 44 : isMobile ? 64 : 92,
          color: '#FFD740', letterSpacing: 3,
          textShadow: '-3px 0 #3E2723,3px 0 #3E2723,0 -3px #3E2723,0 3px #3E2723,-3px -3px #3E2723,3px -3px #3E2723,-3px 3px #3E2723,3px 3px #3E2723,0 8px 0 #D84315,0 12px 16px rgba(0,0,0,0.4)',
          zIndex: 6,
        }}>FLAPPY</div>
      )}

      <GameHUD size={size} mult="1.00" balance="$1,250" bet={1.00} win="—" difficulty="MEDIUM" autoOn={false} turboOn={false}/>
      <BottomBar size={size} bet={1.00} balance={1250} difficulty="MEDIUM" autoOn={false} turboOn={false}
        layout={isMobile ? 'radial' : 'horizontal'}/>

      {/* "Tap to play" hint */}
      {!isMicro && (
        <div style={{
          position: 'absolute', left: '50%', top: '52%', transform: 'translate(-50%, -50%)',
          fontFamily: 'Lilita One', fontSize: isSmall ? 14 : 18, color: 'white',
          textShadow: '0 2px 0 rgba(0,0,0,0.5)', textAlign: 'center', zIndex: 6,
        }}>
          <div style={{
            padding: '8px 18px', borderRadius: 999,
            background: 'rgba(0,0,0,0.45)', border: '3px solid rgba(255,255,255,0.3)',
            animation: 'pulse 2s ease-in-out infinite', backdropFilter: 'blur(8px)',
          }}>👆 TAP TO FLAP</div>
        </div>
      )}
    </FlappyScene>
  );
}

function ScreenPlay({ size = 'desktop', mult = '2.45' }) {
  const isMobile = size === 'mobile';
  return (
    <FlappyScene birdY={0.45}>
      <Pipe x="48%" gapY={20} gapH={35}/>
      <Pipe x="78%" gapY={45} gapH={30}/>
      {/* Floating fruit pickup */}
      <div style={{ position: 'absolute', left: '60%', top: '40%', fontSize: 36, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.4))' }}>🍎</div>
      <div style={{ position: 'absolute', left: '88%', top: '55%', fontSize: 32, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.4))' }}>⭐</div>

      <GameHUD size={size} mult={mult} balance="$1,249" bet={1.00} win="$2.45" difficulty="MEDIUM"/>
      <BottomBar size={size} bet={1.00} difficulty="MEDIUM" autoOn={false} turboOn={true}
        layout={isMobile ? 'radial' : 'horizontal'}/>
    </FlappyScene>
  );
}

function ScreenWin({ size = 'desktop', big = true }) {
  const isMicro = size === 'xs';
  const isSmall = size === 'sm';
  const isMobile = size === 'mobile';

  return (
    <FlappyScene dim>
      {/* Confetti */}
      {[...Array(24)].map((_, i) => {
        const colors = ['#FFD740', '#FF7043', '#42A5F5', '#66BB6A', '#EF5350', '#AB47BC'];
        const left = (i * 37) % 100;
        const top = (i * 23) % 80;
        return <div key={i} style={{
          position: 'absolute', left: `${left}%`, top: `${top}%`,
          width: 14, height: 20, background: colors[i % colors.length],
          transform: `rotate(${i * 30}deg)`, zIndex: 6, borderRadius: 2,
          boxShadow: '0 2px 0 rgba(0,0,0,0.2)',
        }}/>;
      })}

      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', zIndex: 10, padding: 16,
      }}>
        {!isMicro && (
          <div style={{
            fontFamily: 'Lilita One', fontSize: isSmall ? 32 : isMobile ? 48 : 64,
            color: '#FFD740', letterSpacing: 2, transform: 'rotate(-4deg)', marginBottom: 8,
            textShadow: '-3px 0 #3E2723,3px 0 #3E2723,0 -3px #3E2723,0 3px #3E2723,0 6px 0 #D84315,0 12px 16px rgba(0,0,0,0.5)',
          }}>{big ? 'BIG WIN!' : 'YOU WIN!'}</div>
        )}

        <div style={{
          width: isMicro ? '90%' : isSmall ? 280 : 420,
          padding: isMicro ? 14 : isSmall ? 20 : 28,
          background: 'linear-gradient(180deg, #FFF8E1, #FFE082)',
          border: '5px solid #3E2723', borderRadius: 24,
          boxShadow: '0 0 0 4px #FFD740, 0 0 32px rgba(255,215,64,0.6), 0 12px 24px rgba(0,0,0,0.4)',
          textAlign: 'center', position: 'relative',
        }}>
          {/* corner stars */}
          <div style={{ position: 'absolute', top: -16, left: -16, fontSize: 36 }}>✨</div>
          <div style={{ position: 'absolute', top: -16, right: -16, fontSize: 36 }}>✨</div>

          <div style={{
            fontFamily: 'Nunito', fontWeight: 800, fontSize: isMicro ? 10 : 12,
            color: '#5D4037', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 4,
          }}>You won</div>
          <div style={{
            fontFamily: 'Lilita One', fontSize: isMicro ? 36 : isSmall ? 52 : 72,
            color: '#FFA000', lineHeight: 1,
            textShadow: '-2px 0 #3E2723,2px 0 #3E2723,0 -2px #3E2723,0 2px #3E2723,0 4px 0 #D84315',
          }}>${big ? '128.50' : '4.25'}</div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8,
            padding: '4px 14px', borderRadius: 999,
            background: 'linear-gradient(180deg, #FF7043, #D84315)',
            border: '3px solid #3E2723', color: 'white', fontFamily: 'Lilita One', fontSize: isMicro ? 12 : 14,
            textShadow: '0 2px 0 rgba(0,0,0,0.4)',
          }}>{big ? '128.50×' : '4.25×'} multiplier</div>

          {!isMicro && (
            <div style={{ display: 'flex', gap: 8, marginTop: isSmall ? 14 : 20, justifyContent: 'center' }}>
              <FBButton color="gray" size={isSmall ? 'sm' : 'md'}>Cash Out</FBButton>
              <FBButton color="green" size={isSmall ? 'sm' : 'md'} icon="↻">Play Again</FBButton>
            </div>
          )}
        </div>
      </div>
    </FlappyScene>
  );
}

function ScreenPartial({ size = 'desktop' }) {
  const isMicro = size === 'xs';
  const isSmall = size === 'sm';

  return (
    <FlappyScene dim>
      <div style={{ position: 'absolute', inset: 0, display: 'flex',
        alignItems: 'center', justifyContent: 'center', zIndex: 10, padding: 16 }}>
        <div style={{
          width: isMicro ? '90%' : isSmall ? 260 : 380,
          background: 'linear-gradient(180deg, #FFF8E1, #FFE082)',
          border: '4px solid #3E2723', borderRadius: 22,
          boxShadow: '0 8px 0 rgba(40,20,0,0.4), 0 12px 24px rgba(0,0,0,0.3)',
          overflow: 'hidden', textAlign: 'center',
        }}>
          <div style={{
            background: 'linear-gradient(180deg, #FFA726, #E65100)',
            padding: '8px 16px', borderBottom: '4px solid #3E2723',
            fontFamily: 'Lilita One', color: 'white', fontSize: isMicro ? 14 : 18,
            textShadow: '0 2px 0 rgba(0,0,0,0.4)', textTransform: 'uppercase', letterSpacing: 1,
          }}>Partial Win</div>
          <div style={{ padding: isMicro ? 12 : 20 }}>
            <div style={{ fontFamily: 'Lilita One', fontSize: isMicro ? 32 : 48, color: '#FF7043',
              textShadow: '-2px 0 #3E2723,2px 0 #3E2723,0 -2px #3E2723,0 2px #3E2723,0 4px 0 #D84315', lineHeight: 1 }}>$0.85</div>
            <div style={{ fontFamily: 'Nunito', fontWeight: 700, fontSize: 12, color: '#5D4037', marginTop: 8 }}>
              0.85× from <span style={{ color: '#3E2723', fontWeight: 800 }}>2.45×</span> — 3 pipes cleared
            </div>
            {!isMicro && (
              <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'center' }}>
                <FBButton color="orange" size="sm" icon="↻">Try Again</FBButton>
              </div>
            )}
          </div>
        </div>
      </div>
    </FlappyScene>
  );
}

function ScreenCrash({ size = 'desktop' }) {
  const isMicro = size === 'xs';
  const isSmall = size === 'sm';

  return (
    <FlappyScene dim noBird>
      {/* Dead bird in scene */}
      <div style={{
        position: 'absolute', left: '28%', top: '70%', transform: 'rotate(180deg)',
        filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.5)) grayscale(0.3)', zIndex: 5,
      }}>
        <CartoonBird size={70}/>
      </div>
      <Pipe x="44%" gapY={25} gapH={30}/>

      <div style={{ position: 'absolute', inset: 0, display: 'flex',
        alignItems: 'center', justifyContent: 'center', zIndex: 10, padding: 16 }}>
        <div style={{
          width: isMicro ? '92%' : isSmall ? 260 : 360,
          background: 'linear-gradient(180deg, #455A64, #263238)',
          border: '4px solid #3E2723', borderRadius: 22,
          boxShadow: '0 8px 0 rgba(40,20,0,0.4), 0 12px 24px rgba(0,0,0,0.4)',
          overflow: 'hidden', textAlign: 'center', color: 'white',
        }}>
          <div style={{
            background: 'linear-gradient(180deg, #EF5350, #B71C1C)',
            padding: '8px 16px', borderBottom: '4px solid #3E2723',
            fontFamily: 'Lilita One', fontSize: isMicro ? 16 : 22, letterSpacing: 1,
            textShadow: '0 2px 0 rgba(0,0,0,0.4)',
          }}>💥 GAME OVER</div>
          <div style={{ padding: isMicro ? 14 : 22 }}>
            <div style={{ fontFamily: 'Nunito', fontWeight: 700, fontSize: 11, opacity: 0.7, textTransform: 'uppercase' }}>You crashed at</div>
            <div style={{ fontFamily: 'Lilita One', fontSize: isMicro ? 36 : 56, color: '#FFD740', lineHeight: 1, marginTop: 4,
              textShadow: '-2px 0 #3E2723,2px 0 #3E2723,0 -2px #3E2723,0 2px #3E2723,0 4px 0 #D84315' }}>2.45×</div>
            <div style={{ fontFamily: 'Nunito', fontWeight: 700, fontSize: 12, opacity: 0.8, marginTop: 6 }}>
              Lost <span style={{ color: '#EF5350', fontWeight: 800 }}>$1.00</span>
            </div>
            {!isMicro && (
              <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'center' }}>
                <FBButton color="gray" size="sm">Stats</FBButton>
                <FBButton color="orange" size="sm" icon="↻">Retry</FBButton>
              </div>
            )}
          </div>
        </div>
      </div>
    </FlappyScene>
  );
}

function ScreenBonus({ size = 'desktop' }) {
  const isMicro = size === 'xs';
  const isSmall = size === 'sm';
  const isMobile = size === 'mobile';

  const cards = [
    { icon: '⭐', title: 'Star', mult: '×3' },
    { icon: '🛡', title: 'Shield', mult: '+1 LIFE' },
    { icon: '🍎', title: 'Apple', mult: '×2' },
  ];

  return (
    <FlappyScene dim time="day">
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', zIndex: 10, padding: 12, gap: isMicro ? 8 : 16 }}>
        {!isMicro && (
          <div style={{
            fontFamily: 'Lilita One', fontSize: isSmall ? 24 : isMobile ? 32 : 44,
            color: '#FFD740', letterSpacing: 2,
            textShadow: '-3px 0 #3E2723,3px 0 #3E2723,0 -3px #3E2723,0 3px #3E2723,0 6px 0 #D84315',
          }}>PICK A BONUS</div>
        )}
        <div style={{ display: 'flex', gap: isMicro ? 6 : isSmall ? 10 : 16, flexWrap: 'wrap', justifyContent: 'center' }}>
          {cards.slice(0, isMicro ? 3 : 3).map((c, i) => (
            <MiniBonusCard key={i} {...c} size={isMicro ? 60 : isSmall ? 90 : isMobile ? 100 : 130} sel={i === 1}/>
          ))}
        </div>
        {!isMicro && (
          <div style={{ fontFamily: 'Nunito', fontWeight: 700, fontSize: 12, color: 'white',
            textShadow: '0 2px 0 rgba(0,0,0,0.5)', opacity: 0.9 }}>One pick — ends in 5s</div>
        )}
      </div>
    </FlappyScene>
  );
}

function MiniBonusCard({ icon, title, mult, sel, size = 130 }) {
  const h = size * 1.4;
  return (
    <div style={{
      width: size, height: h,
      background: sel ? 'linear-gradient(180deg, #7E57C2 0%, #311B92 100%)' : 'linear-gradient(180deg, #5E35B1 0%, #311B92 100%)',
      border: `${size > 80 ? 4 : 3}px solid ${sel ? '#FFD740' : '#3E2723'}`,
      borderRadius: size > 80 ? 16 : 10,
      boxShadow: sel
        ? '0 0 0 3px white, 0 0 24px #FFD740, 0 8px 0 rgba(40,20,0,0.4)'
        : '0 6px 0 rgba(40,20,0,0.4), 0 10px 20px rgba(40,20,0,0.25)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: 6, position: 'relative', overflow: 'hidden',
      transform: sel ? 'translateY(-6px)' : 'none', transition: 'transform 200ms',
    }}>
      <div style={{ position: 'absolute', inset: 0,
        background: 'radial-gradient(circle at 50% 35%, rgba(255,215,64,0.45), transparent 65%)' }}/>
      <div style={{ fontSize: size * 0.4, filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.3))', position: 'relative' }}>{icon}</div>
      {size > 80 && (
        <div style={{ fontFamily: 'Lilita One', fontSize: size > 110 ? 13 : 11, color: 'white',
          textTransform: 'uppercase', letterSpacing: 1, textShadow: '0 2px 0 rgba(0,0,0,0.4)', position: 'relative' }}>{title}</div>
      )}
      {size > 90 && mult && (
        <div style={{
          padding: '3px 10px', borderRadius: 999, background: 'linear-gradient(180deg, #FFD740, #FFA000)',
          border: '2px solid #3E2723', fontFamily: 'Lilita One', fontSize: 11,
          color: '#3E2723', position: 'relative',
        }}>{mult}</div>
      )}
    </div>
  );
}

function ScreenSettings({ size = 'desktop' }) {
  const isMicro = size === 'xs';
  const isSmall = size === 'sm';

  return (
    <FlappyScene dim>
      <div style={{ position: 'absolute', inset: 0, display: 'flex',
        alignItems: 'center', justifyContent: 'center', zIndex: 10, padding: 12 }}>
        <div style={{
          width: isMicro ? '94%' : isSmall ? 260 : 360, maxWidth: '94%',
          background: 'linear-gradient(180deg, #FFF8E1, #FFE082)',
          border: '4px solid #3E2723', borderRadius: 22,
          boxShadow: '0 8px 0 rgba(40,20,0,0.4), 0 12px 24px rgba(0,0,0,0.4)',
          overflow: 'hidden',
        }}>
          <div style={{
            background: 'linear-gradient(180deg, #42A5F5, #0D47A1)',
            padding: '8px 16px', borderBottom: '4px solid #3E2723',
            fontFamily: 'Lilita One', fontSize: isMicro ? 14 : 20, color: 'white',
            textAlign: 'center', textShadow: '0 2px 0 rgba(0,0,0,0.4)', textTransform: 'uppercase', letterSpacing: 1,
          }}>⚙ Settings</div>
          <div style={{ padding: isMicro ? 10 : 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <SettingRow label="Music" value="ON" size={size}/>
            <SettingRow label="Sound FX" value="ON" size={size}/>
            {!isMicro && <SettingRow label="Vibration" value="OFF" size={size}/>}
            {!isMicro && <SettingRow label="Quick Spin" value="ON" size={size}/>}
            <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
              <FBButton color="blue" size="sm" style={{ flex: 1 }}>Rules</FBButton>
              <FBButton color="purple" size="sm" style={{ flex: 1 }}>History</FBButton>
            </div>
            <FBButton color="orange" size={isMicro ? 'sm' : 'md'} style={{ width: '100%' }}>Resume</FBButton>
          </div>
        </div>
      </div>
    </FlappyScene>
  );
}

function SettingRow({ label, value, size }) {
  const on = value === 'ON';
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      background: 'rgba(255,255,255,0.5)', border: '2px solid #BF8E5A',
      borderRadius: 12, padding: '8px 14px',
    }}>
      <span style={{ fontFamily: 'Lilita One', fontSize: size === 'xs' ? 12 : 14, color: '#3E2723', textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</span>
      <div style={{
        width: 56, height: 28, borderRadius: 999, position: 'relative',
        background: on ? 'linear-gradient(180deg, #66BB6A, #1B5E20)' : 'linear-gradient(180deg, #BDBDBD, #616161)',
        border: '2px solid #3E2723', cursor: 'pointer',
      }}>
        <div style={{
          position: 'absolute', top: 1, left: on ? 28 : 1, width: 22, height: 22,
          borderRadius: '50%', background: 'white', border: '2px solid #3E2723',
          transition: 'left 200ms',
        }}/>
      </div>
    </div>
  );
}

function ScreenPaytable({ size = 'desktop' }) {
  const isMicro = size === 'xs';
  const isSmall = size === 'sm';

  const rows = [
    { icon: '🍎', name: 'Apple', x: '×2' },
    { icon: '🍌', name: 'Banana', x: '×3' },
    { icon: '🍓', name: 'Strawberry', x: '×5' },
    { icon: '🍍', name: 'Pineapple', x: '×8' },
    { icon: '⭐', name: 'Star Fruit', x: '×15' },
    { icon: '🛡', name: 'Shield', x: '+LIFE' },
  ];

  return (
    <FlappyScene dim>
      <div style={{ position: 'absolute', inset: 0, display: 'flex',
        alignItems: 'center', justifyContent: 'center', zIndex: 10, padding: 12 }}>
        <div style={{
          width: isMicro ? '94%' : isSmall ? 270 : 380,
          background: 'linear-gradient(180deg, #FFF8E1, #FFE082)',
          border: '4px solid #3E2723', borderRadius: 22,
          boxShadow: '0 8px 0 rgba(40,20,0,0.4), 0 12px 24px rgba(0,0,0,0.4)',
          overflow: 'hidden',
        }}>
          <div style={{
            background: 'linear-gradient(180deg, #AB47BC, #4527A0)',
            padding: '8px 16px', borderBottom: '4px solid #3E2723',
            fontFamily: 'Lilita One', fontSize: isMicro ? 14 : 20, color: 'white',
            textAlign: 'center', textShadow: '0 2px 0 rgba(0,0,0,0.4)', textTransform: 'uppercase', letterSpacing: 1,
          }}>📖 Paytable</div>
          <div style={{ padding: isMicro ? 8 : 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {(isMicro ? rows.slice(0, 4) : rows).map((r, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: i % 2 === 0 ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.3)',
                border: '2px solid #BF8E5A', borderRadius: 10, padding: '6px 12px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: isMicro ? 18 : 24 }}>{r.icon}</span>
                  <span style={{ fontFamily: 'Lilita One', fontSize: isMicro ? 11 : 14, color: '#3E2723', textTransform: 'uppercase' }}>{r.name}</span>
                </div>
                <div style={{
                  padding: '3px 10px', borderRadius: 999,
                  background: 'linear-gradient(180deg, #FFD740, #FFA000)',
                  border: '2px solid #3E2723', fontFamily: 'Lilita One',
                  fontSize: isMicro ? 11 : 13, color: '#3E2723',
                }}>{r.x}</div>
              </div>
            ))}
            <FBButton color="green" size={isMicro ? 'sm' : 'md'} style={{ width: '100%', marginTop: 6 }}>Got It</FBButton>
          </div>
        </div>
      </div>
    </FlappyScene>
  );
}

Object.assign(window, {
  ScreenLoading, ScreenIdle, ScreenPlay, ScreenWin, ScreenPartial,
  ScreenCrash, ScreenBonus, ScreenSettings, ScreenPaytable,
  GameHUD, BottomBar, MiniBonusCard,
});
