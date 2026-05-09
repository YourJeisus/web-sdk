<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as PIXI from 'pixi.js';

	import { getContextApp } from '../context.svelte';
	import { getProcessed } from '../assetLoad';
	import type { LoadedAssets, RawAsset } from '../types';

	type Props = { children: Snippet };

	const props: Props = $props();
	const context = getContextApp();

	let preLoaded = $state(false);

	const assetNameList = $derived(
		context.stateApp.assets
			? Object.keys(context.stateApp.assets).filter(
					(key) => Boolean(context.stateApp.assets?.[key].preload) === false,
				)
			: [],
	);

	const preAssetNameList = $derived(
		context.stateApp.assets
			? Object.keys(context.stateApp.assets).filter(
					(key) => context.stateApp.assets?.[key].preload === true,
				)
			: [],
	);

	const SOURCE_FETCH_WEIGHT = 0.92;

	let fetchedSourceSet = new Set<string>();
	let completedSourceSet = new Set<string>();

	const allAssetNameList = $derived([...preAssetNameList, ...assetNameList]);
	const allSourceList = $derived(unique(allAssetNameList.flatMap(getAssetSourceList)));

	function unique(items: string[]) {
		return [...new Set(items)];
	}

	function getAssetSourceList(key: string) {
		const asset = context.stateApp.assets?.[key];
		if (!asset) return [];

		const { src, type } = asset;
		if (type === 'audio' && typeof src !== 'string') return [];
		if (type === 'spine' && typeof src !== 'string') {
			return Object.values(src).filter((item): item is string => typeof item === 'string');
		}

		return typeof src === 'string' ? [src] : [];
	}

	function getAssetLoadSource(key: string) {
		const sourceList = getAssetSourceList(key);
		return context.stateApp.assets?.[key]?.type === 'spine' ? sourceList : sourceList[0];
	}

	const setLoadingProgress = (loadedSourceCount: number) => {
		if (allSourceList.length === 0) {
			context.stateApp.loadingProgress = 100;
			return;
		}

		const loadedRatio = loadedSourceCount / allSourceList.length;
		context.stateApp.loadingProgress = Math.min(99.9, loadedRatio * 100);
	};

	const setFetchProgress = () => {
		const fetchedPendingCount = [...fetchedSourceSet].filter(
			(source) => !completedSourceSet.has(source),
		).length;
		setLoadingProgress(completedSourceSet.size + fetchedPendingCount * SOURCE_FETCH_WEIGHT);
	};

	const preloadSources = async (sourceList: string[]) => {
		await Promise.all(
			sourceList.map(async (source) => {
				try {
					if (source.startsWith('data:') || source.startsWith('blob:')) return;
					const response = await fetch(source, { cache: 'force-cache' });
					if (!response.ok) throw new Error(`Failed to preload ${source}`);
					await response.blob();
				} catch {
					// PIXI performs the authoritative load below. This fetch is only for progress.
				} finally {
					fetchedSourceSet.add(source);
					setFetchProgress();
				}
			}),
		);
	};

	const loadAssets = async (nameList: string[]) => {
		const sourceList = unique(nameList.flatMap(getAssetSourceList)).filter(
			(source) => !completedSourceSet.has(source),
		);

		if (sourceList.length > 0) {
			await preloadSources(sourceList);
			await PIXI.Assets.load<RawAsset>(sourceList);
			sourceList.forEach((source) => completedSourceSet.add(source));
			setLoadingProgress(completedSourceSet.size);
		}

		const loadedAssetsArray = await Promise.all(
			nameList.map(async (key) => {
				try {
					const { type, src } = context.stateApp.assets![key];
					if (type === 'audio' && typeof src !== 'string') {
						return getProcessed({ key, rawAsset: src, type, src });
					}
					const loadSrc = getAssetLoadSource(key);
					if (!loadSrc || (Array.isArray(loadSrc) && loadSrc.length === 0)) return;
					const rawAsset = await PIXI.Assets.load<RawAsset>(loadSrc);
					const processed = getProcessed({ key, rawAsset, type, src });
					return processed;
				} catch {
					// Keep the runtime console clean; missing assets surface as empty textures/UI state.
				}
			}),
		);

		return loadedAssetsArray.reduce(
			(acc, cur) => ({
				...acc,
				...cur,
			}),
			{} as LoadedAssets,
		);
	};

	$effect(() => {
		if (!preLoaded) {
			(async () => {
				fetchedSourceSet = new Set();
				completedSourceSet = new Set();
				context.stateApp.loadingProgress = allSourceList.length === 0 ? 100 : 0;
				if (preAssetNameList.length > 0) {
					const preLoadedAssets = await loadAssets(preAssetNameList);
					if (preLoadedAssets) context.stateApp.loadedAssets = preLoadedAssets;
				}
				preLoaded = true;
			})();
		}
	});

	$effect(() => {
		if (!context.stateApp.loaded && preLoaded) {
			(async () => {
				if (assetNameList.length > 0) {
					const postLoadedAssets = await loadAssets(assetNameList);
					if (postLoadedAssets)
						context.stateApp.loadedAssets = {
							...context.stateApp.loadedAssets,
							...postLoadedAssets,
						};
				}
				context.stateApp.loadingProgress = 100;
				context.stateApp.loaded = true;
			})();
		}
	});
</script>

{#if preLoaded}
	{@render props.children()}
{/if}
