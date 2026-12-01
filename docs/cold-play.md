# Stillwild independent playtest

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
