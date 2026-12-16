# BANA Forest P0

P0 is read-only. The browser makes a projection from the same objects as the
existing account backup. It does not write, re-import, delete, deduplicate
or re-key backups, or change sync conflict handling. Existing notes, rich
formatting, IDs, favorites and practice records remain on their originals.
The grammar list shows a grouped entry, with all original cards inside it.
Progress is reported per original; it is not treated as passed under P2.

The projection supplies sourceBook/sourceLesson/topikLevel, stable grammar group
membership, dialogue and vocabulary relationships, per-source mastery, and
lesson-aware examples. Links and examples are derived from exact match evidence
or manual overrides. No inferred lesson for an unlabelled/ambiguous path.
Unknown or ambiguous unrelated grammar stays separate. Legacy chapter names without numeric labels use the saved textbook group order, excluding the alphabet introduction and appendix; use groups.sourceLesson in overrides when needed. Clearly identifiable same-lesson dialogue forms may supplement exact example matches. Word IDs derive from
bank ID, Korean/Chinese pair and occurrence number (older banks without an ID
use their snapshot index; no persisted progress may depend on that fallback).
The override file is reviewable and versioned; set sourceBook/sourceLesson,
alias, distinct, or explicit relation IDs only after checking the source.
No one should be asked to publish a user's private backup or identifiers.

The secure standalone preview runs with connections disabled and never writes
to any browser storage. Build via `python3 build-p0-preview.py`. Use a backup copy
for actual-account reconciliation. The browser test uses synthetic counts
239/5,638/72/17, not your account. P1–P3 are intentionally excluded.
