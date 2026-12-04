import type { QueryCache, UseQueryEntry } from "@pinia/colada";
import { toValue } from "vue";

export async function invalidateAndRefetchQueries(
  queryCache: QueryCache,
  entries: Iterable<UseQueryEntry>,
) {
  const refetches = [];

  for (const entry of new Set(entries)) {
    queryCache.invalidate(entry);
    if (entry.active && toValue(entry.options?.enabled)) {
      refetches.push(queryCache.fetch(entry));
    }
  }

  const results = await Promise.allSettled(refetches);
  const errors = results
    .filter((result) => result.status === "rejected")
    .map((result) => result.reason);

  if (errors.length) {
    throw new AggregateError(errors, "Could not refetch invalidated queries");
  }
}
