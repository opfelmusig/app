<template>
  <PageWrapper>
    <header class="flex flex-wrap items-center gap-2 p-4">
      <OMButtonPlay :disabled="!hasPlayableSongs" @click="play()" />
      <OMButtonSecondary
        icon="lucide:shuffle"
        :disabled="!hasPlayableSongs"
        @click="play(0, true)"
      />
      <OMButtonSeparator />
      <AMControlsSorting
        v-model="sortBy"
        v-model:direction="direction"
        :items="librarySongSorting"
        :active="sortChanged"
        @reset="resetSorting"
      />
      <AMControlsFilters :active="changed" @reset="resetFilters">
        <AMControlsFiltersItem v-model="selectedRatings" label="Rating" :items="ratingFilter" />
        <AMControlsFiltersItem
          v-model="selectedContentRatings"
          label="Content rating"
          :items="contentRatingFilter"
        />
        <AMControlsFiltersItem
          v-model="selectedAvailability"
          label="Availability"
          :items="availabilityFilter"
        />
        <AMControlsFiltersSection label="Type">
          <UCheckbox v-model="isUploaded" label="Uploaded" />
        </AMControlsFiltersSection>
      </AMControlsFilters>
      <AMControlsColumns v-model="columns" :items="songColumns" />
      <UInput
        ref="search-input"
        v-model="search"
        fixed
        variant="soft"
        color="neutral"
        icon="lucide:search"
        placeholder="Search..."
        class="max-w-full shrink-0"
        :ui="{ base: 'h-9 min-w-0 rounded-xl text-sm' }"
      />
    </header>
    <AMSongsWrapper :columns>
      <AMSongsStatus
        :is-pending="songsPending"
        :error="songsError"
        :total="songs?.length"
        :songs="displayedSongs"
      >
        <AMSongs :songs="displayedSongs" virtualize @play="play" />
      </AMSongsStatus>
    </AMSongsWrapper>
    <AMFooter>
      <span>
        <AMFooterCount :count="displayedSongs?.length" singular="song" />,
        <span>
          {{ tracksDuration(displayedSongs) }}
        </span>
      </span>
    </AMFooter>
  </PageWrapper>
</template>

<script lang="ts" setup>
import { defaultSongColumns, songColumns } from "#layers/amdata/app/lib/controls/columns";
import {
  availabilityFilter,
  contentRatingFilter,
  ratingFilter,
} from "#layers/amdata/app/lib/controls/filters";
import { songSearchKeys } from "#layers/amdata/app/lib/controls/search";
import { librarySongSorting } from "#layers/amdata/app/lib/controls/sorting";

const { data: songs, isPending: songsPending, error: songsError } = useLibrarySongs();

const { columns } = useColumns<SongColumns>("songs", defaultSongColumns);

const {
  sortBy,
  direction,
  sortChanged,
  reset: resetSorting,
} = useSorting<SongSort>("songs", "default");

const {
  filters,
  selectedRatings,
  selectedContentRatings,
  selectedAvailability,
  isUploaded,
  changed,
  reset: resetFilters,
} = useFilters();

const search = ref("");
usePageSearch();

const searchedSongs = useSearch(songs, search, songSearchKeys);

const displayedSongs = computed(() => {
  const filteredSongs = filterResources(searchedSongs.value, filters.value);

  if (search.value.trim()) return filteredSongs;

  return sortSongs(filteredSongs, sortBy.value, direction.value);
});

const hasPlayableSongs = computed(() =>
  displayedSongs.value.some((song) => song.attributes.playParams),
);
const queueStore = useQueueStore();

function play(index: number = 0, shuffle: boolean = false) {
  if (!hasPlayableSongs.value) return;

  queueStore.playContext(
    {
      index,
      tracks: displayedSongs.value,
      context: { type: "generic", name: "Library songs", link: "/resources/library-songs" },
    },
    shuffle,
  );
}
</script>
