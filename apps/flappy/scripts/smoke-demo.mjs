import { spawn } from 'node:child_process';
import { access, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(__dirname, '..');
const screenshotDir = path.resolve(appDir, '../../output/playwright');
const buildMarker = path.resolve(appDir, 'build/index.html');
const port = Number(process.env.FLAPPY_SMOKE_PORT || 4173);
const baseUrl = `http://127.0.0.1:${port}`;

async function waitForServer(url, server, timeoutMs = 20_000) {
	const startedAt = Date.now();
	while (Date.now() - startedAt < timeoutMs) {
		if (server.exitCode !== null) {
			throw new Error(`Preview server exited early with code ${server.exitCode}`);
		}
		try {
			const response = await fetch(url);
			if (response.ok) return;
		} catch {}
		await delay(250);
	}

	throw new Error(`Timed out waiting for ${url}`);
}

async function readGameState(page) {
	const payload = await page.evaluate(() => window.render_game_to_text?.());
	if (!payload) {
		throw new Error('window.render_game_to_text is not available');
	}
	return JSON.parse(payload);
}

async function waitForState(page, predicate, label, timeoutMs = 8_000) {
	const startedAt = Date.now();
	while (Date.now() - startedAt < timeoutMs) {
		const state = await readGameState(page);
		if (predicate(state)) {
			return state;
		}
		await delay(150);
	}

	throw new Error(`Timed out waiting for state: ${label}`);
}

let previewServer;
let browser;

try {
	await mkdir(screenshotDir, { recursive: true });
	await access(buildMarker);

	previewServer = spawn(
		'pnpm',
		['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
		{
			cwd: appDir,
			env: { ...process.env, CI: '1' },
			stdio: 'inherit',
		},
	);

	await waitForServer(`${baseUrl}/demo`, previewServer);

	browser = await chromium.launch({ headless: true });
	const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
	const consoleErrors = [];

	page.on('pageerror', (error) => consoleErrors.push(error.message));
	page.on('console', (message) => {
		if (message.type() === 'error') {
			consoleErrors.push(message.text());
		}
	});
	page.on('requestfailed', (request) => {
		consoleErrors.push(`requestfailed: ${request.url()} (${request.failure()?.errorText || 'unknown'})`);
	});

	await page.goto(`${baseUrl}/demo`, { waitUntil: 'networkidle' });
	await page.getByTestId('demo-play').waitFor({ state: 'visible', timeout: 10_000 });
	await page.waitForFunction(() => typeof window.render_game_to_text === 'function');

	// If a loading screen is still on top, a center click dismisses it.
	await page.mouse.click(720, 480);
	await delay(400);

	// Open settings through the debug hook so the smoke test does not depend on pixel coordinates.
	await page.evaluate(() => window.__flappyDebug?.openSettings?.());
	await page.getByText(/music/i).first().waitFor({ state: 'visible', timeout: 5_000 });
	await page.getByText(/effects/i).first().waitFor({ state: 'visible', timeout: 5_000 });
	const settingsText = await page.locator('.modal').innerText();
	if (/master/i.test(settingsText)) {
		throw new Error('Settings should not show the master sound channel');
	}
	await page.evaluate(() => window.__flappyDebug?.closeSettings?.());

	const initialState = await readGameState(page);
	if (initialState.round.isActive) {
		throw new Error('Expected demo to start idle');
	}

	await page.getByTestId('demo-crash').click();
	await waitForState(page, (state) => state.round.isActive === true, 'round start');
	const finalState = await waitForState(
		page,
		(state) => state.round.isActive === false && state.round.crashed === true,
		'round crash resolution',
		12_000,
	);

	if (finalState.round.totalPipes <= 0) {
		throw new Error('Expected a valid crash round with pipes configured');
	}

	await page.screenshot({ path: path.join(screenshotDir, 'flappy-demo-smoke.png'), fullPage: true });

	if (consoleErrors.length > 0) {
		throw new Error(`Console errors detected:\n${consoleErrors.join('\n')}`);
	}

	console.log('Smoke demo passed');
} finally {
	if (browser) {
		await browser.close();
	}
	if (previewServer && previewServer.exitCode === null) {
		previewServer.kill('SIGTERM');
		await delay(250);
		if (previewServer.exitCode === null) {
			previewServer.kill('SIGKILL');
		}
	}
}
