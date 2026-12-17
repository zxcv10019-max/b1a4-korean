# BANA shared lane authorization test (emulator only)

This fixture is **not a production ruleset**. It contains only fake identities, approved revision/base test digests and a localhost driver. It never reads live credentials or contacts production. It does not run Cloud CLI or deploy.

Run with Node 24, Java and a local Firestore 1.19.8 jar:

    FIRESTORE_EMULATOR_JAR=/absolute/path/to/cloud-firestore-emulator-v1.19.8.jar node sync-staging/test-shared-firestore-rules.cjs

Uses temporary in-memory rules and local emulator port 48483. It verifies 37 authorization checks: frozen legacy readback, stage without active pointer, exact approved one-time pointer create, later same-base writes to sealed root, owner/other/anon isolation, immutable versions, denied appends, and no legacy changes.

For stage-only deployment, omit both create and update grants on pointers/active. Deploying migration/final rules requires a reviewed complete ruleset (no overlapping broad allows), corresponding exact verified UID+email guard, confirmed approved revision/digest, and full typed source hash/size/count readbacks before the transaction. Firebase Rules cannot calculate the source SHA-256 or validate all referenced lanes/parts atomically in one write. Application/approved migration controller must verify the complete graph, legacy timestamp and digest, and expected pointer in a server transaction. Keep existing unrelated authorized operations untouched. The fixture does not qualify a production rule release.
