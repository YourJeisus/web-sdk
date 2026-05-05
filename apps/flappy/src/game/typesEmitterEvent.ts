import type { FruitType, GameMode, SpeedProfile } from './typesBookEvent';

export type EmitterEventRound =
	| {
			type: 'roundStart';
			mode: GameMode;
			pipeCount: number;
			speedProfile: SpeedProfile;
	  }
	| { type: 'roundEnd' };

export type EmitterEventPipe = {
	type: 'pipePassed';
	pipeIndex: number;
	baseMult: number;
	cumulative: number;
};

export type EmitterEventFruit =
	| { type: 'fruitIncoming'; fruit: FruitType; value: number }
	| { type: 'fruitCollected'; fruit: FruitType; value: number }
	| { type: 'fruitMissed'; fruit: FruitType; value: number }
	| { type: 'fruitDecor'; fruit: FruitType };

export type EmitterEventBonus =
	| { type: 'bonusStart'; bonusId: number; prizes: number[]; pickedIndex: number }
	| { type: 'bonusEnd'; bonusId: number; value: number };

export type EmitterEventBird =
	| { type: 'birdFlap' }
	| { type: 'birdCrash' }
	| { type: 'birdReset' };

export type EmitterEventHud =
	| {
			type: 'hudUpdate';
			mode: GameMode;
			pipesPassed: number;
			totalPipes: number;
			fruitCollected: number;
			fruitMissed: number;
			cumulative: number;
	  }
	| { type: 'hudReset' };

export type EmitterEventFx =
	| { type: 'collisionFx' }
	| { type: 'collisionFxClear' };

export type EmitterEventSound =
	| { type: 'soundOnce'; name: string; forcePlay?: boolean }
	| { type: 'soundStopAll' };

export type WinLevel = 0 | 1 | 2 | 3 | 4;

export type EmitterEventGame =
	| EmitterEventRound
	| EmitterEventPipe
	| EmitterEventFruit
	| EmitterEventBonus
	| EmitterEventBird
	| EmitterEventHud
	| EmitterEventFx
	| EmitterEventSound;
