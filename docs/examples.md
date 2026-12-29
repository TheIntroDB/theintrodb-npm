## Navigation

- [Getting Started](getting-started.md)
- [Usage Examples](examples.md)
- [Functions](functions.md)
- [Types](types.md)
- [Errors And Validation](errors.md)
- [Migrating v3 To v4](migration-v3-to-v4.md)

# Usage Examples

## Public Movie Lookup

```ts
import { createIntroDbClient } from 'theintrodb';

const client = createIntroDbClient();

const media = await client.getMedia({
  tvdbId: 169,
});
```

## Public Movie Lookup With Video Duration

Providing `durationMs` is optional but very highly recommended. It helps the API select the closest matching release version (theatrical, extended cut, etc.).

```ts
const media = await client.getMedia({
  tvdbId: 169,
  durationMs: 7_200_000,
});
```

## Public TV Episode Lookup

```ts
const media = await client.getMedia({
  tvdbId: 71663,
  season: 1,
  episode: 1,
});
```

## Narrowing The Response Union

`getMedia()` returns one of three shapes. Check `kind` before reading segment arrays.

```ts
const result = await client.getMedia({ tvdbId: 71663, season: 1, episode: 1 });

if (result.kind === 'media') {
  for (const segment of result.intro) {
    console.log(segment.startMs, segment.endMs);
  }
}
```

## Listing Release Versions

Pass `listVersions: true` to inspect the release versions (duration clusters) the media has submissions for.

```ts
const result = await client.getMedia({
  tvdbId: 169,
  listVersions: true,
});

if (result.kind === 'versions') {
  console.log(result.versions);
  // [{ durationMs: 7200000, averageDurationMs: 7195000, submissionCount: 14 }]
}
```

## Naming The Release You Are Playing

`forceDuration: true` says "serve the release whose runtime I named, or nothing". Without it, a duration the media has nothing for falls back to the closest version inside the release-group window, then to the most popular version — which is how a player that knows exactly which cut it is running ends up with another cut's timestamps.

```ts
import { createIntroDbClient, TheIntroDbApiError } from 'theintrodb';

const client = createIntroDbClient();

try {
  const media = await client.getMedia({
    tvdbId: 169,
    durationMs: 7_200_000,
    forceDuration: true,
  });
} catch (error) {
  if (error instanceof TheIntroDbApiError && error.code === 'no_submissions') {
    // The release is real and the media has nothing accepted for it yet.
    // The message names the runtime: "no submissions for this media at 7200000 ms"
  }
}
```

It requires `durationMs` and is refused with `listVersions`; the package raises `TheIntroDbValidationError` for both without spending a request. `durationMs: 0` names the release whose runtime is unknown, which `listVersions` reports as its own version.

## Requesting Segment Detail

`details: true` adds `confidence` and `submissionCount` to each segment.

```ts
const result = await client.getMedia({
  tvdbId: 71663,
  season: 1,
  episode: 1,
  details: true,
});

if (result.kind === 'media') {
  console.log(result.groupDurationMs, result.intro[0]?.confidence);
}
```

## IMDB-Addressed Lookup

```ts
const media = await client.getMedia({
  imdbId: 'tt0111161',
});
```

Prefer `tvdbId` whenever possible. `tmdbId` and `imdbId` are resolved server-side and are slower.

## Anime-Addressed Lookup

An anime is addressed by exactly one of `anilistId`, `anidbId` or `malId`, which replaces the TVDB-space ids. `episode` is the number within that anime, and the anime id mapping supplies the season, the episode order and the TVDB episode record.

```ts
const episode = await client.getMedia({
  anilistId: 21,
  episode: 1,
});
```

An anime film is the same call with no `episode`:

```ts
const film = await client.getMedia({ malId: 199 });
```

The body is the ordinary TVDB body, so `episode.tvdbId`, `episode.season` and `episode.episode` are the coordinates the id resolved to. `animapRelease` names the id mapping release behind that resolution:

```ts
if (episode.kind === 'media') {
  // Key on the id space, the id and the episode: `anilist:21` alone would let
  // episode 1 and episode 2 of the same anime share one cached coordinate.
  await cacheCoordinates('anilist:21:episode:1', {
    tvdbId: episode.tvdbId,
    season: episode.season,
    episode: episode.episode,
    animapRelease: episode.animapRelease,
  });
}
```

Store those coordinates and use `tvdbId` on later lookups: the mapping only needs consulting once per media. Sending a `season`, a `mapping` or a `tvdbEpisodeId` beside an anime id is refused, because the mapping already states all three.

Refusals worth handling by `code`:

| code | meaning | retry |
| --- | --- | --- |
| `anime_not_mapped` | the id or that episode is not in the mapping release | after a newer release |
| `anime_mapping_unavailable` | the mapping is still loading | shortly, yes |
| `anime_episode_unmapped` | the mapping states that episode is nowhere on TVDB | no |
| `anime_mapping_default_only` | placed only by an anime-lists default, not served | no |
| `anime_id_ambiguous` | the id names several entries, or the episode lands on several TVDB episodes | no |
| `anime_episode_combined` | the episode is several TVDB episodes at once (double-length) | no |

Submitting or mapping works the same way, with `episode` limited to a single number:

```ts
await client.submitMediaTimestamp(
  {
    anilistId: 21,
    type: 'tv',
    episode: 1,
    segment: 'intro',
    startSec: 8,
    endSec: 114,
  },
  { apiKey }
);

await client.mapSubmission({ malId: 199, type: 'movie' }, { apiKey });
```

## Reading In A Different Episode Order

If your `season`/`episode` numbers come from the DVD order, say so and the API converts them into the stored `default` order.

```ts
const media = await client.getMedia({
  tvdbId: 71663,
  mapping: 'dvd',
  season: 1,
  episode: 1,
});
```

## Read With A Current User API Key

```ts
const media = await client.getMedia(
  {
    tvdbId: 169,
  },
  {
    apiKey: currentUserApiKey,
  }
);
```

This can include the current user's pending submissions in the weighted result.

## Intro Submission In Seconds

```ts
const submissionResult = await client.submitMediaTimestamp(
  {
    tvdbId: 169,
    type: 'movie',
    segment: 'intro',
    videoDurationMs: 7_200_000,
    startSec: 30,
    endSec: 90,
  },
  {
    apiKey: currentUserApiKey,
  }
);

const { ok, submissions } = submissionResult;
```

## Credits Submission In Seconds With Null End

```ts
const submissionResult = await client.submitMediaTimestamp(
  {
    tvdbId: 71663,
    type: 'tv',
    season: 1,
    episode: 1,
    segment: 'credits',
    videoDurationMs: 2_760_000,
    startSec: 2400,
    endSec: null,
  },
  {
    apiKey: currentUserApiKey,
  }
);
```

## Intro Submission In Milliseconds

```ts
const submissionResult = await client.submitMediaTimestamp(
  {
    tvdbId: 169,
    type: 'movie',
    segment: 'intro',
    videoDurationMs: 7_200_000,
    startMs: 30000,
    endMs: 90000,
  },
  {
    apiKey: currentUserApiKey,
  }
);
```

## Submitting Across A Range Of Episodes

A TV `season`/`episode` may be a list or range. The API writes one submission per pair.

```ts
const submissionResult = await client.submitMediaTimestamp(
  {
    tvdbId: 71663,
    type: 'tv',
    season: '1',
    episode: '1-3',
    segment: 'recap',
    startMs: 25000,
    endMs: 134000,
  },
  {
    apiKey: currentUserApiKey,
  }
);
```

## Previewing Where A Submission Will Land

`mapSubmission()` resolves without storing anything.

```ts
const resolved = await client.mapSubmission(
  {
    tvdbId: 71663,
    type: 'tv',
    mapping: 'dvd',
    season: '1',
    episode: '1',
  },
  {
    apiKey: currentUserApiKey,
  }
);

console.log(resolved.season, resolved.episode, resolved.tvdbEpisodeId);
```

## Standalone Functions Instead Of A Client

```ts
import { getMedia, mapSubmission, submitMediaTimestamp } from 'theintrodb';

const media = await getMedia(
  { tvdbId: 169, durationMs: 7_200_000 },
  { logger: console }
);

await submitMediaTimestamp(
  {
    tvdbId: 169,
    type: 'movie',
    segment: 'intro',
    videoDurationMs: 7_200_000,
    startSec: 0,
    endSec: 90,
  },
  {
    apiKey: currentUserApiKey,
  }
);

await mapSubmission(
  { tvdbId: 71663, type: 'tv', season: '1', episode: '1' },
  { apiKey: currentUserApiKey }
);
```
