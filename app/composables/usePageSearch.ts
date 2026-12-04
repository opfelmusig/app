export function usePageSearch() {
  const searchInput = useTemplateRef<{ inputRef: HTMLInputElement | null }>("search-input");

  useKeybind({
    keys: ["ctrl-cmd+f"],
    run: () => searchInput.value?.inputRef?.focus(),
    config: {
      prevent: true,
      ignoreRepeat: true,
      when: () => !!searchInput.value?.inputRef,
      meta: { group: "Navigation", name: "Focus page search" },
    },
  });
}
