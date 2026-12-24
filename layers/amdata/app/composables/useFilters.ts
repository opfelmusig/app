import type { ContentRating } from "@opfelmusig/lib/types";

import type {
  FilterRating,
  ResourceFilters,
  SongAvailability,
} from "#layers/amdata/app/lib/controls/filters";

export default function useFilters() {
  const selectedRatings = ref<FilterRating[]>([]);
  const selectedContentRatings = ref<ContentRating[]>([]);
  const selectedAvailability = ref<SongAvailability[]>([]);
  const inLibrary = ref(false);
  const isUploaded = ref(false);

  const changed = computed(
    () =>
      selectedRatings.value.length > 0 ||
      selectedContentRatings.value.length > 0 ||
      selectedAvailability.value.length > 0 ||
      inLibrary.value ||
      isUploaded.value,
  );

  function reset() {
    selectedRatings.value = [];
    selectedContentRatings.value = [];
    selectedAvailability.value = [];
    inLibrary.value = false;
    isUploaded.value = false;
  }

  const filters = computed<ResourceFilters>(() => ({
    personalRating: selectedRatings.value,
    contentRating: selectedContentRatings.value,
    availability: selectedAvailability.value,
    inLibrary: inLibrary.value,
    isUploaded: isUploaded.value,
  }));

  return {
    filters,
    selectedRatings,
    selectedContentRatings,
    selectedAvailability,
    inLibrary,
    isUploaded,
    changed,
    reset,
  };
}
