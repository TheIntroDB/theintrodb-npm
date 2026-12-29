<img align="right" width="88" src="https://raw.githubusercontent.com/TheIntroDB/.github/main/integrations/npm.png" alt="npm">

[![npm](https://img.shields.io/npm/v/theintrodb?style=flat-square&logo=npm&logoColor=4ade80&label=npm&labelColor=0d0d0d&color=038939)](https://www.npmjs.com/package/theintrodb)
[![Downloads](https://img.shields.io/npm/dt/theintrodb?style=flat-square&logo=npm&logoColor=4ade80&label=Downloads&labelColor=0d0d0d&color=038939)](https://www.npmjs.com/package/theintrodb)
[![License](https://img.shields.io/github/license/TheIntroDB/theintrodb-npm?style=flat-square&logo=gnu&logoColor=4ade80&label=License&labelColor=0d0d0d&color=038939)](https://github.com/TheIntroDB/theintrodb-npm/blob/main/LICENSE)

[![Stars](https://img.shields.io/github/stars/TheIntroDB/theintrodb-npm?style=flat-square&logo=github&logoColor=4ade80&label=Stars&labelColor=0d0d0d&color=038939)](https://github.com/TheIntroDB/theintrodb-npm/stargazers)
[![Issues](https://img.shields.io/github/issues/TheIntroDB/theintrodb-npm?style=flat-square&logo=github&logoColor=4ade80&label=Issues&labelColor=0d0d0d&color=038939)](https://github.com/TheIntroDB/theintrodb-npm/issues)
[![Last commit](https://img.shields.io/github/last-commit/TheIntroDB/theintrodb-npm?style=flat-square&logo=git&logoColor=4ade80&label=Last%20commit&labelColor=0d0d0d&color=038939)](https://github.com/TheIntroDB/theintrodb-npm/commits)
[![Discord](https://img.shields.io/discord/1457550295742812307?style=flat-square&logo=discord&logoColor=4ade80&label=Discord&labelColor=0d0d0d&color=038939)](https://discord.com/channels/1457550295742812307/1457550298255200380)

### TheIntroDB – NPM Package

---

Typed TypeScript client package for the TheIntroDB API (v4).

Detailed documentation can be found at: https://theintrodb.github.io/theintrodb-npm/

## Install

```bash
npm install theintrodb
```

## Setting Up With An AI Coding Agent

If you are using an AI coding agent (Claude Code, opencode, Codex, Cursor,
Copilot, etc.), the package bundles version-matched agent docs. Paste the
following prompt and let the agent handle the setup:

> Install `theintrodb` in this project with `pnpm add theintrodb` (do not use
> `pnpm install theintrodb`). Then read `node_modules/theintrodb/AGENTS.md` and
> `node_modules/theintrodb/docs/getting-started.md` and set up a typed
> TheIntroDB client in this codebase according to those docs.

The bundled `AGENTS.md` and `docs/` folder always match the installed version,
so the agent never works from stale or generic knowledge. Types are declared in
`node_modules/theintrodb/lib/index.d.ts` and
`node_modules/theintrodb/lib/types.d.ts`.

## Features

- Centralized request, parsing, and validation logic
- Runtime validation of request payloads and API responses
- `GET /media` works without auth and can optionally use a current user API key
- `POST /submit` and `POST /map` require the current user's API key so requests act on that account
- TVDB-primary identity: address a media with `tvdbId` (preferred), `tmdbId` or `imdbId`
- Anime support: address a media with exactly one of `anilistId`, `anidbId` or `malId` instead, and the API resolves it into TVDB coordinates for you
- Episode-order `mapping` support (`default`, `official`, `dvd`, `alternate`, `absolute`, `regional`, plus Jellyfin aliases)
- Normalized timestamp handling keeps `null` end times as "end of media" and converts `null` starts to `0`
- Reusable client or standalone function usage
- Optional logging hooks for auth-sensitive request flows
- Jest-based unit coverage for transport, parsing, and edge cases

## Example Usage

```ts
import { createIntroDbClient } from 'theintrodb';

const client = createIntroDbClient({
  // Optional: pass a logger if you want TIDB request/auth messages.
  // `console` is fine for quick debugging; omit this entirely if you do not want logs.
  logger: console,
});

// Public movie lookup: no API key required. TVDB is the identity.
const publicMedia = await client.getMedia({
  tvdbId: 169,
});

// Public TV lookup: include `season` and `episode` for a specific episode.
const publicEpisodeMedia = await client.getMedia({
  tvdbId: 71663,
  season: 1,
  episode: 1,
});

// Anime lookup: an AniList, AniDB or MyAnimeList id replaces the TVDB-space ids.
// `episode` is the number within that anime; omit it to address an anime film.
const animeEpisode = await client.getMedia({
  anilistId: 21,
  episode: 1,
});

if (animeEpisode.kind === 'media') {
  console.log(animeEpisode.tvdbId, animeEpisode.season, animeEpisode.episode);
  // The id mapping release the answer was resolved from, from X-Animap-Release.
  console.log(animeEpisode.animapRelease);
}

// `getMedia()` returns a discriminated union; narrow it with `kind`.
if (publicEpisodeMedia.kind === 'media') {
  console.log(publicEpisodeMedia.intro[0]?.startMs);
}

// Optional current-user API key:
// this can include that user's still-pending submissions in the response.
const mediaWithMyPendingSubmissions = await client.getMedia(
  {
    tvdbId: 169,
  },
  {
    apiKey: currentUserApiKey,
  }
);

// Submissions always require the current user's API key.
// The key should belong to the end user so the submission is attached to their account.
const submission = await client.submitMediaTimestamp(
  {
    tvdbId: 169,
    type: 'movie',
    segment: 'intro',
    startSec: 0,
    endSec: 90,
  },
  {
    apiKey: currentUserApiKey,
  }
);

// Preview where a submission would land before storing it.
const mapping = await client.mapSubmission(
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
```

## Auth Model

- `getMedia()` does not require authentication
- `getMedia()` optionally accepts the current user's API key; when provided, the API may include that user's pending submissions in the weighted result
- `submitMediaTimestamp()` and `mapSubmission()` always require the current user's API key
- Do not ship a shared application API key; this package is designed for end-user keys

## API Notes

### Identity

- TVDB is the identity in v4: prefer `tvdbId`
- `tmdbId` and `imdbId` are accepted as alternate ways to address a media and are resolved server-side (slower)
- Provide at least one identity per request; the API resolves them in the priority order `tvdbId` -> `tmdbId` -> `imdbId`

### Anime

- An anime is addressed by exactly one of `anilistId`, `anidbId` or `malId`
- That space is an alternative to `tvdbId`/`tmdbId`/`imdbId`, never a companion: an anime id beside a TVDB-space id, or two anime ids at once, is a `400`
- The id resolves through the anime id mapping into TVDB `official` order, so `episode` is the number within that entry and needs no `season`
- `season`, `mapping` and `tvdbEpisodeId` are refused beside an anime id: the mapping supplies the season and the order, and the id is what is being resolved
- An anime id with no `episode` addresses the entry's film; a series entry without one is a `400`
- `getMedia()` answers with the ordinary TVDB body: `tvdbId` always, plus `season`/`episode` when the answer is about one TVDB episode. An anime film is a `movie` with neither, and an episode-list answer carries `episodes` instead. Anime-addressed answers also carry `animapRelease`, the mapping release taken from the `X-Animap-Release` header
- Errors are codes worth branching on: `anime_mapping_unavailable` is retryable shortly, `anime_not_mapped` only after a newer mapping release, `anime_episode_unmapped` and `anime_mapping_default_only` not at all, and `anime_id_ambiguous`/`anime_episode_combined` mean the id or episode does not pick one TVDB episode
- Cache the resolved `tvdbId`/`season`/`episode` and keep using them, so the mapping is only consulted once per media
- `submitMediaTimestamp()` and `mapSubmission()` accept the same ids, with `episode` limited to a single number

### Get Media Timestamps

- Returns one of three shapes, discriminated by `kind`:
  - `'media'`: the grouped skip timestamps (`MediaRecord`)
  - `'versions'`: the release-version list, when `listVersions: true`
  - `'episodes'`: a per-episode submission-count fallback
- Use `tvdbId` for movies
- Use `tvdbId`, `season`, and `episode` for TV episodes
- `mapping` states the episode order your `season`/`episode` are given in; omitted means `default`
- `durationMs` selects the release version closest to that runtime, falling back to the most popular one when nothing is close
- `forceDuration: true` serves only the release `durationMs` names (within ten seconds) and answers `404 no_submissions` naming the runtime instead of falling back; it requires `durationMs` and is refused with `listVersions`
- `details: true` adds `confidence`/`submissionCount` per segment and `groupDurationMs` to the body
- Segment arrays are omitted by the API when no submissions exist for that segment type
- Segment arrays can contain multiple entries for the same segment type (for example, some episodes have multiple recaps); this is expected and should be handled by using all available segments

### Submit Timestamps

- Submit one segment at a time to `submitMediaTimestamp()`
- Use either `startSec`/`endSec` or `startMs`/`endMs`, never both
- `intro` and `recap` allow `null` starts
- `credits` and `preview` allow `null` ends, which mean "to the end of media"
- For TV, `season`/`episode` may be a single value or a list/range string (`'1,2'`, `'1-3'`, `'1,3-4,6'`)

## Timestamp Semantics

- `intro` and `recap`: `null` or `0` start values are normalized to `0`
- `credits` and `preview`: `null` end values remain `null`
- Normalized responses include `startsAtBeginning` and `endsAtMediaEnd` flags

## How The API Returns Times

TheIntroDB returns media timestamps from `GET /media` in arrays of objects shaped like:

```json
{
  "start_ms": 30000,
  "end_ms": 90000
}
```

Important details:

- The API returns response times in milliseconds, using the raw fields `start_ms` and `end_ms`
- Each segment type such as `intro`, `recap`, `credits`, and `preview` is returned as an array
- A segment array may contain multiple entries for the same segment type; this is not an error
- `start_ms: null` means the segment starts at the beginning of the media
- `end_ms: null` means the segment continues to the end of the media
- A segment array may be omitted entirely if no submissions exist for that segment type

This package normalizes those raw values into:

- `startMs`
- `endMs`
- `durationMs`
- `startsAtBeginning`
- `endsAtMediaEnd`

Example raw API response fragment:

```json
{
  "tvdb_id": 169,
  "type": "movie",
  "intro": [
    {
      "start_ms": null,
      "end_ms": 90000
    }
  ],
  "credits": [
    {
      "start_ms": 1800000,
      "end_ms": null
    }
  ]
}
```

Normalized package result:

```ts
{
  kind: 'media',
  tvdbId: 169,
  type: 'movie',
  groupDurationMs: null,
  intro: [
    {
      startMs: 0,
      endMs: 90000,
      durationMs: 90000,
      startsAtBeginning: true,
      endsAtMediaEnd: false,
    },
  ],
  credits: [
    {
      startMs: 1800000,
      endMs: null,
      durationMs: null,
      startsAtBeginning: false,
      endsAtMediaEnd: true,
    },
  ],
}
```

For submissions, the API accepts either:

- `startSec` and `endSec` in seconds with decimal precision
- `startMs` and `endMs` in integer milliseconds

The package converts second-based inputs into millisecond request values before sending them to TheIntroDB.

## Submission Example

```ts
await client.submitMediaTimestamp(
  {
    tvdbId: 71663,
    type: 'tv',
    season: 1,
    episode: 1,
    segment: 'credits',
    startSec: 5400,
    endSec: null,
  },
  {
    apiKey: currentUserApiKey,
  }
);
```

## Important

- User API keys are optional for reads and required for submissions and mapping
- When a user supplies their API key to `getMedia()`, they can see pending submissions tied to their own account
- This package validates payloads locally before making requests and validates JSON responses after receiving them

## Build

```bash
npm run build
npm test
```

## License

**MIT License** (`MIT`) — see [LICENSE](LICENSE) for the full text. Every source file carries `SPDX-License-Identifier: MIT`.

---

--

<p align="center">
  <a href="https://theintrodb.org"><img src="https://raw.githubusercontent.com/TheIntroDB/theintrodb-assets/main/badge.png" alt="TheIntroDB" width="44" height="44"></a>
  <br><br>
  <sub><b>TheIntroDB</b> · community-submitted intro, recap, credits and preview timestamps for your media server<br>
  <a href="https://theintrodb.org">theintrodb.org</a> · <a href="https://github.com/TheIntroDB">GitHub</a> · <a href="https://discord.com/channels/1457550295742812307/1457550298255200380">Discord</a></sub>
</p>
