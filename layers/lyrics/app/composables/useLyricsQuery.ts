import { AppleMusicError } from "@opfelmusig/lib";

function createLyricsQuery(enabled: () => boolean) {
  const queueStore = useQueueStore();
  const client = useClient();
  const currentSong = computed(() => queueStore.current?.entry);

  return useAmQuery({
    key: () => ["songs", "syllable-lyrics", currentSong.value?.id ?? null],
    staleTime: Infinity,
    gcTime: ms("3h"),
    enabled: () => !!currentSong.value && enabled(),
    async query() {
      if (!currentSong.value) return;

      try {
        const catalogId =
          currentSong.value.type === "songs"
            ? currentSong.value.id
            : currentSong.value.extras.catalogId;
        if (!catalogId) return;

        const response = await client.catalog.songs.getRelationship(catalogId, "syllable-lyrics", {
          scopes: { "syllable-lyrics": { extend: ["ttmlLocalizations"] } },
        });

        const attributes = response.data[0]?.attributes;
        const ttml = attributes?.ttmlLocalizations || attributes?.ttml;
        return ttml ? parseAppleMusicLyricsTtml(ttml) : undefined;
      } catch (cause) {
        if (cause instanceof AppleMusicError && cause.status === 404) return;
        throw cause;
      }
    },
  });
}

const immersiveLyricsKey: InjectionKey<{
  query: ReturnType<typeof createLyricsQuery>;
  mode: ComputedRef<ImmersiveLyricsStyle>;
}> = Symbol("immersive-lyrics");

export function provideImmersiveLyrics() {
  const settingsStore = useSettingsStore();
  const style = useImmersiveLyricsStyle();
  const enabled = () => settingsStore.immersive.lyrics;
  const query = createLyricsQuery(enabled);
  const timed = computed<boolean>((previous) => {
    if (!enabled()) return false;
    if (query.isPending.value) return previous ?? false;
    return !!query.data.value && query.data.value.timing !== "none";
  });
  const mode = computed(() => (timed.value ? style.value : "classic"));

  provide(immersiveLyricsKey, { query, mode });
  return mode;
}

export function useLyricsQuery() {
  return inject(immersiveLyricsKey, null)?.query ?? createLyricsQuery(() => true);
}

const classic = computed(() => "classic" as const);

export function useLyricsMode() {
  return inject(immersiveLyricsKey, null)?.mode ?? classic;
}
