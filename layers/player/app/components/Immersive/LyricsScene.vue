<template>
  <div aria-hidden="true" class="scene" :class="[mode, { paused: !playback.playing }]">
    <template v-if="mode === 'starfall'">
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
    </template>
    <div class="orb" :class="[mode === 'starfall' ? 'planet' : 'sun', { illustrated: coverReady }]">
      <AMArtworkImage
        v-if="artwork?.url"
        :key="artwork.url"
        :artwork
        :width="1024"
        class="cover"
        alt=""
        @load="coverReady = true"
      />
    </div>
    <template v-if="mode === 'drive'">
      <div v-for="layer in 2" :key="layer" class="skyline" :class="{ distant: layer === 1 }">
        <div v-for="n in 48" :key="n" :style="{ height: 14 + random(n * layer) * 86 + '%' }" />
      </div>
      <div class="road" />
    </template>
  </div>
</template>

<script setup lang="ts">
const mode = useLyricsMode();
const playback = usePlaybackStore();
const queue = useQueueStore();
const artwork = computed(() => queue.nowPlaying?.attributes.artwork);
const coverReady = ref(false);

watch(
  () => artwork.value?.url,
  () => {
    coverReady.value = false;
  },
);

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
  background: var(--scene-night);
  animation: reveal 500ms ease-out;
}
.starfall {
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
.orb {
  position: absolute;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 50%;
}
.cover {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 700ms ease;
}
.planet {
  width: min(38cqw, 54cqh);
  left: 0;
  top: 0;
  translate: -16% -14%;
  background:
    radial-gradient(circle at 34% 31%, #03040a 44%, transparent 74%),
    linear-gradient(140deg, #020207 58%, var(--scene-tone));
  border-bottom: 1px solid var(--scene-tone);
}
.planet.illustrated .cover {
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

.drive {
  background:
    radial-gradient(
      circle at 50% 44%,
      color-mix(in srgb, var(--scene-tone) 65%, transparent),
      transparent 37%
    ),
    linear-gradient(
      var(--scene-night),
      color-mix(in oklab, var(--scene-shift) 48%, var(--scene-night)) 42%,
      var(--scene-tone) 66%
    );
}
.sun {
  width: min(58cqw, 58cqh);
  left: 50%;
  translate: -50%;
  bottom: 34%;
  background: linear-gradient(
    white,
    var(--scene-light) 15%,
    var(--scene-tone) 55%,
    var(--scene-shift)
  );
  mask-image:
    linear-gradient(black 38%, transparent 38%),
    repeating-linear-gradient(black 0 5%, transparent 5.2% 6.5%);
}
.sun.illustrated .cover {
  opacity: 0.84;
  mask-image: linear-gradient(black 36%, #0009 64%, transparent 93%);
}
.skyline {
  position: absolute;
  inset: 35% -2% 34%;
  display: flex;
  align-items: end;
}
.skyline.distant {
  opacity: 0.46;
  bottom: 34%;
  top: 30%;
  transform: translateX(1%);
}
.skyline > div {
  flex: 1;
  background:
    repeating-linear-gradient(to bottom, transparent 0 2px, var(--scene-night) 2px 9px),
    repeating-linear-gradient(to right, var(--scene-night) 0 5px, var(--scene-tone) 5px 7px);
  border: 4px solid var(--scene-night);
  border-bottom: 0;
}
.skyline > div:nth-child(n + 12):nth-child(-n + 37) {
  transform: scaleY(0.32);
  transform-origin: bottom;
}
.skyline > div:nth-child(3n) {
  background: var(--scene-night);
}
.road {
  position: absolute;
  inset: 66% 0 0;
  background: linear-gradient(var(--scene-light), var(--scene-night) 10%, #03020c);
  perspective: 24cqh;
  perspective-origin: center top;
  overflow: hidden;
}
.road::before {
  content: "";
  position: absolute;
  inset: -75% -100% -45%;
  background:
    linear-gradient(to right, var(--scene-tone) 2px, transparent 2px) center / 8cqh 100%,
    linear-gradient(var(--scene-tone) 2px, transparent 2px) center / 100% 6cqh;
  transform: rotateX(68deg);
  opacity: 0.68;
  animation: highway 700ms linear infinite;
}
@keyframes highway {
  to {
    transform: rotateX(68deg) translateY(6cqh);
  }
}

@keyframes reveal {
  from {
    opacity: 0;
  }
}
.paused *,
.paused .road::before {
  animation-play-state: paused;
}
@media (prefers-reduced-motion: reduce) {
  .scene,
  .scene *,
  .road::before {
    animation: none;
    transition: none;
  }
}
</style>
