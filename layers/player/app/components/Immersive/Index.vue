<template>
  <div
    class="immersive fixed inset-0 z-100 flex size-full shrink-0 flex-col overflow-hidden bg-default select-none"
  >
    <ImmersiveHeader />

    <div
      class="pointer-events-none absolute inset-0 overflow-hidden transition-[padding,mask-image]"
      :style="{ maskImage }"
      :class="{
        'pr-100': settingsStore.immersive.queue && mode !== 'vinyl',
        'pr-104': settingsStore.immersive.queue && mode === 'vinyl',
      }"
    >
      <div class="relative size-full overflow-hidden" :class="mode">
        <ImmersiveLyricsScene v-if="mode === 'starfall' || mode === 'drive'" :key="mode" />
        <ImmersiveVinyl v-else-if="mode === 'vinyl'" />
        <template v-else>
          <ImmersiveMesh v-if="settingsStore.immersive.enhanced" />
          <ImmersiveArtwork class="artwork" />
        </template>
      </div>
    </div>

    <div class="flex min-h-0 flex-1">
      <div class="relative flex h-full min-w-0 flex-1 flex-col items-center justify-between">
        <div
          class="z-40 flex h-full max-w-full overflow-hidden"
          :class="[mode === 'classic' ? 'w-120' : 'w-full', { 'pb-12': mode !== 'starfall' }]"
        >
          <Transition
            enter-active-class="transition-opacity"
            enter-from-class="opacity-0"
            leave-active-class="transition-opacity"
            leave-to-class="opacity-0"
          >
            <div v-if="settingsStore.immersive.lyrics" class="flex size-full overflow-hidden">
              <Lyrics />
            </div>
          </Transition>
        </div>

        <div class="pointer-events-none absolute z-50 flex size-full items-end justify-center p-2">
          <ImmersivePlayer />
        </div>
      </div>

      <ImmersiveSidebar />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { isNavigationFailure, NavigationFailureType } from "vue-router";

const settingsStore = useSettingsStore();
const mode = provideImmersiveLyrics();

const removeAfterEach = useRouter().afterEach((_to, _from, failure) => {
  if (!failure || isNavigationFailure(failure, NavigationFailureType.duplicated)) {
    settingsStore.immersive.isOpen = false;
  }
});
onBeforeUnmount(removeAfterEach);

const stops = Array.from({ length: 15 }, (_, i) => {
  const t = i / 14;
  const position = 3 * (1 - t) ** 2 * t * 0.42 + 3 * (1 - t) * t ** 2 * 0.58 + t ** 3;
  const opacity = 1 - 0.5 * (3 * (1 - t) * t ** 2 + t ** 3);
  const offset = 100 * (1 - position);

  return `rgb(0 0 0 / ${opacity.toFixed(5)}) calc(100% - ${offset.toFixed(5)}px)`;
});

const maskImage = `linear-gradient(to top, black 0%, ${stops.join(", ")})`;
</script>

<style scoped>
.immersive {
  --scene-tone: #aaa;
  --scene-light: #f5f5f5;
  --scene-night: #101010;
  --scene-shift: #888;
  --ink: #ccc;
  --poster-tint: #5555;
}

.immersive.has-palette {
  --art-hue: color-mix(
    in oklab,
    var(--vibrant, transparent) 76%,
    var(--light-vibrant, transparent)
  );
  --scene-tone: oklch(from color-mix(in oklab, var(--art-hue) 96%, #ffba51) 75% 0.18 h / 1);
  --scene-light: oklch(from var(--scene-tone) 90% 0.11 h);
  --scene-night: oklch(from var(--scene-tone) 15% 0.055 h);
  --scene-shift: oklch(from var(--scene-tone) 65% 0.23 calc(h + 65));
  --ink: color-mix(in oklab, var(--light-vibrant, transparent) 28%, #eeff59);
  --poster-tint: color-mix(in srgb, var(--vibrant, transparent) 35%, #d9336055);
}

.kinetic .artwork {
  filter: brightness(0.7);
}

.kinetic::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 21;
  animation: reveal 480ms ease-out;
  background:
    radial-gradient(#100d1988 1.4px, transparent 1.5px) 0 0 / 7px 7px,
    linear-gradient(112deg, #120e1cdb 18%, #120e1c59 67%, transparent 67.1%),
    linear-gradient(112deg, transparent 68%, #171321 68.1% 69%, transparent 69.1%),
    var(--poster-tint);
}

@keyframes reveal {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  div::after {
    animation: none !important;
  }
}
</style>
