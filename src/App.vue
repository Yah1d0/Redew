<script setup lang="ts">
import { useHead } from '@unhead/vue';
import { RouterView } from 'vue-router';

useHead({
	titleTemplate: title => `${title ? title+' | ' : ''}Code: Last Protocol`
});
</script>

<template>
	<RouterView />
</template>
