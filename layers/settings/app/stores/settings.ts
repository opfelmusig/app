type SidebarSectionConfig = { collapsed?: boolean; show: boolean };
type SidebarSections = {
  library: { collapsed?: boolean };
  pins: SidebarSectionConfig;
  playlists: SidebarSectionConfig;
};

export type SettingsPage =
  | "appearance"
  | "playback"
  | "shortcuts"
  | "account"
  | "data"
  | "application";

export const useSettingsStore = defineStore(
  "opfelmusig:settings-store:v2",
  () => {
    const isOpen = ref(false);
    const commandPaletteOpen = ref(false);
    const page = ref<SettingsPage>("appearance");

    const language = ref<string | undefined>();

    const panel = reactive({
      isOpen: false,
      page: "queue" as "queue" | "lyrics",
    });

    const immersive = reactive({
      isOpen: false,
      enhanced: true,
      keepExpanded: false,
      lyrics: false,
      lyricsStyle: "classic" as ImmersiveLyricsStyle,
      queue: false,
    });

    const sidebarSections = reactive<SidebarSections>({
      library: {},
      pins: { show: true },
      playlists: { show: true },
    });

    const sidebarFolders = reactive({
      rememberOpen: true,
      openIds: [] as string[],
    });

    watch(
      () => sidebarFolders.rememberOpen,
      (remember) => {
        if (!remember) sidebarFolders.openIds = [];
      },
    );

    const player = reactive({
      animatedArtwork: true,
      activityReporting: true,
      miniplayerLayout: "default" as MiniplayerLayout,
      showRemainingTime: false,
    });

    const playback = reactive({
      normalization: true,
      equalizer: {
        enabled: false,
        gains: Array<number>(10).fill(0),
      },
    });

    const lyrics = reactive({
      showTransliteration: false,
      showTranslation: false,
    });

    const system = reactive({
      minimizeToTray: true,
      hideTitlebarControls: false,
      automaticUpdateChecks: true,
      debugMode: false,
    });

    const integrations = reactive({
      discordRichPresence: false,
    });

    return {
      isOpen,
      commandPaletteOpen,
      page,
      language,
      sidebarSections,
      sidebarFolders,
      system,
      integrations,
      player,
      playback,
      lyrics,
      panel,
      immersive,
    };
  },
  {
    persist: {
      omit: ["isOpen", "commandPaletteOpen", "immersive.isOpen"],
    },
  },
);
