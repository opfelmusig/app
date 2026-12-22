<template>
  <div
    ref="scroller"
    :style="immersive ? undefined : style"
    class="relative scrollbar-hide flex size-full min-h-0 flex-col overflow-hidden overflow-y-auto select-none"
    :class="
      immersive
        ? ['stage', mode, { browsing: autoscrollPaused }]
        : 'gap-6 p-4 text-4xl font-semibold text-white/40'
    "
  >
    <div
      v-for="item in items"
      :key="item.key"
      :ref="(el) => setLineRef(item.key, el)"
      v-memo="[
        item,
        itemProgress(item),
        lyrics.metadata,
        immersive && item.key === scrollTargetKey,
      ]"
    >
      <LyricsTimingTimedItems
        :item="item"
        :focused="immersive && item.key === scrollTargetKey"
        :progress="itemProgress(item)"
        :metadata="lyrics.metadata"
        @seek="seek"
      />
    </div>
    <div ref="songwriters" class="flex w-full flex-col gap-4" :class="{ 'text-center': immersive }">
      <div
        :ref="(el) => setLineRef('end', el)"
        :class="
          immersive
            ? 'mx-auto h-px w-24 bg-white/20'
            : 'bg-highlighted/60 min-h-px w-full rounded-full'
        "
      />
      <LyricsFooter :songwriters="lyrics.metadata.songwriters" />
    </div>
    <div
      v-if="!immersive"
      :style="{ minHeight: `${Math.max(0, containerHeight - 64 - songwritersHeight)}px` }"
    />
  </div>
</template>

<script lang="ts" setup>
const props = defineProps<{
  lyrics: AppleMusicLyricsLineDocument | AppleMusicLyricsTimedDocument;
  progress: number;
}>();

const emit = defineEmits<{
  (e: "seek", time: number | null): void;
}>();

const mode = useLyricsMode();
const immersive = computed(() => mode.value !== "classic");
const seek = (time: number | null) => {
  emit("seek", time);
  if (immersive.value && autoscrollPaused.value) {
    if (resumeTimer) clearTimeout(resumeTimer);
    autoscrollPaused.value = false;
    nextTick(() => scrollToTarget());
  }
};

const settingsStore = useSettingsStore();
const reducedMotion = usePreferredReducedMotion();
const items = usePreparedLyrics(() => props.lyrics);

const itemProgress = (item: LyricsTimelineItem) =>
  Math.max(item.startMs - 1, Math.min(props.progress, item.endMs + 1));

const containerEl = useTemplateRef("scroller");
const songwritersEl = useTemplateRef("songwriters");
const { height: containerHeight } = useElementSize(containerEl, undefined, { box: "border-box" });
const { height: songwritersHeight } = useElementSize(songwritersEl);
const lineRefs = new Map<string, HTMLElement>();

const setLineRef = (key: string, el: Element | ComponentPublicInstance | null) => {
  if (el instanceof HTMLElement) lineRefs.set(key, el);
  else lineRefs.delete(key);
};

const PADDING = 24;
const SCROLL_DURATION_MS = 400;
const scrollDuration = {
  classic: SCROLL_DURATION_MS,
  starfall: 0,
  drive: 440,
  kinetic: 320,
  vinyl: 520,
};
const SCROLL_STAGGER_MS = 40;
const SCROLL_STAGGER_DECAY = 0.8;
const USER_IDLE_MS = 5000;

const crawlCues = computed(() => {
  const cues = items.value
    .filter((item, i, all) => item.startMs !== all[i - 1]?.startMs)
    .map(({ key, startMs }) => ({ key, startMs }));
  const last = items.value.at(-1);
  if (last && props.lyrics.metadata.songwriters.length && last.endMs > last.startMs) {
    cues.push({ key: "end", startMs: last.endMs });
  }
  return cues;
});

const scrollTargetKey = computed(() => {
  const progress = Math.max(0, props.progress);

  if (mode.value === "starfall") {
    const cue = crawlCues.value.findLast((item) => item.startMs <= progress);
    return (cue ?? crawlCues.value[0])?.key ?? null;
  }

  const active = items.value.find((item) => progress >= item.startMs && progress <= item.endMs);

  if (active) return active.key;

  const next = items.value.find((item) => item.startMs > progress);

  if (next) return next.key;

  const lastItem = items.value.at(-1);

  if (lastItem && progress > lastItem.endMs) {
    if (immersive.value && !props.lyrics.metadata.songwriters.length) return lastItem.key;
    return "end";
  }

  return null;
});

const autoscrollPaused = ref(false);
let resumeTimer: ReturnType<typeof setTimeout> | null = null;
const scrollAnimations = new Set<Animation>();
let scrollFrame: number | null = null;
let hasScrolled = false;

const stopScroll = () => {
  if (scrollFrame !== null) cancelAnimationFrame(scrollFrame);
  scrollFrame = null;
  const container = containerEl.value;
  const effect = scrollAnimations.values().next().value?.effect;
  const anchor =
    effect instanceof KeyframeEffect && effect.target instanceof HTMLElement ? effect.target : null;
  const anchorTop = anchor?.getBoundingClientRect().top;

  for (const animation of scrollAnimations) animation.cancel();
  scrollAnimations.clear();

  if (container) {
    const offset =
      anchor && anchorTop !== undefined ? anchor.getBoundingClientRect().top - anchorTop : 0;
    container.scrollTo({ top: container.scrollTop + offset, behavior: "instant" });
  }
};

const pauseAutoscroll = () => {
  autoscrollPaused.value = true;
  stopScroll();

  if (resumeTimer) clearTimeout(resumeTimer);

  resumeTimer = setTimeout(() => {
    autoscrollPaused.value = false;
    resumeTimer = null;
    scrollToTarget();
  }, USER_IDLE_MS);
};

const getScrollTargetTop = (container: HTMLElement, key: string) => {
  const el = lineRefs.get(key);
  if (!el) return null;

  const space = container.clientHeight - el.offsetHeight;
  let inset = PADDING;
  if (immersive.value) inset = Math.max(0, space / 2);
  if (mode.value === "starfall") inset += container.clientHeight * 0.3;
  return Math.min(
    Math.max(0, el.offsetTop - inset),
    Math.max(0, container.scrollHeight - container.clientHeight),
  );
};

function sharedSpeed(a: number, b: number) {
  return a > 0 && b > 0 ? (2 * a * b) / (a + b) : 0;
}

function measureCrawl(container: HTMLElement, key: string, top: number) {
  const cues = crawlCues.value;
  const index = cues.findIndex((cue) => cue.key === key);
  const current = cues[index];
  const next = cues[index + 1];
  if (!current || !next) return;

  const duration = next.startMs - current.startMs;
  const end = getScrollTargetTop(container, next.key) ?? top;
  const distance = end - top;
  if (duration <= 0 || distance <= 0) return;

  const previous = cues[index - 1];
  const following = cues[index + 2];
  const before = previous
    ? (top - (getScrollTargetTop(container, previous.key) ?? top)) /
      (current.startMs - previous.startMs)
    : 0;
  const after = following
    ? ((getScrollTargetTop(container, following.key) ?? end) - end) /
      (following.startMs - next.startMs)
    : 0;
  const speed = distance / duration;
  const entry = sharedSpeed(before, speed) * duration;
  const exit = sharedSpeed(speed, after) * duration;

  return (progress: number) => {
    const t = Math.max(0, Math.min(1, (progress - current.startMs) / duration));
    const u = 1 - t;
    return top + distance * t * t * (3 - 2 * t) + t * u * (u * entry - t * exit);
  };
}

let crawl: ReturnType<typeof measureCrawl>;
function updateCrawl() {
  const container = containerEl.value;
  if (!crawl || !container || autoscrollPaused.value) return;
  const top = crawl(props.progress);
  const pixel = Math.round(top);
  container.scrollTop = pixel;
  container.style.transform = `var(--projection) translateY(${pixel - top}px)`;
}

if (mode.value === "starfall") watch(() => props.progress, updateCrawl, { flush: "post" });

const scrollToTarget = (behavior: "smooth" | "instant" = "smooth") => {
  const container = containerEl.value;
  const key = scrollTargetKey.value;
  if (!container || !key || autoscrollPaused.value) return;

  const targetTop = getScrollTargetTop(container, key);
  if (targetTop === null) return;

  if (mode.value === "starfall") {
    crawl = reducedMotion.value === "reduce" ? undefined : measureCrawl(container, key, targetTop);
    if (crawl) updateCrawl();
    else {
      container.style.removeProperty("transform");
      container.scrollTop = targetTop;
    }
    return;
  }

  if (
    behavior === "instant" ||
    !hasScrolled ||
    (immersive.value && reducedMotion.value === "reduce")
  ) {
    stopScroll();
    container.scrollTop = targetTop;
    hasScrolled = true;
    return;
  }
  const distance = targetTop - container.scrollTop;
  if (Math.abs(distance) < 1) return;

  if (distance < 0 || distance >= container.clientHeight) {
    stopScroll();
    const startTop = container.scrollTop;
    const startTime = performance.now();

    const update = (time: number) => {
      const progress = Math.min(1, (time - startTime) / SCROLL_DURATION_MS);
      const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - Math.pow(-2 * progress + 2, 3) / 2;
      container.scrollTop = startTop + (targetTop - startTop) * eased;

      if (progress < 1) scrollFrame = requestAnimationFrame(update);
      else scrollFrame = null;
    };

    scrollFrame = requestAnimationFrame(update);
    return;
  }

  const rows = Array.from(container.children)
    .filter((element): element is HTMLElement => element instanceof HTMLElement)
    .map((element) => ({ element, bounds: element.getBoundingClientRect() }));
  const viewport = container.getBoundingClientRect();

  stopScroll();
  container.scrollTop = targetTop;

  let delay = 0;
  let stagger = SCROLL_STAGGER_MS;
  for (const { element, bounds } of rows) {
    const target = element.getBoundingClientRect();
    const wasVisible = bounds.bottom > viewport.top && bounds.top < viewport.bottom;
    const isVisible = target.bottom > viewport.top && target.top < viewport.bottom;
    if (!wasVisible && !isVisible) continue;

    const animation = element.animate(
      [{ transform: `translateY(${bounds.top - target.top}px)` }, { transform: "translateY(0)" }],
      {
        duration: scrollDuration[mode.value],
        delay,
        easing: immersive.value
          ? "cubic-bezier(0.22, 1, 0.36, 1)"
          : "cubic-bezier(0.65, 0, 0.35, 1)",
        fill: "backwards",
      },
    );
    scrollAnimations.add(animation);
    animation.onfinish = () => scrollAnimations.delete(animation);
    if (!immersive.value) delay += stagger;
    stagger *= SCROLL_STAGGER_DECAY;
  }
};

watch(
  () => props.lyrics,
  () => {
    if (resumeTimer) clearTimeout(resumeTimer);
    resumeTimer = null;
    autoscrollPaused.value = false;
    hasScrolled = false;
    stopScroll();
  },
);

watch(
  [() => props.lyrics, scrollTargetKey],
  async () => {
    await nextTick();
    scrollToTarget();
  },
  { flush: "post", immediate: true },
);

watch(
  [() => settingsStore.lyrics.showTranslation, () => settingsStore.lyrics.showTransliteration],
  () => scrollToTarget("instant"),
  { flush: "post" },
);

watch(reducedMotion, () => scrollToTarget("instant"));
useResizeObserver(containerEl, () => scrollToTarget("instant"));

useEventListener(containerEl, "wheel", pauseAutoscroll, { passive: true });
useEventListener(containerEl, "touchstart", pauseAutoscroll, { passive: true });
useEventListener(containerEl, "touchmove", pauseAutoscroll, { passive: true });

onBeforeUnmount(() => {
  if (resumeTimer) clearTimeout(resumeTimer);
  stopScroll();
});

const { style } = useCustomScrollShadow(containerEl, {
  orientation: "vertical",
  sizeStart: "24px",
  sizeEnd: "80%",
  observeAttributes: false,
});
</script>

<style scoped>
.stage {
  --row-gap: clamp(1.75rem, 6cqh, 5rem);
  gap: var(--row-gap);
  padding-inline: max(6cqw, (100cqw - 72rem) / 2);
  font-size: clamp(1.5rem, min(5cqw, 8cqh), 5rem);
  mask-image: linear-gradient(transparent, black 28%, black 72%, transparent);
  overflow-anchor: none;
}

.stage::before,
.stage::after {
  content: "";
  flex: none;
  height: calc(50% - var(--row-gap));
}

.stage > div {
  flex: none;
}

.stage.starfall {
  position: absolute;
  top: -105cqh;
  height: 210cqh;
  --row-gap: 4.4cqh;
  padding-inline: 15cqw;
  transform-origin: 50% 80%;
  --projection: perspective(68cqh) rotateX(49deg);
  transform: var(--projection);
  mask-image: linear-gradient(transparent, black 38%);
  font-size: clamp(1.45rem, min(5.4cqw, 9cqh), 7rem);
}

.stage.starfall::before {
  height: 80%;
}

.stage.drive {
  --row-gap: 6cqh;
  padding-inline: 7cqw;
  font-size: clamp(1.9rem, min(8.2cqw, 12cqh), 10rem);
  mask-image: linear-gradient(transparent, black 18% 82%, transparent);
}

.stage.drive:not(.browsing) :deep(.phrase:not(.focused, .active)),
.stage.drive:not(.browsing):has([aria-current]) > div:last-child {
  opacity: 0;
  pointer-events: none;
}

.stage.kinetic {
  --row-gap: 8cqh;
  padding-inline: 8cqw;
  font-size: clamp(2rem, min(8cqw, 11cqh), 9rem);
  mask-image: linear-gradient(transparent, black 23%, black 77%, transparent);
}

.stage.vinyl {
  --row-gap: clamp(1.5rem, 5.6cqh, 4rem);
  padding-inline: 47cqw 5cqw;
  font-size: clamp(1.6rem, min(4.25cqw, 7.8cqh), 6rem);
  mask-image: linear-gradient(transparent, black 27% 73%, transparent);
}

.stage.vinyl > div:has([aria-current]) ~ div {
  --tilt: 4deg;
}

@container (width < 700px) {
  .stage.vinyl {
    margin-top: 30cqh;
    padding-inline: 7cqw;
    font-size: clamp(1.5rem, min(7.6cqw, 5.4cqh), 4rem);
  }
}
</style>
