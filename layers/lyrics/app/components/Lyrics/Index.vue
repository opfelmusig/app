<template>
  <LyricsContent :lyrics="data" :pending="isPending" :error :progress="progressMs" @seek="seekMs" />
</template>

<script lang="ts" setup>
const playbackStore = usePlaybackStore();
const { data, error, isPending } = useLyricsQuery();

const progressMs = computed(() => playbackStore.position * 1000);
const seekMs = (ms: number | null) => {
  if (ms !== null) playbackStore.seek(ms / 1000);
};
</script>
