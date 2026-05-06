const ASSET_ROOT = 'assets';
const SVELTEKIT_IMMUTABLE_MARKER = '/_app/immutable/';

function assetBaseFromLoadedBundle() {
	if (typeof document === 'undefined') return null;

	for (const script of Array.from(document.scripts)) {
		const markerIndex = script.src.indexOf(SVELTEKIT_IMMUTABLE_MARKER);
		if (markerIndex !== -1) {
			return `${script.src.slice(0, markerIndex)}/${ASSET_ROOT}/`;
		}
	}

	return null;
}

export function assetUrl(path: string) {
	const normalized = path
		.replace(/^\.?\//, '')
		.replace(/^assets\//, '');
	const relativePath = `./${ASSET_ROOT}/${normalized}`;

	if (typeof document === 'undefined') return relativePath;

	const fallbackAssetBase = new URL(`./${ASSET_ROOT}/`, document.baseURI).href;
	return new URL(normalized, assetBaseFromLoadedBundle() ?? fallbackAssetBase).href;
}
