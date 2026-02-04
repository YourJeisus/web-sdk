import type { GameMode, SpeedProfile } from './typesBookEvent';

export type EmitterEventRound =
	| {
			type: 'roundStart';
			mode: GameMode;
			gateMultipliers: number[];
			collisionIndex: number;
			speedProfile: SpeedProfile;
	  }
	| { type: 'roundEnd' };

export type EmitterEventGate =
	| { type: 'gatePassed'; gateIndex: number; multiplier: number; cumulative: number }
	| { type: 'gateCollision'; gateIndex: number };

export type EmitterEventBird =
	| { type: 'birdFlap' }
	| { type: 'birdCrash' }
	| { type: 'birdReset' };

export type EmitterEventHud =
	| { type: 'hudUpdate'; mode: GameMode; gateIndex: number; totalGates: number; cumulative: number }
	| { type: 'hudReset' };

export type EmitterEventFx =
	| { type: 'collisionFx' }
	| { type: 'collisionFxClear' };

export type EmitterEventSound =
	| { type: 'soundOnce'; name: string; forcePlay?: boolean }
	| { type: 'soundStopAll' };

export type EmitterEventGame =
	| EmitterEventRound
	| EmitterEventGate
	| EmitterEventBird
	| EmitterEventHud
	| EmitterEventFx
	| EmitterEventSound;
