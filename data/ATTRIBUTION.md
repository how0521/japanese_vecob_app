# Dictionary attribution

`alternate-readings.json` is an extract adapted from JMdict, copyright James William BREEN and the Electronic Dictionary Research and Development Group (EDRDG), used under Creative Commons Attribution-ShareAlike 4.0. This derived reading table is distributed under the same licence. It is indexed by this application's existing word IDs and excludes each card's primary reading. It prevents valid alternate readings from appearing as incorrect quiz choices.

- Project and documentation: https://www.edrdg.org/wiki/JMdict-EDICT_Dictionary_Project.html
- EDRDG copyright and licence statement: https://www.edrdg.org/edrdg/licence.html
- Licence: https://creativecommons.org/licenses/by-sa/4.0/
- Source snapshot downloaded 2026-11-16: https://www.edrdg.org/pub/Nihongo/JMdict_e.gz

To update, download a current snapshot, run `python3 scripts/update-readings.py /path/to/JMdict_e.gz`, then `npm run build` and `npm test`. Review changes when updating the vocabulary or preparing a release. JMdict is used for reading checks; this does not establish JLPT level classifications or certify every Traditional Chinese gloss.

The original vocabulary source remains elzup/jlpt-word-list (upstream notes MIT, based on tanos.co.uk); existing `meaning_en` and IDs are preserved. `vocab-corrections.json` records this update's 50 corrected entries, and `*_original` fields retain the previous data.
