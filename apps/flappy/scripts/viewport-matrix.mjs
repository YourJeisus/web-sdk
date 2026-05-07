import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const url = process.env.FLAPPY_URL ?? 'http://localhost:3003/demo';
const outputSubdir = process.env.OUTPUT_SUBDIR ?? 'viewport-matrix';
const outputRoot = path.resolve(process.cwd(), `../../output/playwright/${outputSubdir}`);

const viewports = [
	{ name: 'desktop-1200x675', width: 1200, height: 675 },
	{ name: 'laptop-1024x576', width: 1024, height: 576 },
	{ name: 'popout-l-800x450', width: 800, height: 450 },
	{ name: 'popout-s-400x225', width: 400, height: 225 },
	{ name: 'mobile-l-425x812', width: 425, height: 812 },
	{ name: 'mobile-m-375x667', width: 375, height: 667 },
	{ name: 'mobile-s-320x568', width: 320, height: 568 },
];
const viewportFilter = process.env.VIEWPORT_FILTER?.split(',').map((item) => item.trim());
const activeViewports = viewportFilter?.length
	? viewports.filter((viewport) => viewportFilter.includes(viewport.name))
	: viewports;
const shieldRequirements = {
	easy: { pre: 3, post: 3 },
	medium: { pre: 3, post: 3 },
	hard: { pre: 4, post: 3 },
	expert: { pre: 5, post: 3 },
};

function getCardPickY(viewport) {
	const isPortraitMobile = viewport.width < 500 && viewport.height > viewport.width;
	if (isPortraitMobile) return Math.round(viewport.height * 0.39);
	if (viewport.height < 380) return Math.round(viewport.height * 0.55);
	return Math.round(viewport.height * 0.5);
}

async function getState(page) {
	return page.evaluate(() => {
		const raw = window.render_game_to_text?.();
		return raw ? JSON.parse(raw) : null;
	});
}

async function waitForState(page, predicate, timeout = 20000) {
	const started = Date.now();
	while (Date.now() - started < timeout) {
		const state = await getState(page);
		if (state && predicate(state)) return state;
		await page.waitForTimeout(150);
	}
	throw new Error('Timed out waiting for game state');
}

async function openPage(browser, viewport) {
	const page = await browser.newPage({
		viewport: { width: viewport.width, height: viewport.height },
		deviceScaleFactor: viewport.width < 500 ? 2 : 1,
	});
	await page.goto(url, { waitUntil: 'domcontentloaded' });
	await page.waitForTimeout(900);
	return page;
}

async function clickAndWait(page, selector, predicate, timeout = 12000) {
	for (let attempt = 0; attempt < 2; attempt++) {
		await page.locator(selector).click({ force: true });
		try {
			return await waitForState(page, predicate, timeout);
		} catch (error) {
			if (attempt === 1) throw error;
			await page.reload({ waitUntil: 'domcontentloaded' });
			await page.waitForTimeout(900);
		}
	}
}

function assertShieldPre(state, label) {
	const req = shieldRequirements[state?.mode];
	if (!req) throw new Error(`${label}: unknown shield mode ${state?.mode}`);
	if (state.shield?.prePipes < req.pre) {
		throw new Error(
			`${label}: shield recovery started too early; pre=${state.shield?.prePipes}, expected >=${req.pre}`,
		);
	}
}

function assertShieldPost(state, label) {
	const req = shieldRequirements[state?.mode];
	if (!req) throw new Error(`${label}: unknown shield mode ${state?.mode}`);
	if (state.shield?.postPipes < req.post) {
		throw new Error(
			`${label}: shield recovery ended before guaranteed post-pipes; post=${state.shield?.postPipes}, expected >=${req.post}`,
		);
	}
}

async function captureScenario(browser, viewport, scenario, report) {
	const dir = path.join(outputRoot, viewport.name);
	await fs.mkdir(dir, { recursive: true });
	const page = await openPage(browser, viewport);

	try {
		if (scenario === 'idle') {
			await page.waitForTimeout(500);
		}

		if (scenario === 'play') {
			await clickAndWait(
				page,
				'[data-testid="demo-play"]',
				(state) => state.round?.isActive,
				12000,
			);
			await page.waitForTimeout(viewport.width < 500 ? 2200 : 1800);
		}

		if (scenario === 'bonus-pick' || scenario === 'bonus-result') {
			await clickAndWait(
				page,
				'[data-testid="demo-big-win"]',
				(state) => state.round?.bonus?.active && state.round?.bonus?.phase === 'picking',
				12000,
			);
			if (scenario === 'bonus-result') {
				await page.mouse.click(Math.round(viewport.width / 2), getCardPickY(viewport));
				await page.locator('[data-testid="bonus-tap-continue"]:not([disabled])').click({
					timeout: 8_000,
				});
				await waitForState(
					page,
					(state) => state.round?.bonus?.active && state.round?.bonus?.phase === 'result',
					12000,
				);
			}
			await page.waitForTimeout(500);
		}

		if (scenario === 'shield-recovery') {
			await clickAndWait(
				page,
				'[data-testid="demo-shield"]',
				(state) => state.round?.isActive,
				12000,
			);
			const recoveryState = await waitForState(
				page,
				(state) => state.shield?.recoveryActive || state.shield?.glowAlpha > 0,
				30000,
			);
			assertShieldPre(recoveryState, `${viewport.name}/${scenario}`);
			const recoveredState = await waitForState(
				page,
				(state) =>
					state.round?.isActive &&
					!state.round?.crashed &&
					!state.shield?.recoveryActive &&
					!state.shield?.armored &&
					state.shield?.postPipes >= shieldRequirements[state.mode]?.post,
				45000,
			);
			assertShieldPost(recoveredState, `${viewport.name}/${scenario}`);
			await page.waitForTimeout(300);
		}

		if (scenario === 'shield-glow') {
			await clickAndWait(
				page,
				'[data-testid="demo-shield"]',
				(state) => state.round?.isActive,
				12000,
			);
			const recoveryState = await waitForState(
				page,
				(state) => state.shield?.recoveryActive || state.shield?.glowAlpha > 0,
				30000,
			);
			assertShieldPre(recoveryState, `${viewport.name}/${scenario}`);
			await page.waitForTimeout(200);
		}

		if (scenario === 'win-panel') {
			await page.evaluate(() => {
				window.__flappyDebug?.showResultPanel(3.2, 3);
			});
			await page.waitForTimeout(350);
		}

		const state = await getState(page);
		if (viewport.width > viewport.height) {
			const hud = state?.ui?.bottomHud;
			if (hud?.horizontal && typeof hud.top === 'number' && typeof hud.limit === 'number') {
				if (hud.top < hud.limit - 0.5) {
					throw new Error(
						`Horizontal HUD crossed ground line for ${viewport.name}/${scenario}: top=${hud.top}, limit=${hud.limit}`,
					);
				}
			}
		}
		const screenshotPath = path.join(dir, `${scenario}.png`);
		await page.screenshot({ path: screenshotPath, fullPage: true });
		report.push({
			viewport: viewport.name,
			scenario,
			screenshot: screenshotPath,
			state,
		});
	} finally {
		await page.close();
	}
}

const browser = await chromium.launch({ headless: true });
const report = [];

try {
	for (const viewport of activeViewports) {
		for (const scenario of [
			'idle',
			'play',
			'shield-glow',
			'shield-recovery',
			'bonus-pick',
			'bonus-result',
			'win-panel',
		]) {
			console.log(`Capturing ${viewport.name} :: ${scenario}`);
			await captureScenario(browser, viewport, scenario, report);
		}
	}
} finally {
	await browser.close();
}

await fs.mkdir(outputRoot, { recursive: true });
await fs.writeFile(
	path.join(outputRoot, 'report.json'),
	JSON.stringify(
		{
			url,
			generatedAt: new Date().toISOString(),
			viewports: activeViewports,
			report,
		},
		null,
		2,
	),
);

console.log(`Viewport matrix saved to ${outputRoot}`);
