const ASSET_ROOT = 'assets';
const SVELTEKIT_IMMUTABLE_MARKER = '/_app/immutable/';

const bundledSpriteUrls = import.meta.glob('../../static/assets/sprites/*', {
	eager: true,
	query: '?url',
	import: 'default',
}) as Record<string, string>;

const bundledUiUrls = import.meta.glob('../../static/ui/*', {
	eager: true,
	query: '?url',
	import: 'default',
}) as Record<string, string>;

const bundledStaticUrls: Record<string, string> = {
	...bundledSpriteUrls,
	...bundledUiUrls,
};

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

function normalize(path: string) {
	return path.replace(/^\.?\//, '');
}

function bundledStaticUrl(path: string) {
	const normalized = normalize(path);
	const candidates = [
		`../../static/${normalized}`,
		`../../static/${ASSET_ROOT}/${normalized.replace(/^assets\//, '')}`,
	];

	for (const candidate of candidates) {
		const bundled = bundledStaticUrls[candidate];
		if (bundled) return withFilenameHint(bundled, normalized);
	}

	return null;
}

function withFilenameHint(url: string, path: string) {
	if (!url.startsWith('data:')) return url;
	const filename = path.split('/').pop();
	return filename ? `${url}#${encodeURIComponent(filename)}` : url;
}

export function assetUrl(path: string) {
	const normalized = normalize(path).replace(/^assets\//, '');
	const bundled = bundledStaticUrl(`${ASSET_ROOT}/${normalized}`);
	if (bundled) return bundled;

	const relativePath = `./${ASSET_ROOT}/${normalized}`;

	if (typeof document === 'undefined') return relativePath;

	const fallbackAssetBase = new URL(`./${ASSET_ROOT}/`, document.baseURI).href;
	return new URL(normalized, assetBaseFromLoadedBundle() ?? fallbackAssetBase).href;
}

export function staticUrl(path: string) {
	const normalized = normalize(path);
	const bundled = bundledStaticUrl(normalized);
	if (bundled) return bundled;

	const relativePath = `./${normalized}`;
	if (typeof document === 'undefined') return relativePath;

	return new URL(normalized, document.baseURI).href;
}
