<template>
  <span
    :dir="mode === 'classic' ? undefined : 'auto'"
    :lang="row.lang ?? undefined"
    :data-mode="mode"
    :class="mode === 'classic' ? classicClass : ['text', { variant }]"
  >
    <template v-if="inline">
      <template v-for="(node, index) in nodes" :key="index">
        <span v-if="node.startMs === null || !node.text.trim()">{{ node.text }}</span>
        <LyricsTimingInlineNode
          v-else
          :node
          :progress="progress < line.startMs ? -Infinity : progress"
          :finished="progress > line.endMs"
          :show-progress
          :is-variant="variant"
        />
      </template>
    </template>
    <span v-else class="line" :class="{ sung }">{{ text }}</span>
  </span>
</template>

<script lang="ts" setup>
const props = defineProps<{
  line: LyricLineTimedLine | LyricInlineTimedLine;
  row: LyricLineTimedLine | LyricInlineTimedLine | LyricVariant;
  progress: number;
  showProgress?: boolean;
}>();

const mode = useLyricsMode();
const variant = computed(
  () => props.row.type === "translation" || props.row.type === "transliteration",
);
const inline = computed(
  () => props.line.type === "timed-inline" && props.row.nodes.some((node) => node.startMs !== null),
);
const nodes = computed(() => {
  const { line, row } = props;
  if (row.type !== "transliteration") return row.nodes;

  const lastWord = line.nodes.findLast((node) => node.endMs !== null && node.text.trim());
  const endMs = Math.min(line.endMs, lastWord?.endMs ?? line.endMs);
  return row.nodes.map((node) =>
    node.endMs !== null && node.endMs > endMs
      ? { ...node, startMs: Math.min(node.startMs, endMs), endMs }
      : node,
  );
});
const sung = computed(() => {
  if (mode.value === "starfall" && props.row.type === "translation") return false;
  return props.showProgress && props.progress >= props.line.startMs;
});
const text = computed(() => props.row.nodes.map((node) => node.text).join(""));
const classicClass = computed(() =>
  cn(
    "inline-block w-full",
    variant.value && "text-xl opacity-50",
    props.line.type === "timed-inline" && "transition-colors duration-1000",
  ),
);
</script>

<style scoped>
.text {
  display: block;
}

.line {
  transition:
    color 150ms ease-out,
    opacity 150ms ease-out;
}

[data-mode="starfall"] .line {
  color: var(--scene-tone);
}

[data-mode="starfall"] .line.sung {
  color: var(--accent);
}

[data-mode="kinetic"] .line.sung {
  color: var(--ink);
}

@media (prefers-reduced-motion: reduce) {
  .line {
    transition: none;
  }
}
</style>
