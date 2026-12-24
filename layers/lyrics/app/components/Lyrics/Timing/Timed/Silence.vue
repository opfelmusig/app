<template>
  <span
    :class="silenceClass({ active: lineActive, complete: silenceProgress === 1 && lineActive })"
  >
    <span
      v-for="i in 3"
      :key="i"
      :class="
        silenceDotClass({
          active: silenceProgress > (i - 1) / 3 && silenceProgress > 0 && lineActive,
        })
      "
    />
    <time
      :aria-hidden="!lineActive"
      :datetime="`PT${remainingSeconds}S`"
      class="text-[0.55em] leading-none tracking-normal text-(color:--ui-bg-inverted) tabular-nums"
    >
      {{ msToHMS(remainingSeconds * 1000) }}
    </time>
  </span>
</template>

<script lang="ts" setup>
import { clamp } from "remeda";

const props = defineProps<{
  silence: LyricsTimelineItemSilence;
  progress: number;
}>();

const SILENCE_PUFFER = 500;

const silenceProgress = computed(() => {
  const startMs = props.silence.startMs + SILENCE_PUFFER;
  const endMs = props.silence.endMs - SILENCE_PUFFER;
  const duration = endMs - startMs;

  if (duration <= 0) return 0;

  return clamp((props.progress - startMs) / duration, { min: 0, max: 1 });
});

const lineActive = computed(
  () =>
    props.silence.startMs != null &&
    props.silence.endMs != null &&
    props.progress >= props.silence.startMs &&
    props.progress <= props.silence.endMs,
);

const remainingSeconds = computed(() => {
  if (!lineActive.value) return 0;
  const nextLineMs = props.silence.startMs + props.silence.durationMs;
  return Math.ceil((nextLineMs - props.progress) / 1000);
});

const silenceClass = cva(
  "flex h-9 w-max origin-left items-center gap-2 py-2 transition-all duration-500 ease-in-out",
  {
    variants: {
      active: {
        true: "animate-scale-pulse",
        false: "scale-0 blur-md",
      },
      complete: {
        true: "scale-125",
      },
    },
  },
);

const silenceDotClass = cva("size-4 shrink-0 rounded-full transition-all duration-500", {
  variants: {
    active: {
      true: "scale-105 bg-inverted",
      false: "bg-[var(--inactive-color,#fff3)]",
    },
  },
});
</script>
