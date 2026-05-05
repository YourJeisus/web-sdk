/* global React, ReactDOM, WF */
const { useState, useMemo } = React;

function ArtboardWireframe({ screenId, viewport }) {
  const Screen = WF.SCREENS[screenId];
  if (!Screen) return null;
  return Screen.render({ vp: viewport });
}

function App() {
  // Build sections — one per screen, with all 7 viewports as artboards
  const sections = WF.SCREEN_ORDER.map((screenId) => {
    const screen = WF.SCREENS[screenId];
    return (
      <DCSection
        key={screenId}
        id={screenId}
        title={screen.label}
        subtitle={`9 screens · 7 viewports each`}
      >
        {WF.VIEWPORTS.map((vp) => (
          <DCArtboard
            key={vp.id}
            id={`${screenId}-${vp.id}`}
            label={`${vp.label} · ${vp.w}×${vp.h}`}
            width={vp.w}
            height={vp.h}
          >
            <ArtboardWireframe screenId={screenId} viewport={vp} />
          </DCArtboard>
        ))}
      </DCSection>
    );
  });

  return (
    <DesignCanvas
      title="Flappy — Wireframes"
      subtitle="9 screens × 7 viewports · low-fi structure pass"
    >
      {sections}
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
