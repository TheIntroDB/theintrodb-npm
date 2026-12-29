## Navigation

- [Getting Started](getting-started.md)
- [Usage Examples](examples.md)
- [Functions](functions.md)
- [Types](types.md)
- [Errors And Validation](errors.md)
- [Migrating v3 To v4](migration-v3-to-v4.md)

# Errors And Validation

## Error Classes

### TheIntroDbValidationError

Thrown when input validation fails before a request is sent.

Common cases:

- no media identity supplied (`tvdbId`, `tmdbId`, `imdbId`, `anilistId`, `anidbId` and `malId` all missing)
- an anime id beside a TVDB-space id, or more than one anime id at once
- `season`, `mapping` or `tvdbEpisodeId` sent beside an anime id
- a list or range `episode`, or a missing `episode`, on a TV submission addressed by an anime id
- missing `season` or `episode` for a TV request
- an unknown episode order in `mapping`
- invalid `durationMs` for `getMedia()` (must be a non-negative integer number of milliseconds)
- `forceDuration` without `durationMs`, or `forceDuration` beside `listVersions`
- mixed seconds and milliseconds in one submission
- invalid `videoDurationMs` for submissions (must be `0` or at least 5 minutes, and no more than 6 hours)
- using `videoDurationMs` with TV season/episode expressions (lists/ranges) instead of a single episode
- episode numbering sent for a movie
- missing current-user API key for `submitMediaTimestamp()` or `mapSubmission()`

### TheIntroDbResponseValidationError

Thrown when the server returns JSON that does not match the expected schema.

Common cases:

- missing required response fields
- wrong data types in returned JSON
- empty response body where JSON is expected

### TheIntroDbApiError

Thrown when the API responds with a non-2xx status.

Useful properties:

- `status`
- `details`
- `code`
- `body`
- `rateLimit`

## Error Codes

`code` is the machine-readable value the API documents, and it is what to branch on: the API treats renaming a code as a breaking change, while its `error` message may be reworded. `ERROR_CODES` lists the documented set; see [Types](types.md#error_codes).

Common codes:

- `no_submissions` (`404`): the media resolved and has nothing accepted yet. This is the "no data yet" state to key a client on.
- `episode_not_found` (`404`): the media resolved, but the requested `season`/`episode` or `tvdbEpisodeId` does not exist in it.
- `media_not_found` (`404`): the media id did not resolve at all.
- `anime_not_mapped` (`404`): the anime id is not in the id mapping release, or the release places no such episode. Retry after a newer release.
- `anime_mapping_unavailable` (`503`): the mapping has not finished loading. Retry shortly.
- `anime_episode_unmapped` (`404`): the mapping states that episode is nowhere on TVDB. Retrying will not help.
- `anime_mapping_default_only` (`404`): the mapping places that episode only by an anime-lists default, which is not served.
- `anime_id_ambiguous` (`409`): the anime id names several entries, or the episode lands on several TVDB episodes.
- `anime_episode_combined` (`409`): the requested episode is several TVDB episodes at once, such as a double-length broadcast.
- `invalid_request_source` (`403`): the call did not arrive over an accepted network.
- `rate_limit_exceeded`, `usage_limit_exceeded`, `specific_media_usage_limit_exceeded` (`429`): request ceiling, daily allowance, and the per-media daily ceiling.

Not every refusal carries a code: `/submit`'s duplicate and overlap `409`s, its `401`, its locked-account `403` and the `503` for an account it cannot verify carry the message alone.

## Validation Layers

This package validates in three places:

1. Before sending requests
2. After receiving JSON responses
3. During timestamp normalization

## Time-Related Validation Details

Time handling is one of the main validation responsibilities of the package.

Before a submission is sent, the package validates:

- that you use either seconds or milliseconds, but not both
- that TV submissions include `season` and `episode`
- that segment-specific null behavior is respected
- that durations and endpoints are consistent with the API rules

During parsing and normalization, the package also preserves the meaning of API time values:

- `start_ms: null` is interpreted as "start of media"
- `end_ms: null` is interpreted as "end of media"
- normalized output keeps that meaning through `startMs`, `endMs`, `startsAtBeginning`, and `endsAtMediaEnd`

## Mapping Validation

Episode orders are validated locally against the same alias set the API uses, so
a typo fails fast with a `TheIntroDbValidationError` instead of a round trip and
a `400`. Accepted spellings:

- `default`, `official`, `dvd`, `alternate`, `absolute`, `regional`
- aliases: `aired` / `airedorder` (official), `altdvd` (dvd), `alttwo` /
  `streaming` (alternate), `production` (regional), and the `*order` variants

Note that a valid order can still be refused by the API with a `400` when TVDB
does not carry that order for the requested series.

## Rate Limit Metadata

`TheIntroDbApiError.rateLimit` contains parsed values from these headers when present:

- `X-RateLimit-Limit`
- `X-RateLimit-Remaining`
- `X-RateLimit-Reset`
- `X-UsageLimit-Limit`
- `X-UsageLimit-Remaining`
- `X-UsageLimit-Reset`
- `X-UsageLimit-SpecificMedia-Limit`
- `X-UsageLimit-SpecificMedia-Remaining`
- `X-UsageLimit-SpecificMedia-Reset`

The specific-media headers cap repeated requests for the same media target and
come with `code: "specific_media_usage_limit_exceeded"`.

## Example Error Handling

```ts
import {
  TheIntroDbApiError,
  TheIntroDbResponseValidationError,
  TheIntroDbValidationError,
} from 'theintrodb';

try {
  await client.submitMediaTimestamp(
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
} catch (error) {
  if (error instanceof TheIntroDbValidationError) {
    console.error('Input problem:', error.issues);
  } else if (error instanceof TheIntroDbResponseValidationError) {
    console.error('Unexpected API response:', error.body);
  } else if (error instanceof TheIntroDbApiError) {
    console.error('API failure:', error.status, error.code, error.rateLimit);
  } else {
    throw error;
  }
}
```
