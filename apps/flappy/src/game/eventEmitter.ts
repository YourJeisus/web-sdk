import { createEventEmitter } from 'utils-event-emitter';
import type { EmitterEventHotKey } from 'components-shared';
import type { EmitterEventUi } from 'components-ui-pixi';
import type { EmitterEventModal } from 'components-ui-html';

import type { EmitterEventGame } from './typesEmitterEvent';
import type { EmitterEventResult } from '../components/ResultPanel.svelte';

/**
 * Union of all emitter event types used in Flappy Multiplier
 */
export type EmitterEvent =
	| EmitterEventHotKey
	| EmitterEventUi
	| EmitterEventModal
	| EmitterEventGame
	| EmitterEventResult;

/**
 * Create the typed event emitter instance
 */
export const { eventEmitter } = createEventEmitter<EmitterEvent>();
