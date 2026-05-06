<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import { requestAuthenticate, requestReplay } from 'rgs-requests';
	import { stateUrlDerived, stateBet, stateConfig, stateModal, stateUi } from 'state-shared';
	import { API_AMOUNT_MULTIPLIER, MOST_USED_BET_INDEXES } from 'constants-shared/bet';

	type Props = { children: Snippet };

	const props: Props = $props();

	let authenticated = $state(false);

	const authenticate = async () => {
		try {
			const authenticateData = await requestAuthenticate({
				rgsUrl: stateUrlDerived.rgsUrl(),
				sessionID: stateUrlDerived.sessionID(),
				language: stateUrlDerived.lang(),
			});

			// error
			if (authenticateData?.error) throw authenticateData;

			// balance
			if (authenticateData?.balance) {
				// Example of authenticateData.balance
				// {
				// 		"amount": 10000000000000000,
				// 		"currency": "USD"
				// },
				stateBet.currency = authenticateData.balance.currency;
				stateBet.balanceAmount = authenticateData.balance.amount / API_AMOUNT_MULTIPLIER;
			}

			// config
			if (authenticateData?.config) {
				// Example of authenticateData.config
				// {
				// 	"gameID": "37_test-lines",
				// 	"minBet": 100000,
				// 	"maxBet": 1000000000,
				// 	"stepBet": 10000,
				// 	"defaultBetLevel": 1000000,
				// 	"betLevels": [100000, 200000, ..., 1000000000],
				// 	"betModes": {},
				// 	"jurisdiction": {
				// 			"socialCasino": false,
				// 			"disabledFullscreen": false,
				// 			"disabledTurbo": false,
				// 			"disabledSuperTurbo": false,
				// 			"disabledAutoplay": false,
				// 			"disabledSlamstop": false,
				// 			"disabledSpacebar": false,
				// 			"disabledBuyFeature": false,
				// 			"displayNetPosition": false,
				// 			"displayRTP": false,
				// 			"displaySessionTimer": false,
				// 			"minimumRoundDuration": 0
				// 	}
				// }
				stateConfig.jurisdiction = authenticateData?.config?.jurisdiction;
				if (authenticateData.config?.minBet) {
					stateConfig.minBet = authenticateData.config.minBet / API_AMOUNT_MULTIPLIER;
				}
				if (authenticateData.config?.maxBet) {
					stateConfig.maxBet = authenticateData.config.maxBet / API_AMOUNT_MULTIPLIER;
				}
				if (authenticateData.config?.stepBet) {
					stateConfig.stepBet = authenticateData.config.stepBet / API_AMOUNT_MULTIPLIER;
				}

				const rawBetLevels = (authenticateData.config?.betLevels || []).map(
					(level: number) => level / API_AMOUNT_MULTIPLIER,
				);

				stateConfig.betAmountOptions = rawBetLevels.filter((level: number) => {
					if (level < stateConfig.minBet || level > stateConfig.maxBet) return false;
					if (stateConfig.stepBet > 0) {
						const remainder = level % stateConfig.stepBet;
						if (remainder > 0.0001 && remainder < stateConfig.stepBet - 0.0001) return false;
					}
					return true;
				});
				stateConfig.betMenuOptions = stateConfig.betAmountOptions.filter((_, index) =>
					MOST_USED_BET_INDEXES.includes(index),
				);

				let defaultBet = authenticateData.config?.defaultBetLevel
					? authenticateData.config.defaultBetLevel / API_AMOUNT_MULTIPLIER
					: stateConfig.betAmountOptions[0] || stateConfig.minBet;

				if (defaultBet < stateConfig.minBet) defaultBet = stateConfig.minBet;
				if (defaultBet > stateConfig.maxBet) defaultBet = stateConfig.maxBet;
				if (stateConfig.stepBet > 0) {
					defaultBet = Math.round(defaultBet / stateConfig.stepBet) * stateConfig.stepBet;
				}

				stateBet.betAmount = defaultBet;
				stateBet.wageredBetAmount = defaultBet;
			}

			// round
			if (authenticateData?.round) {
				// Example of authenticateData.round 
				// {
				// 	"betID": 62277967,
				// 	"amount": 1000000,
				// 	"payout": 33400000,
				// 	"payoutMultiplier": 33.4,
				// 	"active": true,
				// 	"state": [...],
				// 	"mode": "BONUS",
				// 	"event": null
				// }

				if(authenticateData.round?.state) {
					// @ts-ignore
					stateBet.betToResume =  authenticateData.round;
				}

				if(authenticateData.round?.amount) {
					const betAmountValue =
						authenticateData.round.amount > 0
							? authenticateData.round.amount / API_AMOUNT_MULTIPLIER
							: 0;
					stateBet.betAmount = betAmountValue;
					stateBet.wageredBetAmount = betAmountValue;
				}

				if (authenticateData.round?.mode) {
					stateBet.activeBetModeKey = authenticateData.round.mode;
				};
			}
		} catch (error) {
			console.error(error);
			stateModal.modal = { name: 'error', error };
		}
	};

	const handleReplay = async () => {
		const replayCurrency = stateUrlDerived.currency();
		if (replayCurrency) {
			stateBet.currency = replayCurrency;
		}

		const replayAmount = (stateUrlDerived.amount() / API_AMOUNT_MULTIPLIER) || 0;
		if (replayAmount > 0) {
			stateBet.betAmount = replayAmount;
			stateBet.wageredBetAmount = replayAmount;
		}
		stateBet.activeBetModeKey = stateUrlDerived.mode();

		const data = await requestReplay({
			rgsUrl: stateUrlDerived.rgsUrl(),
			game: stateUrlDerived.game(),
			mode: stateUrlDerived.mode(),
			version: stateUrlDerived.version(),
			event: stateUrlDerived.event(),
		});

		if(data) {
			// @ts-ignore
			stateBet.betToResume = {
				...data,
				event: '0',
				active: true,
				mode: stateUrlDerived.mode(),
			};

			if (!replayAmount && data?.amount) {
				const betAmountValue = data.amount / API_AMOUNT_MULTIPLIER;
				stateBet.betAmount = betAmountValue;
				stateBet.wageredBetAmount = betAmountValue;
			}
		}
	};

	onMount(async () => {
		if(stateUrlDerived.replay()) {
			stateUi.config.mode = 'replay';
			await handleReplay();
		} else {
			stateUi.config.mode = 'default';
			await authenticate();
		};

		authenticated = true;
	});
</script>

{#if authenticated}
	{@render props.children()}
{/if}
