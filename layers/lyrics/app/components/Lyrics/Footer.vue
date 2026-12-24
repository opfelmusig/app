<template>
  <span
    v-if="songwriters.length"
    class="text-lg"
    :class="mode === 'starfall' ? 'text-(color:--inactive-color)' : 'text-highlighted/60'"
  >
    <span>Written by: </span>
    <span class="font-normal" :class="{ 'text-highlighted/40': mode !== 'starfall' }">{{
      songwriters.join(", ")
    }}</span>
  </span>
</template>

<script lang="ts" setup>
defineProps<{
  songwriters: string[];
}>();

const mode = useLyricsMode();
</script>
