# Release 17 testing

Run from the repository root with Node 24+: `npm --prefix qa install --ignore-scripts`, then `node qa/release17-lifetime-20.cjs`. Additional focused suites are the files ending in `-qa.cjs`.

The 20 independent campaigns use actual game JavaScript, DOM buttons, localStorage, market transactions, cab and flight scenes, ATM, secret reward handling, rank and the lifetime ending. The tests use separate in-memory browser contexts and accelerated annual boundaries after the rank milestone; they do **not** represent manually playing every day of 99 years. Focused suites exercise actual minigame engines and UI entry points, reload/payout logic, and a complete combat loop. Canvas/audio are stubbed where DOM simulation cannot render them. Native iPhone layout, audio and touch feel require owner playtesting.

Testing files are kept on the testing branch and are not included in the playable private Site.


For real public-save migration, clone public main to an adjacent directory and run `node qa/main-to-r17-migration-qa.cjs ../market-run-main-migration`. The soundtrack test checks rank and one-use unlock, actual media filename, optional player controls and unchanged original street audio; the original recording is transcoded lossily for iPhone bandwidth without remixing or truncating it.
