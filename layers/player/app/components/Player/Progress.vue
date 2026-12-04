<template>
  <div
    :class="
      cn('flex w-full min-w-0 items-center gap-4 text-xs text-muted tabular-nums', props.class)
    "
  >
    <span class="pointer-events-none shrink-0">{{ msToHMS(displayPosition * 1000) }}</span>
    <USlider
      :model-value="displayPosition"
      :min="0"
      :max="duration || 1"
      :step="0.1"
      :disabled="disabled || !duration"
      :size
      class="min-w-0 flex-1"
      :class="size === 'xs' ? 'py-1' : 'py-2'"
      @update:model-value="seekPosition = $event ?? null"
      @change="commitSeek"
      @pointercancel="seekPosition = null"
      @keydown.capture.stop
    />
    <span
      class="shrink-0 hover:text-highlighted"
      @click="settingsStore.player.showRemainingTime = !settingsStore.player.showRemainingTime"
    >
      {{ endTimeLabel }}
    </span>
  </div>
</template>

<script lang="ts" setup>
const props = withDefaults(
  defineProps<{
    position: number;
    duration: number;
    disabled?: boolean;
    size?: "xs" | "md" | "lg";
    class?: string;
  }>(),
  { size: "md", class: "" },
);

const settingsStore = useSettingsStore();

const seekPosition = ref<number | null>(null);

const displayPosition = computed(() => seekPosition.value ?? props.position);
const endTimeLabel = computed(() => {
  if (!props.duration) return "0:00";

  const remainingSeconds = Math.max(
    0,
    Math.floor(props.duration) - Math.floor(displayPosition.value),
  );
  return settingsStore.player.showRemainingTime
    ? `-${msToHMS(remainingSeconds * 1000)}`
    : msToHMS(props.duration * 1000);
});

const emit = defineEmits<{ seek: [position: number] }>();

function commitSeek() {
  if (seekPosition.value !== null) emit("seek", seekPosition.value);
  seekPosition.value = null;
}
</script>
