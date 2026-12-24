import type { ResourceFilters } from "#layers/amdata/app/lib/controls/filters";

export default function filterResources<T extends AmSong | AmAlbum>(
  resources: T[],
  filters: ResourceFilters,
): T[] {
  const selectedRatings = filters.personalRating.map(Number);

  return resources.filter((resource) => {
    if (
      filters.inLibrary &&
      resource.type !== "library-songs" &&
      resource.type !== "library-albums" &&
      !resource.extras.libraryId
    )
      return false;

    if (filters.isUploaded) {
      if (resource.type !== "library-songs" && resource.type !== "library-albums") return false;
      if (resource.extras.catalogId) return false;
    }

    if (
      filters.availability.length > 0 &&
      (resource.type === "songs" || resource.type === "library-songs")
    ) {
      const availability = resource.attributes.playParams ? "available" : "unavailable";
      if (!filters.availability.includes(availability)) return false;
    }

    const rating = resource.attributes.personalRating ?? 0;
    if (selectedRatings.length > 0 && !selectedRatings.includes(rating)) return false;

    const contentRating = resource.attributes.contentRating ?? "clean";
    if (filters.contentRating.length > 0 && !filters.contentRating.includes(contentRating))
      return false;

    return true;
  });
}
