/**
 * RIPPLE Emitter Event Types
 *
 * These types define internal frontend events for UI animations and state updates.
 * Components subscribe to these events via eventEmitter.subscribeOnMount().
 */

import type { IslandData, IslandType, GameMode, Position, MovementData, CollectedIsland, WinLevel } from './typesBookEvent';

// Re-export types needed by components
export type { IslandData, IslandType, GameMode, Position, MovementData, CollectedIsland, WinLevel };

/**
 * Water Component Events
 */
export type EmitterEventWater =
	| { type: 'waterShow' }
	| { type: 'waterHide' }
	| { type: 'waterSetMode'; mode: GameMode };

/**
 * Islands Container Events
 */
export type EmitterEventIslands =
	| { type: 'islandsInit'; islands: IslandData[] }
	| { type: 'islandsMove'; movements: MovementData[] }
	| { type: 'islandCollect'; id: string }
	| { type: 'islandLost'; id: string }
	| { type: 'islandsClear' };

/**
 * Wave Animation Events
 */
export type EmitterEventWave =
	| { type: 'waveStart'; origin: Position; maxRadius: number; duration: number; isGolden: boolean }
	| { type: 'waveComplete' };

/**
 * Drop Indicator Events
 */
export type EmitterEventDropIndicator =
	| { type: 'dropIndicatorShow'; position: Position; force: number }
	| { type: 'dropIndicatorHide' };

/**
 * Force Slider Events
 */
export type EmitterEventForceSlider =
	| { type: 'forceSliderShow'; force: number }
	| { type: 'forceSliderHide' };

/**
 * Player Shore Events
 */
export type EmitterEventShore =
	| { type: 'shoreHighlight' }
	| { type: 'shoreNormal' };

/**
 * Collection Effect Events
 */
export type EmitterEventCollect =
	| { type: 'collectEffectShow'; island: CollectedIsland }
	| { type: 'collectEffectsClear' };

/**
 * Result Panel Events
 */
export type EmitterEventResult =
	| { type: 'resultPanelShow' }
	| { type: 'resultPanelUpdate'; amount: number; winLevel: WinLevel }
	| { type: 'resultPanelFinal'; amount: number }
	| { type: 'resultPanelHide' };

/**
 * Bonus Indicator Events
 */
export type EmitterEventBonus =
	| { type: 'goldenWaveIndicator' }
	| { type: 'goldenWaveShow' }
	| { type: 'starBonusShow' }
	| { type: 'comboShow'; multiplier: number; comboType?: string };

/**
 * Mode Selector Events
 */
export type EmitterEventMode =
	| { type: 'modeShow'; mode: GameMode }
	| { type: 'modeHide' };

/**
 * Sound Events
 */
export type EmitterEventSound =
	| { type: 'soundOnce'; name: string; forcePlay?: boolean }
	| { type: 'soundLoop'; name: string }
	| { type: 'soundStop'; name: string }
	| { type: 'soundStopAll' };

/**
 * Game Flow Events
 */
export type EmitterEventGameFlow =
	| { type: 'gameStart' }
	| { type: 'gameEnd' }
	| { type: 'roundStart' }
	| { type: 'roundEnd' };

/**
 * Union type of all game-specific emitter events
 */
export type EmitterEventGame =
	| EmitterEventWater
	| EmitterEventIslands
	| EmitterEventWave
	| EmitterEventDropIndicator
	| EmitterEventForceSlider
	| EmitterEventShore
	| EmitterEventCollect
	| EmitterEventResult
	| EmitterEventBonus
	| EmitterEventMode
	| EmitterEventSound
	| EmitterEventGameFlow;
