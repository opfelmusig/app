<template>
  <component
    :is="immersive ? 'button' : 'div'"
    :type="immersive ? 'button' : undefined"
    :class="
      immersive
        ? ['phrase', mode, { focused, active, response, instrumental: item.type === 'silence' }]
        : classicClass
    "
    :aria-label="item.type === 'silence' ? 'Instrumental' : undefined"
    :aria-current="focused || undefined"
    @click="emit('seek', item.startMs)"
  >
    <template v-if="item.type === 'line'">
      <LyricsTimingLineItem
        v-for="(row, index) in rows"
        :key="row.type"
        :line="item.line"
        :row
        :class="{ slanted: immersive && response && index === 0 }"
        :progress
        :show-progress="active || focused"
      />
    </template>
    <LyricsTimingTimedSilence v-else :silence="item" :progress :class="{ dots: immersive }" />
  </component>
</template>

<script lang="ts" setup>
const props = defineProps<{
  focused?: boolean;
  item: LyricsTimelineItem;
  progress: number;
  metadata: LyricMetadata;
}>();

const emit = defineEmits<{ seek: [time: number] }>();
const mode = useLyricsMode();
const immersive = computed(() => mode.value !== "classic");
const settingsStore = useSettingsStore();

const active = computed(
  () => props.progress >= props.item.startMs && props.progress <= props.item.endMs,
);
const response = computed(
  () =>
    props.item.type === "line" && props.item.line.agentIds?.some((id) => /^(v2|voice2)$/i.test(id)),
);

const classicClass = computed(() => {
  if (props.item.type === "silence") return "w-fit";
  const lineTimed = props.item.line.type === "timed-line";
  return cn(
    "flex w-full cursor-pointer flex-col gap-1 transition-all hover:blur-none",
    lineTimed ? "duration-300 hover:text-highlighted" : "duration-500 hover:text-toned",
    active.value ? "scale-100" : "scale-90 blur-[1px]",
    lineTimed && active.value && "text-highlighted",
    response.value ? "origin-right text-right" : "origin-left",
  );
});

const rows = computed(() => {
  if (props.item.type !== "line") return [];
  const { line } = props.item;
  const rows: (typeof line | LyricVariant)[] = [line];
  if (!line.key) return rows;

  const transliteration = props.metadata.transliterationsByLine[line.key]?.[0];
  const translation = props.metadata.translationsByLine[line.key]?.[0];
  if (transliteration && settingsStore.lyrics.showTransliteration) rows.push(transliteration);
  if (translation && settingsStore.lyrics.showTranslation) rows.push(translation);
  return rows;
});
</script>

<style scoped>
.phrase {
  position: relative;
  display: block;
  width: 100%;
  cursor: pointer;
  color: white;
  font-weight: 700;
  text-align: center;
  text-wrap: balance;
  overflow-wrap: anywhere;
  letter-spacing: -0.045em;
  line-height: 1.15;
  opacity: 0.43;
  transition:
    transform 660ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 420ms ease;
}

.response {
  --accent: color-mix(in oklab, var(--scene-shift) 46%, white);
}

.slanted {
  transform: skewX(-14deg);
}

.phrase:focus {
  outline: none;
}

.phrase:is(.focused, .active) {
  opacity: 1;
  transform: none;
}

.starfall {
  color: var(--scene-tone);
  font-family: "Arial Black", Inter, sans-serif;
  font-weight: 900;
  line-height: 1.22;
  letter-spacing: -0.025em;
  opacity: 0.4;
}

.starfall:is(.active, .focused) {
  color: var(--accent);
}

.drive {
  color: var(--accent);
  font-family: Impact, "Arial Black", Inter, sans-serif;
  font-weight: 400;
  line-height: 1.08;
  text-transform: uppercase;
  letter-spacing: 0.018em;
  transform: skewX(-10deg) rotate(-5deg) scale(0.84);
  transition:
    opacity 220ms,
    transform 480ms cubic-bezier(0.18, 1.18, 0.24, 1);
}

.drive:is(.focused, .active) {
  transform: skewX(-10deg) rotate(-5deg);
  filter: drop-shadow(0.025em 0.05em 0 var(--scene-night))
    drop-shadow(0.035em 0.04em 0 var(--scene-shift)) drop-shadow(0 0.08em 0.15em #000a);
}

.kinetic {
  font-family: Impact, "Arial Black", Inter, sans-serif;
  font-weight: 400;
  text-transform: uppercase;
  text-align: start;
  letter-spacing: 0.005em;
  word-spacing: 0.045em;
  line-height: 1.18;
  transform-origin: left;
  transform: skewX(-6deg) scale(0.78);
  opacity: 0.27;
  transition:
    transform 360ms cubic-bezier(0.2, 1.35, 0.32, 1),
    opacity 260ms;
}

.kinetic:not(.active, .focused) {
  color: transparent;
  -webkit-text-stroke: 1px white;
}

.kinetic:is(.active, .focused) {
  transform: skewX(-6deg);
  filter: drop-shadow(0.045em 0.045em 0 #171424);
}

.vinyl {
  --paper: color-mix(in oklab, var(--accent) 26%, white);
  --unplayed: color-mix(in oklab, var(--accent) 69%, var(--scene-night));
  color: var(--accent);
  opacity: 0.32;
  font-family: Georgia, "Times New Roman", serif;
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.04em;
  text-align: start;
  transform-origin: left center;
  transform: translateX(-2.5cqw) rotate(var(--tilt, -4deg));
  transition:
    transform 520ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 360ms ease;
}

.vinyl:is(.focused, .active) {
  color: var(--paper);
}

.vinyl .variant {
  opacity: 0.84;
  letter-spacing: 0;
  line-height: 1.35;
}

@container (width < 700px) {
  .vinyl {
    text-align: center;
    transform-origin: center;
    transform: translateY(0.12em);
  }
  .vinyl .dots {
    margin-inline: auto;
  }
}

.variant {
  margin-top: 0.5em;
  font-size: max(1rem, 0.46em);
  font-weight: 500;
  line-height: 1.25;
  letter-spacing: -0.015em;
  opacity: 0.74;
  text-transform: none;
  font-family: Inter, sans-serif;
  font-style: normal;
  -webkit-text-stroke: 0;
}

:is(.kinetic, .drive) .variant {
  color: white;
}

.instrumental {
  height: 1.2em;
}

.dots {
  --ui-bg-inverted: var(--accent);
  pointer-events: none;
  gap: 0.2em;
}

.kinetic .dots {
  --ui-bg-inverted: var(--ink);
}

:is(.starfall, .drive) .dots {
  margin-inline: auto;
  transform-origin: center;
}

.dots :deep(span) {
  width: clamp(0.6rem, 0.3em, 1.65rem);
  height: auto;
  aspect-ratio: 1;
}

@media (prefers-reduced-motion: reduce) {
  .phrase,
  .dots,
  .dots :deep(span) {
    animation: none !important;
    transform: none !important;
    rotate: none;
    transition: none;
  }
}
</style>
