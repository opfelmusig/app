<template>
  <span
    v-if="mode !== 'classic'"
    :data-mode="mode"
    :class="{
      backing: node.role === 'x-bg',
      lit: showProgress,
      hit: showProgress && nodeActive && progress < node.endMs,
    }"
    :style="showProgress ? { '--edge': edge } : undefined"
    >{{ node.text }}</span
  >
  <span
    v-else
    :class="
      cn(
        'relative inline-block transition-all duration-1000',
        nodeActive && !finished ? '-translate-y-1' : 'translate-y-0',
        node.role === 'x-bg' && 'text-lg opacity-50',
      )
    "
  >
    <span ref="text" class="z-0 whitespace-nowrap">
      {{ node.text }}
    </span>
    <span
      class="absolute inset-0 z-20 overflow-hidden whitespace-nowrap text-highlighted transition-opacity duration-500"
      :class="
        cn(
          !finished ? 'opacity-100' : 'opacity-0',
          nodeDirectActive && 'mask-r-from-[calc(100%-8px)] mask-r-to-101%',
        )
      "
      :style="{ width: `${nodeProgress * 100}%` }"
      >{{ node.text }}</span
    >
    <span
      v-if="!finished && specialNode && !isVariant"
      class="absolute inset-0 z-10 transform-gpu overflow-hidden whitespace-nowrap text-highlighted/60 blur-sm will-change-[filter]"
      :class="cn(nodeProgress < 1 ? 'opacity-100' : 'opacity-0 duration-1000')"
      :style="{ width: `${nodeProgress * 100}%` }"
      >{{ node.text }}</span
    >
  </span>
</template>

<script lang="ts" setup>
const props = defineProps<{
  node: LyricTimedTextNode;
  progress: number;
  finished: boolean;
  showProgress?: boolean;
  isVariant: boolean;
}>();

const mode = useLyricsMode();
const nodeActive = computed(() => props.progress >= props.node.startMs);
const nodeDirectActive = computed(() => nodeActive.value && props.progress <= props.node.endMs);
const nodeDuration = computed(() => props.node.endMs - props.node.startMs);
const nodeProgress = computed(() => {
  if (props.progress >= props.node.endMs) return 1;
  if (props.progress <= props.node.startMs) return 0;
  return (props.progress - props.node.startMs) / nodeDuration.value;
});

const edge = computed(() => {
  if (nodeProgress.value <= 0) return "-0.6em";
  if (nodeProgress.value >= 1) return "calc(100% + 0.7em)";
  return nodeProgress.value * 100 + "%";
});

const textNode = useTemplateRef("text");

const specialNode = computed(() => {
  if (!textNode.value) return;

  const length = textNode.value.getBoundingClientRect().width;

  return nodeDuration.value / length > 20 && length > 15;
});
</script>

<style scoped>
.backing {
  font-size: 0.7em;
  opacity: 0.72;
}

.lit {
  position: relative;
  background-clip: text;
  color: transparent;
}

[data-mode="starfall"].lit {
  background-image: linear-gradient(
    var(--direction, to right),
    var(--accent) calc(var(--edge) - 0.12em),
    var(--scene-tone) calc(var(--edge) + 0.12em)
  );
}

[data-mode="kinetic"].lit {
  bottom: 0;
  transition: bottom 75ms ease-out;
  background-image: linear-gradient(
    var(--direction, to right),
    var(--ink) var(--edge),
    white var(--edge)
  );
}

[data-mode="kinetic"].hit {
  bottom: 0.12em;
  transition-duration: 40ms;
  color: #151222;
  background: var(--ink);
  box-shadow: 0.03em 0.03em 0 #151222;
}

.lit:dir(rtl) {
  --direction: to left;
}

@media (prefers-reduced-motion: reduce) {
  [data-mode="kinetic"].lit {
    bottom: 0;
    transition: none;
  }
}
</style>
