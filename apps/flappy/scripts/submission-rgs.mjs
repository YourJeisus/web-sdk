import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const baseUrl = process.env.FLAPPY_URL ?? 'http://127.0.0.1:4174';
const outputSubdir = process.env.OUTPUT_SUBDIR ?? 'flappy-submission-rgs';
const outputRoot = path.resolve(process.cwd(), `../../output/playwright/${outputSubdir}`);
const apiAmountMultiplier = 1_000_000;
const mockRgsHost = 'mock-rgs.local';
const corsHeaders = {
	'access-control-allow-origin': '*',
	'access-control-allow-methods': 'GET,POST,OPTIONS',
	'access-control-allow-headers': 'content-type',
	'content-type': 'application/json',
};

const bookCache = new Map();

async function readFirstBook(mode) {
	const normalized = mode.toLowerCase();
	const file = path.resolve(
		process.cwd(),
		`../../math-examples/flappy_multiplier/library/books/books_${normalized}.jsonl`,
	);
	if (!bookCache.has(file)) {
		const [line] = (await fs.readFile(file, 'utf8')).trim().split('\n');
		bookCache.set(file, JSON.parse(line));
	}
	return bookCache.get(file);
}

async function makeRound(mode, requestAmount = apiAmountMultiplier) {
	const normalized = mode.toLowerCase();
	const book = await readFirstBook(normalized);
	return {
		betID: Number(`${Date.now()}`.slice(-8)),
		amount: requestAmount,
		payout: Math.round(requestAmount * (book.payoutMultiplier / 100)),
		payoutMultiplier: book.payoutMultiplier,
		active: true,
		state: book.events,
		mode: normalized,
		event: null,
	};
}

function jsonResponse(body) {
	return {
		status: 200,
		headers: corsHeaders,
		body: JSON.stringify(body),
	};
}

async function fulfillMockRgs(route, records) {
	const request = route.request();
	const url = new URL(request.url());
	const pathname = url.pathname;

	if (request.method() === 'OPTIONS') {
		await route.fulfill({ status: 204, headers: corsHeaders, body: '' });
		return;
	}

	if (pathname === '/wallet/authenticate') {
		const payload = JSON.parse(request.postData() || '{}');
		records.auth.push(payload);
		await route.fulfill(
			jsonResponse({
				balance: {
					amount: 1_000 * apiAmountMultiplier,
					currency: payload.currency || 'USD',
				},
				config: {
					gameID: 'flappy_multiplier',
					minBet: 100_000,
					maxBet: 100_000_000,
					stepBet: 100_000,
					defaultBetLevel: 1_000_000,
					betLevels: [100_000, 200_000, 500_000, 1_000_000, 2_000_000, 5_000_000, 10_000_000],
					betModes: {},
					jurisdiction: {
						socialCasino: false,
						disabledFullscreen: false,
						disabledTurbo: false,
						disabledSuperTurbo: false,
						disabledAutoplay: false,
						disabledSlamstop: false,
						disabledSpacebar: false,
						disabledBuyFeature: false,
						displayNetPosition: false,
						displayRTP: false,
						displaySessionTimer: false,
						minimumRoundDuration: 0,
					},
				},
			}),
		);
		return;
	}

	if (pathname === '/wallet/play') {
		const payload = JSON.parse(request.postData() || '{}');
		records.play.push(payload);
		await route.fulfill(
			jsonResponse({
				balance: {
					amount: 999 * apiAmountMultiplier,
					currency: payload.currency || 'USD',
				},
				round: await makeRound(payload.mode || 'easy', payload.amount || apiAmountMultiplier),
			}),
		);
		return;
	}

	if (pathname === '/wallet/end-round') {
		records.endRound.push(JSON.parse(request.postData() || '{}'));
		await route.fulfill(
			jsonResponse({
				balance: {
					amount: 1_001 * apiAmountMultiplier,
					currency: 'USD',
				},
			}),
		);
		return;
	}

	if (pathname === '/bet/event') {
		records.event.push(JSON.parse(request.postData() || '{}'));
		await route.fulfill(jsonResponse({ ok: true }));
		return;
	}

	if (pathname.startsWith('/bet/replay/')) {
		records.replay.push(pathname);
		const [, , , , , mode] = pathname.split('/');
		await route.fulfill(jsonResponse(await makeRound(mode || 'easy_star')));
		return;
	}

	await route.fulfill(jsonResponse({ error: `Unhandled mock RGS path: ${pathname}` }));
}

async function installMockRgs(page, records) {
	await page.route(`https://${mockRgsHost}/**`, async (route) => fulfillMockRgs(route, records));
}

async function readGameState(page) {
	const raw = await page.evaluate(() => window.render_game_to_text?.());
	return raw ? JSON.parse(raw) : null;
}

async function waitForState(page, predicate, label, timeoutMs = 20_000) {
	const started = Date.now();
	while (Date.now() - started < timeoutMs) {
		const state = await readGameState(page);
		if (state && predicate(state)) return state;
		await page.waitForTimeout(150);
	}
	throw new Error(`Timed out waiting for state: ${label}`);
}

async function waitForRecord(records, key, count, label, timeoutMs = 8_000) {
	const started = Date.now();
	while (Date.now() - started < timeoutMs) {
		if (records[key].length >= count) return records[key][records[key].length - 1];
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
	throw new Error(`Timed out waiting for ${label}`);
}

function assertPlayMode(payload, expected, label) {
	if (payload?.mode !== expected) {
		throw new Error(`${label} sent mode ${JSON.stringify(payload?.mode)}, expected ${expected}`);
	}
}

async function openGamePage(
	browser,
	records,
	query,
	viewport = { width: 1200, height: 675 },
	options = { waitForIdleControls: true },
) {
	const page = await browser.newPage({ viewport });
	await installMockRgs(page, records);
	const url = new URL(baseUrl);
	for (const [key, value] of Object.entries(query)) {
		url.searchParams.set(key, value);
	}
	await page.goto(url.toString(), { waitUntil: 'domcontentloaded' });
	await page.waitForFunction(() => typeof window.render_game_to_text === 'function');
	await page.waitForFunction(
		() =>
			Array.from(document.querySelectorAll('.wrap')).every((element) => {
				const style = window.getComputedStyle(element);
				const rect = element.getBoundingClientRect();
				return (
					style.display === 'none' ||
					style.visibility === 'hidden' ||
					Number(style.opacity) === 0 ||
					rect.width === 0 ||
					rect.height === 0
				);
			}),
		{ timeout: 15_000 },
	);
	await page.locator('.loading-hit').waitFor({ state: 'visible', timeout: 15_000 });
	await page.locator('.loading-hit').click({ timeout: 8_000 });
	await page.locator('.loading-hit').waitFor({ state: 'detached', timeout: 12_000 });
	if (options.waitForIdleControls) {
		await page.locator('button.primary-btn').filter({ hasText: 'FLAP' }).waitFor({
			state: 'visible',
			timeout: 12_000,
		});
	}
	return page;
}

async function screenshot(page, name) {
	const file = path.join(outputRoot, `${name}.png`);
	await page.screenshot({ path: file, fullPage: true });
	return file;
}

async function run() {
	await fs.mkdir(outputRoot, { recursive: true });
	const records = {
		auth: [],
		play: [],
		endRound: [],
		event: [],
		replay: [],
	};
	const browser = await chromium.launch({ headless: true });
	const results = {
		baseUrl,
		generatedAt: new Date().toISOString(),
	};

	try {
		{
			const page = await openGamePage(browser, records, {
				sessionID: 'sess-click',
				rgs_url: mockRgsHost,
				lang: 'en',
			});
			const authCount = records.auth.length;
			const playBefore = records.play.length;
			await page.locator('button.primary-btn').filter({ hasText: 'FLAP' }).click();
			const playPayload = await waitForRecord(records, 'play', playBefore + 1, 'click FLAP play');
			assertPlayMode(playPayload, 'easy', 'click FLAP');
			results.auth_calls_click_flap = authCount;
			results.play_calls_click_flap = records.play.length - playBefore;
			results.click_flap_payload = playPayload;
			results.click_flap_screenshot = await screenshot(page, 'rgs-click-flap');
			await page.close();
		}

		{
			const page = await openGamePage(browser, records, {
				sessionID: 'sess-demo-launch',
				rgs_url: mockRgsHost,
				lang: 'en',
				demo: 'true',
			});
			const playBefore = records.play.length;
			await page.locator('button.primary-btn').filter({ hasText: 'FLAP' }).click();
			const playPayload = await waitForRecord(
				records,
				'play',
				playBefore + 1,
				'demo launch FLAP play',
			);
			assertPlayMode(playPayload, 'easy', 'demo launch FLAP');
			results.demo_launch_play_calls = records.play.length - playBefore;
			results.demo_launch_payload = playPayload;
			results.demo_launch_screenshot = await screenshot(page, 'rgs-demo-launch-flap');
			await page.close();
		}

		{
			const page = await openGamePage(browser, records, {
				sessionID: 'sess-space',
				rgs_url: mockRgsHost,
				lang: 'en',
			});
			const playBefore = records.play.length;
			await page.keyboard.press('Space');
			const playPayload = await waitForRecord(records, 'play', playBefore + 1, 'Space play');
			assertPlayMode(playPayload, 'easy', 'Space play');
			results.spacebar_play_calls = records.play.length - playBefore;
			results.spacebar_payload = playPayload;
			results.spacebar_screenshot = await screenshot(page, 'spacebar-play');
			await page.close();
		}

		{
			const page = await openGamePage(browser, records, {
				sessionID: 'sess-buy',
				rgs_url: mockRgsHost,
				lang: 'en',
			});
			const playBefore = records.play.length;
			await page.locator('[data-testid="bonus-buy-star"]').click();
			await page.getByText(/REAL COST/i).waitFor({ state: 'visible', timeout: 8_000 });
			await page.waitForTimeout(1_000);
			results.buy_play_before_confirm = records.play.length - playBefore;
			results.buy_modal_screenshot = await screenshot(page, 'buy-star-confirm-real-cost');
			await page.locator('[data-test="buy-bonus-easy_star"]').click();
			const playPayload = await waitForRecord(records, 'play', playBefore + 1, 'buy confirm play');
			assertPlayMode(playPayload, 'easy_star', 'buy star');
			results.buy_play_after_confirm = records.play.length - playBefore;
			results.buy_payload = playPayload;
			results.buy_confirm_screenshot = await screenshot(page, 'buy-star-after-confirm');
			await page.close();
		}

		{
			const page = await openGamePage(
				browser,
				records,
				{
					replay: 'true',
					rgs_url: mockRgsHost,
					game: 'flappy_multiplier',
					version: '0.0.1',
					mode: 'easy_star',
					event: 'evt-123',
					currency: 'EUR',
					lang: 'es',
					amount: '1000000',
				},
				{ width: 1200, height: 675 },
				{ waitForIdleControls: false },
			);
			await waitForState(
				page,
				(state) => state.round.isActive || state.ui?.bonus?.visible,
				'replay event starts',
				12_000,
			);
			results.replay_started_screenshot = await screenshot(page, 'replay-started');
			const endedState = await waitForState(
				page,
				(state) => state.ui?.result?.visible && state.round.isActive === false,
				'replay event ends',
				35_000,
			);
			const expectedReplayMultiplier = `x${endedState.winMultiplier.toFixed(2)}`;
			const displayStarted = Date.now();
			let bodyText = await page.locator('body').innerText();
			while (
				!bodyText.toLowerCase().includes(expectedReplayMultiplier.toLowerCase()) &&
				Date.now() - displayStarted < 5_000
			) {
				await page.waitForTimeout(150);
				bodyText = await page.locator('body').innerText();
			}
			results.replay_calls = records.replay.length;
			results.replay_paths = records.replay;
			results.replay_round_ended = true;
			results.replay_final_state = endedState;
			results.replay_currency_visible = bodyText.includes('€') || bodyText.includes('EUR');
			results.replay_real_cost_visible = /REAL COST/i.test(bodyText);
			results.replay_multiplier_visible = bodyText
				.toLowerCase()
				.includes(expectedReplayMultiplier.toLowerCase());
			results.replay_ended_screenshot = await screenshot(page, 'replay-ended-real-cost');
			if (!results.replay_currency_visible) throw new Error('Replay currency is not visible');
			if (!results.replay_real_cost_visible) throw new Error('Replay real cost is not visible');
			if (!results.replay_multiplier_visible) {
				throw new Error(`Replay multiplier ${expectedReplayMultiplier} is not visible`);
			}

			await page.getByRole('button', { name: /REPLAY EVENT/i }).click();
			await waitForState(
				page,
				(state) => state.round.isActive || state.ui?.bonus?.visible,
				'replay-again starts',
				12_000,
			);
			results.replay_again_started_screenshot = await screenshot(page, 'replay-again-started');
			await waitForState(
				page,
				(state) => state.ui?.result?.visible && state.round.isActive === false,
				'replay-again ends',
				35_000,
			);
			results.replay_again_ended = true;
			results.replay_again_ended_screenshot = await screenshot(page, 'replay-again-ended');
			await page.close();
		}
	} finally {
		await browser.close();
	}

	await fs.writeFile(path.join(outputRoot, 'results.json'), JSON.stringify(results, null, 2));
	console.log(`Submission RGS QA saved to ${outputRoot}`);
}

await run();
