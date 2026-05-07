import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const url = process.env.FLAPPY_URL ?? 'http://localhost:3003/demo';
const outputSubdir = process.env.OUTPUT_SUBDIR ?? 'terminal-crash-qa';
const outputRoot = path.resolve(process.cwd(), `../../output/playwright/${outputSubdir}`);

const allViewports = [
	{ name: 'desktop-1200x675', width: 1200, height: 675 },
	{ name: 'popout-s-400x225', width: 400, height: 225 },
	{ name: 'mobile-s-320x568', width: 320, height: 568 },
];

const viewportFilter = process.env.VIEWPORT_FILTER?.split(',').map((item) => item.trim());
const viewports = viewportFilter?.length
	? allViewports.filter((viewport) => viewportFilter.includes(viewport.name))
	: allViewports;

const rounds = [
	{ name: 'crash', selector: '[data-testid="demo-crash"]' },
	{ name: 'partial', selector: '[data-testid="demo-partial"]' },
	{ name: 'shield', selector: '[data-testid="demo-shield"]', shield: true },
];

const inputPatterns = ['none', 'spam', 'hold', 'random'];
const visualContactMargin = 18;
const shieldRequirements = {
	easy: { pre: 3, post: 3 },
	medium: { pre: 3, post: 3 },
	hard: { pre: 4, post: 3 },
	expert: { pre: 5, post: 3 },
};

async function getState(page) {
	const raw = await page.evaluate(() => window.render_game_to_text?.());
	return raw ? JSON.parse(raw) : null;
}

async function waitForState(page, predicate, timeoutMs = 15000) {
	const started = Date.now();
	while (Date.now() - started < timeoutMs) {
		const state = await getState(page);
		if (state && predicate(state)) return state;
		await page.waitForTimeout(80);
	}
	throw new Error('Timed out waiting for game state');
}

async function openPage(browser, viewport) {
	const page = await browser.newPage({
		viewport: { width: viewport.width, height: viewport.height },
		deviceScaleFactor: viewport.width < 500 ? 2 : 1,
	});
	const consoleErrors = [];
	page.on('pageerror', (error) => consoleErrors.push(error.message));
	page.on('console', (message) => {
		if (message.type() === 'error') consoleErrors.push(message.text());
	});
	page.on('requestfailed', (request) => {
		consoleErrors.push(`requestfailed: ${request.url()} (${request.failure()?.errorText || 'unknown'})`);
	});

	await page.goto(url, { waitUntil: 'domcontentloaded' });
	await page.waitForFunction(() => typeof window.render_game_to_text === 'function');
	await page.mouse.click(Math.round(viewport.width / 2), Math.round(viewport.height / 2));
	await page.waitForTimeout(300);
	return { page, consoleErrors };
}

async function driveInputs(page, pattern) {
	if (pattern === 'none') return;

	if (pattern === 'hold') {
		await page.keyboard.down('Space');
		return;
	}

	const randomDelays = [120, 260, 90, 180, 330, 70, 220, 140, 310, 85, 190, 260];
	let i = 0;
	while (true) {
		const state = await getState(page);
		if (!state?.round?.isActive || state.round.validContact) return;
		await page.keyboard.press('Space');
		const delay = pattern === 'spam' ? 90 : randomDelays[i % randomDelays.length];
		i += 1;
		await page.waitForTimeout(delay);
	}
}

async function monitorTerminalPipePass(page, label) {
	try {
		while (true) {
			const state = await getState(page);
			if (!state?.round?.isActive || state.round.validContact) return null;

			const crashPipe = state.pipe?.crash;
			if (state.round.crashPlan && crashPipe) {
				const birdLeft = state.bird.x - state.bird.radius;
				if (crashPipe.right < birdLeft - 8) {
					return `${label}: terminal pipe passed bird before valid contact; birdY=${state.bird.y}, gapTop=${crashPipe.gapTop}, gapBottom=${crashPipe.gapBottom}`;
				}
			}

			await page.waitForTimeout(40);
		}
	} catch (error) {
		if (String(error).includes('Target page, context or browser has been closed')) {
			return null;
		}
		throw error;
	}
}

function assertValidCrashContact(state, label) {
	const contact = state?.round?.crashContact;
	if (!state?.round?.validContact || !contact) {
		throw new Error(`${label}: expected a validated crash contact`);
	}

	if (contact.type === 'ground') {
		if (Math.abs(contact.birdY - state.ground.y) > 1.5) {
			throw new Error(`${label}: ground contact y=${contact.birdY}, expected ${state.ground.y}`);
		}
		return;
	}

	if (contact.type !== 'pipe') {
		throw new Error(`${label}: unexpected contact type ${contact.type}`);
	}
	if (!contact.overlapX) {
		throw new Error(`${label}: pipe contact without X overlap`);
	}

	if (contact.side === 'top') {
		const requiredOutsideGap = (state.bird?.radius ?? 0) + visualContactMargin;
		if (contact.birdY > contact.gapTop - requiredOutsideGap) {
			throw new Error(`${label}: top pipe contact center is inside gap; birdY=${contact.birdY}, gapTop=${contact.gapTop}`);
		}
		return;
	}

	if (contact.side !== 'bottom') {
		throw new Error(`${label}: unexpected pipe contact side ${contact.side}`);
	}
	const requiredOutsideGap = (state.bird?.radius ?? 0) + visualContactMargin;
	if (contact.birdY < contact.gapBottom + requiredOutsideGap) {
		throw new Error(`${label}: bottom pipe contact center is inside gap; birdY=${contact.birdY}, gapBottom=${contact.gapBottom}`);
	}
}

function assertShieldGuarantee(state, label) {
	const req = shieldRequirements[state?.mode];
	if (!req) {
		throw new Error(`${label}: unknown shield mode ${state?.mode}`);
	}
	if (state.shield?.usedPipeIndex === null || state.shield?.usedPipeIndex === undefined) {
		throw new Error(`${label}: shield was never consumed`);
	}
	if (state.shield.prePipes < req.pre) {
		throw new Error(`${label}: shield consumed too early; pre=${state.shield.prePipes}, expected >=${req.pre}`);
	}
	if (state.shield.postPipes < req.post) {
		throw new Error(`${label}: final crash happened too early after shield; post=${state.shield.postPipes}, expected >=${req.post}`);
	}
}

async function runScenario(browser, viewport, round, pattern, report) {
	const label = `${viewport.name}/${round.name}/${pattern}`;
	const dir = path.join(outputRoot, viewport.name, round.name);
	await fs.mkdir(dir, { recursive: true });
	const { page, consoleErrors } = await openPage(browser, viewport);

	try {
		await page.locator(round.selector).click({ force: true });
		await waitForState(page, (state) => state.round?.isActive, 12000);

		const inputTask = driveInputs(page, pattern);
		const monitorTask = monitorTerminalPipePass(page, label);
		const finalState = await waitForState(
			page,
			(state) => !state.round?.isActive && state.round?.crashed,
			round.shield ? 45000 : 18000,
		);
		if (pattern === 'hold') await page.keyboard.up('Space');
		await inputTask;
		const monitorError = await monitorTask;
		if (monitorError) throw new Error(monitorError);

		assertValidCrashContact(finalState, label);
		if (round.shield) assertShieldGuarantee(finalState, label);

		const screenshot = path.join(dir, `${pattern}.png`);
		await page.screenshot({ path: screenshot, fullPage: true });

		if (consoleErrors.length) {
			throw new Error(`${label}: console errors:\n${consoleErrors.join('\n')}`);
		}

		report.push({
			viewport: viewport.name,
			round: round.name,
			pattern,
			screenshot,
			contact: finalState.round.crashContact,
			plan: finalState.round.crashPlan,
		});
	} finally {
		if (pattern === 'hold') {
			await page.keyboard.up('Space').catch(() => {});
		}
		await page.close();
	}
}

const browser = await chromium.launch({ headless: true });
const report = [];

try {
	for (const viewport of viewports) {
		for (const round of rounds) {
			for (const pattern of inputPatterns) {
				console.log(`Checking ${viewport.name} :: ${round.name} :: ${pattern}`);
				await runScenario(browser, viewport, round, pattern, report);
			}
		}
	}
} finally {
	await browser.close();
}

await fs.mkdir(outputRoot, { recursive: true });
await fs.writeFile(
	path.join(outputRoot, 'report.json'),
	JSON.stringify({ url, generatedAt: new Date().toISOString(), viewports, report }, null, 2),
);

console.log(`Terminal crash QA saved to ${outputRoot}`);
