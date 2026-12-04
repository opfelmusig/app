export const usePlaylistRecentsStore = defineStore(
  "opfelmusig:recent-playlist-destinations",
  () => {
    const playlistIds = ref<string[]>([]);

    function record(playlistId: string) {
      playlistIds.value = [
        playlistId,
        ...playlistIds.value.filter((id) => id !== playlistId),
      ].slice(0, 3);
    }

    function clear() {
      playlistIds.value = [];
    }

    return { playlistIds, record, clear };
  },
  { persist: true },
);
