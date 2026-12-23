<script setup lang="ts">
import { useHead } from '@unhead/vue';
import { init } from '@/scene';


useHead({ title: 'Redev' });

init();
</script>

<template>
	<div
		gui-layer
		theme-custom
		class="GUI"
		:style="{
			width: '100%',
			height: '100%',
			position: 'relative',
			overflow: 'hidden',
		}"
	>
		<div
			:style="{
				position: 'absolute',
				top: '5px',
				right: '5px',
				display: 'flex',
				gap: '5px',
				flexDirection: 'column',
				zIndex: 10,
				maxHeight: 'calc(100% - 10px)',
				overflowY: 'auto',
			}"
		/>
	</div>
</template>
