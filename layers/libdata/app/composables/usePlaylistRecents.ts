export const usePlaylistRecents = createSharedComposable(() => {
  const recents = usePlaylistRecentsStore();
  const { profile } = useAuth();
  const playlists = useLibraryPlaylists();
  const mutations = useMutations();
  const toast = useToast();

  const recentPlaylists = computed(() =>
    recents.playlistIds.flatMap((id) => {
      const playlist = playlists.data.value?.find((playlist) => playlist.id === id);
      return playlist?.extras.canEdit ? [playlist] : [];
    }),
  );

  async function addSong(song: AmSong, playlistId: string) {
    const signedInProfile = profile.value;
    await mutations.addPlaylistTracks(playlistId, [{ id: song.id, type: song.type }]);

    if (!signedInProfile || profile.value !== signedInProfile) return false;
    recents.record(playlistId);
    return true;
  }

  const { mutate: quickAdd, isLoading: isQuickAdding } = useMutation({
    mutation: ({ song, playlist }: { song: AmSong; playlist: AmLibraryPlaylist }) =>
      addSong(song, playlist.id),
    onSuccess: (recorded, { playlist }) => {
      if (recorded)
        toast.add({ title: `Added to “${playlist.attributes.name}”`, color: "success" });
    },
  });

  return { playlists, recentPlaylists, addSong, quickAdd, isQuickAdding };
});
