const ASSET_ROOT = 'assets';

export function assetUrl(path: string) {
	const normalized = path
		.replace(/^\.?\//, '')
		.replace(/^assets\//, '');
	const relativePath = `./${ASSET_ROOT}/${normalized}`;

	if (typeof document === 'undefined') return relativePath;

	return new URL(relativePath, document.baseURI).href;
}
