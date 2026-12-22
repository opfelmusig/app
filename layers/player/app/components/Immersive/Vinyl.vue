<template>
  <div class="turntable" aria-hidden="true">
    <div class="deck">
      <div class="record">
        <div class="label" :class="{ playing: playback.playing }">
          <AMArtworkImage v-if="artwork?.url" :key="artwork.url" :artwork :width="768" alt="" />
        </div>
        <div class="spindle" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const playback = usePlaybackStore();
const queue = useQueueStore();
const artwork = computed(() => queue.nowPlaying?.attributes.artwork);
</script>

<style scoped>
.turntable {
  position: absolute;
  inset: 0;
  container-type: size;
  overflow: hidden;
  background:
    radial-gradient(
      ellipse at 8% 10%,
      color-mix(in oklab, var(--scene-light) 58%, transparent),
      transparent 53%
    ),
    radial-gradient(
      ellipse at 25% 90%,
      color-mix(in oklab, var(--scene-shift) 45%, transparent),
      transparent 54%
    ),
    linear-gradient(120deg, var(--scene-tone), var(--scene-night) 58%, #09090b);
}

.deck {
  position: absolute;
  width: min(54cqw, 105cqh);
  aspect-ratio: 1;
  top: 50%;
  right: 59%;
  translate: 0 -50%;
}

.turntable::before {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(105deg, transparent 27%, #0003 50%, #0005);
}

.record {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background:
    repeating-radial-gradient(
      circle closest-side,
      #0007 0 0.6px,
      #ffffff0d 1.2px,
      transparent 2.4px 3px
    ),
    repeating-radial-gradient(
      circle closest-side,
      transparent 0 8%,
      #0007 8.1% 8.5%,
      #fff1 8.6% 8.8%
    ),
    conic-gradient(
      from 16deg,
      #060608,
      #222227 7%,
      #111115 9%,
      #45454a 13%,
      #151519 17%,
      #08080a 26%,
      #19191e 40%,
      #060608 50%,
      #1e1e22 57%,
      #101014 59%,
      #59595f 63%,
      #141419 69%,
      #09090c 79%,
      #1d1d21 91%,
      #060608
    );
  border: 3px solid #101013;
  box-shadow:
    inset 0 0 0 1px #ffffff45,
    inset 0 0 0 6px #0c0c0e,
    0 0 0 1px #fff5,
    0 1cqh 1.4cqh #0009,
    1cqw 3cqh 7cqh #0009;
}

.record::before,
.label,
.spindle {
  position: absolute;
  border-radius: 50%;
}

.record::before {
  content: "";
  inset: 28%;
  background: #07070a99;
  box-shadow:
    0 0 0 1px #ffffff24,
    0 0 0 0.7cqw #06060870;
}

.label {
  inset: 32%;
  overflow: hidden;
  background: linear-gradient(
    150deg,
    var(--scene-light),
    var(--scene-tone) 55%,
    var(--scene-shift)
  );
  box-shadow:
    0 0 0 2px #000,
    0 0 0 3px #fff3;
  animation: spin 22s linear infinite paused;
}

.label.playing {
  animation-play-state: running;
}

.spindle {
  inset: 48.7%;
  background: linear-gradient(135deg, white, #79797d 40%, #d4d4d8 55%, #343437);
  box-shadow:
    0 0 0 2px #111,
    0 2px 4px #000a;
}

@keyframes spin {
  to {
    transform: rotate(1turn);
  }
}

@container (width < 700px) {
  .turntable::before {
    background: linear-gradient(transparent, #000a 46%);
  }
  .deck {
    width: min(82cqw, 46cqh);
    top: 10%;
    right: 50%;
    translate: 50% -50%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .label {
    animation: none;
  }
}
</style>
