# Stillwild independent playtest

**FINAL FROZEN RELEASE GATE PASS — `0f2b622ff5dafa33c2f010ba9561dd7f65f8b9f0`.** Fresh start, all five chapters, mandatory sleeper bridge, 20 cultures, 21 friends, 0 returns. Ending and completed-save persistence passed. Chrome/CLI closed at 19:44:57 UTC. Earlier failed trials remain preserved below.

## Final compact receipt

Primary receipt: `artifacts/cold-play/frozen-0f2b622-final20261201/final-report.json`.

- Fresh isolated profile began with 0 cultures/friends/returns and 0.10 seconds. Actual final game clock: 614.40 seconds, shown as **10:14**. This was state-aware agent navigation, not a first-time human pacing study; journal reading and route discovery take additional human time. Chrome was headless, 1440×900 and muted; no subjective audio judgment is claimed.
- Every culture and friendship was earned through ordinary keyboard/UI input. No seeds, teleports, hidden progression writes or counter resets. The mandatory sleeper was befriended and actually crossed while grounded on its body.
- Journal names and descriptions were checked through the actual earned UI at 4, 8, 12, 16 and 20 observations. All passed. All 20 passed again after save/title/reload/Continue, including earlier-region notes.
- Stay a little longer returned to play. Ordinary save/title/reload/Continue preserved all finds, follower states and 20/21/0 counters, with no stale charm, and staged the player 90 pixels from the final filter. The completed ending overlay is intentional; Stay then permits exploration there.
- Source identity passed: all 11 core files and all 30 assets had identical start/end raw SHA256; all seven actually served JavaScript modules matched local normalized-LF hashes, including `paint.js` and `field-notes.js`. No missing modules, response mismatches or page errors. Start/end Git HEAD both matched the frozen commit.
- Two wrong-landed navigation attempts stopped immediately and were recovered through ordinary inputs without a fall. Raw failures remain in the archived input log. Directional hops, centering, Down-to-soil entry, intended-platform checks and lower-fold guardian waits are persisted in `tools/cold-play.mjs`. All 11 actual navigator function bodies matched the persisted source at closure; `navigator-bindings.json` records them and their hashes.

The final painted hero, painted bridge and Heartbloom ending were visually inspected in actual earned captures. The earlier flat-bridge style break and generic repeated specimen blurbs were resolved in this candidate. No unresolved blocking gameplay defect was established in the completed path.

Key artifacts in the receipt directory: `full-campaign-ending.png`, `final-state.json`, `full-campaign-input-log.json`, `manifest-start.json`, `manifest-end.json`, `network-modules.json`, `integrity.json`, `completion-persistence.json`, `post-continue-journal.json`, `completed-continue-earned-history.png`, `sleeper-crossed-on-back.png` and the legitimately earned completed `profile/`. The clean actual-earned README frame is `campaign-0-sample-2.png`.

## Historical playtest record

2026-12-01. **Full campaign reached the rendered ending through ordinary keyboard/UI input.** Final screen:20 living samples, 21 creatures calmed, 0 deaths, 17:06 on the trail. Completed about 17:02 UTC, before the 17:05 target. Completion survived title/reload/Continue. Owned test browser is closed.

**Release qualification:** the application source changed during the run. No response/module hashes, HMR trace, or immutable build freeze was recorded, so exact loaded module versions cannot be reconstructed confidently. This proves the observed runtime path, not an immutable final release. Root owns a stable final simulation run and focused runtime regression.

## Method and limits

A fresh isolated, muted headless Chrome session at 1440×900 used only visible controls, screenshots and keyboard input for the first five-minute pass. No level/simulation source, route tests, internal state or sample coordinates were read during that initial pass.

Afterward a read-only `window.__stillwild.snapshot()` exposed routes and state. Later verification was **informed, instrumented agent play**, using keyboard movement/jumps, E humming, ordinary buttons and read-only navigation/timing diagnostics. It is not blind human playtesting or subjective audio review. No game/save state writes, teleportation, seeded progress, time advancement API, or win shortcut earned any progress. JSON state files are evidence copies and were never loaded into the game.

The persistent full-route run began with 0 samples, 0 calms, 0 deaths and 30.2167 seconds retained from an earlier unsuccessful infrastructure restart. Its final timer was 1026.525 seconds; the difference is **16:36**. This includes navigation-policy retries and some capture idle time, excludes paused observation, and does not establish typical first-time human duration.

## Verified outcomes

- All four cultures in every chapter earned; five regions and all E passage transitions worked.
- Dodge/rest/hum interactions succeeded with readable encounter cues. Later timing policy waited 180 ms after observed charge onset, held Space 650 ms, then hummed during clean recovery in range. Actual input-time state/cue traces are recorded.
- The sleeper was befriended by remaining clear of its feelers, stepping closer during recovery and holding E 3100 ms. Its bridge activated. The player actually stood on `sleeper-bridge` at x 5884, y 1006 and crossed the ravine.
- Ending rendered with 20 cultures, 21 calmed creatures and 0 deaths; `mode=ending`, `finished=true`.
- Stay a little longer returned to playing with `finished=true`.
- Ordinary Save & return to title, reload, Continue restored the completed ending, counts, all final-chapter samples and calm guardians.
- Journal now fits at 1440×900 after four specimens and companions: Back button y 773–819, fully visible.

## Findings, prioritized

**P 2 — largest remaining visual weakness:** the painted leaf caterpillar becomes a flat, scalloped vector bridge after befriending. The causal change and usable terrain are clear, but the central payoff loses the painted style. Captures 71 and 72 show this.

**P 2 — descent preview, earlier observed build:** capture 38 placed feet near 850/900 while destination leaves lay at/below the viewport edge. Downward lookahead or a stronger player margin may improve readability. This did not block the assisted route; current final-source camera behavior needs the focused regression rather than assuming this older observation remains unchanged.

**P 3 — discovery reward:** the journal repeats the same generic description for every specimen. Specific observations about these plants would make collection more meaningful. This is a taste suggestion, not a completion blocker.

Multiple painted regional backdrops, the drawn insects and textured platforms give the journey a strong illustrated identity. The broad objective and chapter transitions are clear. The sleeper supplies a useful change of pace and an understandable consequence of befriending wildlife. No unresolved blocking gameplay defect was established in the completed observed path.

## Earlier failures and corrections

The original blind pass stalled at the first guardian:0/4 samples and 0 calms after about five minutes; journal 4:23, rebreather 100→10 after close humming attempts. Rest timing, distance and progress were unclear. The revised GET READY / JUMP CLEAR / HOLD E card enabled an informed retake to earn the first sample at 1:45 with 100 rebreather.

The original journal clipped its lower controls; later capture 68 verifies the fix. Early pale vial outlines also read more clearly in later captures.

Several apparent interaction failures were test-policy errors: stale screenshot-to-input gaps consumed recovery windows; a cue below a creature can be valid within its actual range; instant jumping can land too early during a long charge; tight upward jumps need suitable takeoff position. A roughly 200 ms reaction delay and better spacing passed. These are not evidence of unfair human timing windows.

A node_repl timeout lost an earlier ephemeral 2-culture session. A restart also suffered wall-clock/simulation-time divergence during concurrent rendering load. That unsuccessful restart earned 0 progress and is not mechanics acceptance. The later persistent run resumed after the performance fix and earned the complete route. No other agent/user browser was touched.

## Evidence and reuse

Under `artifacts/cold-play/`:

- `80-full-campaign-ending.png`: visually inspected complete ending.
- `full-campaign-final-state.json`: final snapshot, including finished flag and counts.
- `full-campaign-input-log.json`: archived navigation/timing/ordinary-input evidence; retain this archive because the working log is reused.
- `completion-persistence.json`, `81-completed-save-resumed.png`: completed save survives reload.
- `profile/`: isolated Chrome profile with legitimately earned completed save; browser is closed and root may reuse it.
- `71-sleeper-bridge-earned.png`, `72-sleeper-crossed-on-back.png`: befriending changes the world and the bridge is actually used.
- `68-journal-eight-cultures.png`: corrected journal layout.
- `01-start.png`, `08-charm-attempt.png`, `10-journal.png`, `12-land.png`: original blind failure.
- `23-listening-result.png`, `24-first-sample.png`, `25-first-earned-journal.png`: first teaching retake and original modal clipping.
- `campaign-<zero-based chapter>-sample-<index>.png`: earned samples through later chapters.

`tools/cold-play.mjs` contains the isolated keyboard harness and read-only diagnostic policy. It launches no audible audio. Its syntax check passed; the live session also refined its policy during play. Full save/state evidence is preserved separately from the reusable working trace.

## Frozen candidate rerun — started 17:18 UTC

Root froze runtime and assets at `f08c5a3928b987975f60276b71cca25bba42468f`. A fresh isolated profile started with 0 samples, 0 calms, 0 deaths and 0.10 seconds. Artifacts: `artifacts/cold-play/frozen-f08c5a3-20261201-1718/`.

The current harness records raw and normalized-LF SHA256 for core files, raw SHA256 for every asset, observed local git HEAD and status, and raw/normalized-LF hashes of actual first-party document/script/style response bodies. Initial source hashes are captured before launching Chrome; final hashes and loaded-module coverage will determine integrity. Root's authoritative visible `JUMP NOW` cue, in the final 0.30 seconds of warning, replaces the older post-onset default. E is held only in clean, charmable, in-range recovery. No runtime files or game state are written.

Full ordinary-input campaign is in progress. This fresh run will supersede the earlier live-source qualification only if its complete ending and integrity checks pass.

### f08c5a3 frozen readability gate failed — browser closed

The fresh run earned 1 sample, then the first moth at the left perch (player x4075, roughly210 pixels from its home) failed three correctly recorded visible-cue attempts. `JUMP NOW` appeared at warning phase1.18 of1.45; a650ms jump cleared the initial rush but landed into the late approach. Root independently inspected the trace and confirmed this as a UI timing defect: a uniform pre-onset cue is too early for a far, slower rush, while MAKE ROOM encourages that spacing. This supersedes the initial inference that it was merely a test-policy issue.

Moving closer allowed the pre-onset timing to earn the second sample. The run was then stopped by root, saved through ordinary Save & return to title, and the browser closed. Earned save: 2 samples, 2 calms, 0 deaths,77.375 seconds. `gate-result.json` records readability FAIL; `paused-earned-state.json` and `profile/` preserve progress.

Source integrity passed independently of the failed usability gate: core and assets unchanged, no missing served modules, all five served module normalized-LF hashes matched local source, no page errors. This does not turn the failed readability gate into a pass.

Root is revising the cue to predict contact timing. The harness has been prepared to react once per pass to visible JUMP NOW during either warning or approaching attack, without the old warning-phase cutoff. E remains restricted to clean, charmable, in-range recovery. Left-perch spacing is retained to exercise the failed far-moth case. A new fresh profile will be used after root freezes the revised candidate; no browser is running meanwhile.

## 30f0630 run — navigation harness failure, repaired crossing

The fresh candidate began at 18:16:44 UTC with 0 samples, 0 calms, 0 returns and 0.083 seconds; source HEAD was `30f0630f899d30b6ab7d2a477ff4525508799987`. The first two cultures and guardians were earned. The first moth was already in a clean rest after the climb, so its successful collection did not independently exercise the revised jump cue.

The navigation helper then missed crossing 1 and continued toward an unreachable next branch. Its old retry loop repeatedly walked into the gap after respawning. Actual recorded totals reached 2 samples, 2 calms and **96 returns**. These counters and the complete failed trace remain preserved. This is a navigation-harness failure, not campaign acceptance or evidence that the game requires 96 returns. The browser was paused for diagnosis.

Root and the mechanics worker identified the elevation error: approach x4435 still lies on the summit at y545, about490 pixels above the first crossing leaf. Horizontal arrival was incorrectly treated as a suitable takeoff elevation. The controller now uses ordinary Down until grounded on soil before the first crossing hop. It also predicts braking, releases inputs reliably, tracks airborne-to-grounded transitions, requires each intended platform ID, validates soil exits, and immediately stops/pauses on a return or wrong landing. The repeated 28-attempt gap walk has been removed.

Repair was validated through ordinary controls from the existing earned save: Return to last rest, two summit hops, approach x4425/y483 on terrace-1-4, Down to soil, then the four intended crossing leaves. Actual IDs matched crossing-1-0 through crossing-1-3; the exit was x5560.58/y1058 on soil-2. The return count stayed at96 throughout repair. No state or counters were reset. Source files and assets were not edited.

The run was saved and its Chrome/CLI closed at about18:36 UTC. It is explicitly NOT an acceptance run. A fresh full route will follow the whole final content freeze, after the newcomer's visual slot.

Evidence under `artifacts/cold-play/frozen-30f0630-final20261201/`: `initial-state.json`, `gate-result.json`, `input-log.json`, `controller-repair.json`, `controller-summit-repair.json`, `controller-crossing-receipt.json`, `crossing1-summit-drop-soil-exit.png`, the preserved `profile/`, and start/end/network/integrity manifests. Harness syntax check passed after repair.

## Final-content journal QA prepared

Preparation only; no browser launch. `src/field-notes.js` is now included in core SHA256 and mandatory served-module coverage (7 JavaScript modules). Source inspection found 20 unique names and 20 unique descriptions, four per chapter. This is source evidence, not a rendered-UI pass.

The final fresh campaign will open the journal through its pause-menu button after genuinely earning each chapter's four cultures. It will scroll each actual entry into view and compare its actual heading/paragraph against the frozen source observation, save per-chapter JSON plus top/bottom screenshots, then close through the journal's Back button before continuing. Missing finds are not created or seeded. Any text mismatch stops the run. Existing immediate return, wrong-landing, elevation and intended-platform checks remain enabled.
