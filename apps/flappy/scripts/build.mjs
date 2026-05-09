import { build } from 'vite';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const buildDir = path.resolve(__dirname, '..', 'build');

async function removeBundledStaticDuplicates() {
	await Promise.all([
		rm(path.join(buildDir, 'assets', 'sprites'), { recursive: true, force: true }),
		rm(path.join(buildDir, 'assets', 'thumbnail'), { recursive: true, force: true }),
		rm(path.join(buildDir, 'assets', 'placeholder.png'), { force: true }),
		rm(path.join(buildDir, 'ui'), { recursive: true, force: true }),
		rm(path.join(buildDir, 'favicon.svg'), { force: true }),
		rm(path.join(buildDir, 'loader.gif'), { force: true }),
		rm(path.join(buildDir, 'stake-engine-loader.gif'), { force: true }),
	]);
}

try {
	await build();
	await removeBundledStaticDuplicates();
	process.exit(0);
} catch (error) {
	console.error(error);
	process.exit(1);
}
