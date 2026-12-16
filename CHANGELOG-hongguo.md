# Hồng Quả page: upgrade

- `lib/hongguo/format.ts` (new): `formatDuration` (m:ss / h:mm:ss) and `formatApproxTotal`.
- `lib/hongguo/catalog.ts`: `HongguoItem.epDurationSec` read from the source when present
  (tries several field names; values in ms are converted; 0 when unknown).
- `app/hongguo/page.tsx`:
  - Each title shows episode count, per-episode duration and approximate total in a meta line.
  - Duration badge at bottom-left of the poster when known.
  - Sticky section nav with per-section counts.
- Playback is still on the official Hongguo site. No video is embedded or hosted.
- Open item: the exact duration field name in Hongguo's JSON is unverified. Until confirmed,
  duration only shows if the source provides it.

## Episode list
- `EpisodeList` in `app/hongguo/page.tsx`: collapsible numbered list (1..episodeCount) per title.
  Each number links to the official title page. No video is embedded or hosted.

## Detail page
- `app/hongguo/[id]/page.tsx` (new): per-title page with poster, score, episode count,
  per-episode and approximate total duration, tags, synopsis, a "watch on official site"
  button and a numbered episode grid that opens the official page. No video is embedded.
- `findSeries` in `lib/hongguo/catalog.ts` looks a title up by id in the configured sections.
- List cards now link to `/hongguo/<id>` instead of the external site.
- Not shown: cast, release date, hot score and reviews, because the list data does not include them.
