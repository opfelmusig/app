<template>
  <div aria-hidden="true" class="scene" :class="{ paused: !playback.playing }">
    <svg v-once class="stars" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
      <circle
        v-for="n in 580"
        :key="n"
        :cx="random(n) * 1200"
        :cy="random(n + 600) * 800"
        :r="0.35 + random(n + 1200) ** 6 * 1.45"
        :opacity="0.3 + random(n + 1800) * 0.7"
      />
    </svg>
    <div class="meteor" />
    <div class="planet">
      <AMMediaEditorialVideo
        :key="queue.current?.id"
        :editorial-video="queue.current?.entry.attributes.editorialVideo"
        variant="square"
        quality="highest"
        :paused="!settings.immersive.isOpen || reducedMotion === 'reduce'"
        class="cover"
      >
        <template #fallback>
          <AMArtworkImage v-if="artwork?.url" :artwork :width="1024" alt="" />
        </template>
      </AMMediaEditorialVideo>
    </div>
  </div>
</template>

<script setup lang="ts">
const playback = usePlaybackStore();
const settings = useSettingsStore();
const queue = useQueueStore();
const reducedMotion = usePreferredReducedMotion();
const artwork = computed(() => queue.nowPlaying?.attributes.artwork);

function random(seed: number) {
  const value = Math.sin(seed * 91.733) * 43758.5453;
  return value - Math.floor(value);
}
</script>

<style scoped>
.scene {
  position: absolute;
  inset: 0;
  z-index: 21;
  overflow: hidden;
  container-type: size;
  color: var(--scene-light);
  animation: reveal 500ms ease-out;
  background:
    radial-gradient(
      ellipse at 15% 30%,
      color-mix(in srgb, var(--scene-tone) 20%, transparent),
      transparent 42%
    ),
    radial-gradient(
      ellipse at 92% 76%,
      color-mix(in srgb, var(--scene-shift) 18%, transparent),
      transparent 48%
    ),
    color-mix(in srgb, var(--scene-night) 33%, #010207);
}
.stars {
  position: absolute;
  inset: -10%;
  width: 120%;
  height: 120%;
  fill: white;
  animation: drift 85s linear infinite alternate;
}
.planet {
  position: absolute;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 50%;
  width: min(38cqw, 54cqh);
  left: 0;
  top: 0;
  translate: -16% -14%;
  background:
    radial-gradient(circle at 34% 31%, #03040a 44%, transparent 74%),
    linear-gradient(140deg, #020207 58%, var(--scene-tone));
  border-bottom: 1px solid var(--scene-tone);
}
.cover {
  opacity: 0.88;
  mask-image: radial-gradient(circle at 57% 52%, black 22%, #000c 44%, transparent 68%);
}
.planet::after {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 69% 66%, transparent 20%, #03040a66 56%, #03040ae6 80%);
}
.meteor {
  position: absolute;
  top: 7%;
  right: 7%;
  width: 14cqw;
  height: 2px;
  background: linear-gradient(to right, white, transparent);
  rotate: -27deg;
  opacity: 0;
  animation: streak 11s 1s infinite;
}
@keyframes drift {
  to {
    transform: scale(1.2) rotate(5deg);
  }
}
@keyframes streak {
  4% {
    opacity: 1;
  }
  12%,
  100% {
    opacity: 0;
    transform: translateX(-56cqw);
  }
}

@keyframes reveal {
  from {
    opacity: 0;
  }
}
.paused * {
  animation-play-state: paused;
}
@media (prefers-reduced-motion: reduce) {
  .scene,
  .scene * {
    animation: none;
  }
}
</style>
