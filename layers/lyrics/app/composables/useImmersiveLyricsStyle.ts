export function useImmersiveLyricsStyle() {
  const settingsStore = useSettingsStore();

  return computed({
    get: () => {
      const style = settingsStore.immersive.lyricsStyle;
      return immersiveLyricsStyles.some(({ value }) => value === style) ? style : "classic";
    },
    set: (value: ImmersiveLyricsStyle) => {
      settingsStore.immersive.lyricsStyle = value;
    },
  });
}
