# Catalog and homepage behavior

## Release status

`src/lib/catalog/release-status.ts` classifies only valid ISO calendar dates.
Dates after the current UTC calendar day are `upcoming`; dates within the
inclusive 180-day window are `recently-released`; older dates are `released`.
Missing or invalid dates remain `unknown` and are not presented as upcoming.
This classification does not imply that a title is available to stream.

The curated release overrides in `src/lib/catalog/release-metadata.ts` record
the country used to select each date:

| Title                     | TMDB                                                                       | Date       | Country |
| ------------------------- | -------------------------------------------------------------------------- | ---------- | ------- |
| Spider-Man: Brand New Day | [969681](https://www.themoviedb.org/movie/969681-spider-man-brand-new-day) | 2026-07-31 | MN      |
| The Odyssey               | [1368337](https://www.themoviedb.org/movie/1368337-the-odyssey)            | 2026-07-17 | MN      |
| Avengers: Doomsday        | [1003596](https://www.themoviedb.org/movie/1003596-avengers-doomsday)      | 2026-12-18 | US      |

These are curated metadata values, not the result of an automatic API refresh.
No streaming availability or matching playable source is inferred from a
release date.

## Homepage

The homepage keeps one dominant hero with ten catalog titles. The first three
are the curated Spider-Man, Odyssey, and Avengers entries; the remaining
places are selected from catalog movie categories by their stored rating.
Navigation arrows, indicators, keyboard arrows, touch swipes, a six-second
rotation, and pause-on-hover/focus are provided. Automatic rotation stops when
the user requests reduced motion.

Catalog rows are limited to eight initial cards and link to a collection or
catalog route. TV rows require an explicit K-drama/Western category and series
metadata (`mediaType`, multiple episodes, or seasons); unrelated movie records
are not reclassified as series. Poster cards use the VXNTA fallback artwork
when their image is absent or fails to load.

## Verification boundaries

Catalog dates and browser UI behavior are covered by unit and browser tests.
There is no scheduled metadata-refresh integration in this change, and the
remaining catalog has not been independently reverified title by title.
Playback, subtitles, and SceneChain synchronization still require a playable,
authorized source and matching subtitle assets for the specific title/edition.
