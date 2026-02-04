<script lang="ts">
	import { Graphics } from 'pixi-svelte';
	import { getContext } from '../game/context';

	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.mainLayout());
</script>

<Graphics
	draw={(g) => {
		const width = layout.width || 1;
		const height = layout.height || 1;
		g.clear();
		g.rect(0, 0, width, height);
		g.fill({ color: 0x0b1633 });
		g.rect(0, height * 0.35, width, height * 0.35);
		g.fill({ color: 0x13264d });
		g.rect(0, height * 0.78, width, height * 0.22);
		g.fill({ color: 0x1f3b6b });
	}}
/>
