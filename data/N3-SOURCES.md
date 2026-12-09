# N3 first batch — 2026-12-09

300 entries; third-party level estimates, not an official JLPT vocabulary syllabus. Existing N5/N4 IDs and contents are retained.

## Sources and attribution

- Word list: [elzup/jlpt-word-list](https://github.com/elzup/jlpt-word-list), `src/n3.csv`, commit `13aa3c54b27115be72d8a62cd4071077c68d2171`. Each entry records its one-based DATA row (excluding header), original English gloss, revision, and matched JMdict entry IDs. The upstream file contains 2,139 rows. MIT notice is included in `N3-SOURCE-MIT.txt`.
- Original JLPT lists: Jonathan Waller, [JLPT Resources](http://www.tanos.co.uk/jlpt/), Creative Commons Attribution (CC BY; original version not specified). Attribution is preserved in the app and documentation. The source host could not be reached during this update; the maintained [yomitan-jlpt-vocab distributor](https://github.com/stephenmk/yomitan-jlpt-vocab) identifies Waller's lists and CC BY terms. We do not equate the wrapper's MIT licence with ownership of the upstream data.
- Reading verification and alternative-reading guard: JMdict by James William BREEN and EDRDG, CC BY-SA 4.0. See `ATTRIBUTION.md`. Used the previously downloaded dictionary snapshot; SHA-256 `96baa24218c052fef29de6d0f6fdb1aa35070ca5215f71580b62e8d03b671d36`. The derived N3 batch (including Chinese glosses) and alternate-reading table are shared under CC BY-SA 4.0, retaining upstream notices.

## Selection and review

Filter out existing headwords and entries whose matching JMdict entry is already represented by an existing word/reading (including identifiable alternate spellings). Require an exact word/reading match and at least one JMdict priority marker in the matched entry. Of 1,989 candidates, take 300 evenly spaced across reading order to avoid an initial batch concentrated in one part of the syllabary. This is NOT a measured top-300 frequency ranking.

Traditional Chinese glosses were drafted and reviewed against the word and source meaning, correcting clear source mismatches (e.g. 盛り「さかり」means a peak/prime, not a serving; 能「のう」includes ability/Noh, not “nicely”; 判「はん」includes seal/impression). N3 readings and headwords all match JMdict after normalization: 反る uses the usual そる instead of source かえる; 或→或る and 年寄→年寄り use common spellings. Source values are retained in `*_original` fields. No example sentences, pitch accent or professional second-review certification is claimed.

## Verification and maintenance

`python3 scripts/audit-vocab.py /path/to/JMdict_e.gz` verifies the combined vocabulary. Current result: 1,582 direct matches, 103 recognized after normalization, one unchanged N4 grammar pattern (`いくら～ても`). All 300 N3 entries directly match. `scripts/update-readings.py` rebuilds the alternative-reading guards; rebuild the app with `npm run build` afterward.

`n3-first-batch.json` is the reviewed source for this batch. When editing it, update the matching IDs in `vocab_combined.json`; tests enforce equality, count, source metadata, and uniqueness. IDs are permanent: never renumber or reuse them when adding later batches.
