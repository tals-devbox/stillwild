# Release verification — Stillwild

**Motion update 1.0.1:** see the [explorer motion changes and scoped verification](motion-update.md). Its presentation changes have 39 passing fast checks and separate actual-input rendered evidence. The complete frozen browser campaign below belongs to 1.0.0; physics, levels and progression remain unchanged.

## Complete campaign baseline — 1.0.0

Frozen runtime: `0f2b622ff5dafa33c2f010ba9561dd7f65f8b9f0`. This is a complete short personal-play game. Approximately fifteen minutes is the design target, not a measured human-duration guarantee.

| Evidence | Observed scope |
| --- | --- |
| Fast suite | 35 tests pass: thirteen mechanics, twelve renderer articulation/cue/camera checks, eight audio, two field-note checks. |
| Movement and recovery | Variable-height jumping, 130 ms ledge grace, 150 ms buffering, falls or depleted rebreather returning to a refuge, retained discoveries and one-time energy pickups are checked. Ongoing saves keep their checkpoint; completed saves stage the final filter with only earned companions. |
| Counterplay | At both 120 Hz and 30 Hz, 252 controlled near/far/direction/0–250 ms response trials avoid the rush and earn friendship. Safe extents, the stationary sleeper, blocked listening after contact, and sustained clean-song attention have separate cases. These grounded trials do not cover every moving human approach. |
| Complete input simulation | A fresh solution-aware navigator earns all 20 cultures and 21 friendships through five chapters and the mandatory bridge, without falls, in 353.2 seconds at 120 Hz and 354.9 seconds at 30 Hz. It uses controller inputs; this is not novice timing. |
| Painted motion | Twelve actual-renderer input poses, fixed-bone/world-foot-plant checks and a 6.25-second real application keyboard recording passed. The recording counted 229 animation callbacks; this is a short observation, not a performance guarantee. Native illustration remains the missing/partial-file fallback. |
| World and finale | Five biome fixtures, painted bridge contact, and matched dormant/restored Heartbloom frames were inspected. A focused bridge walk moved x5010→6401 with no fall and feet at y1068 on its support. Gauge passed the sampled art/teaching stills, with minor scenic/tile-repetition taste notes. |
| Teaching and descent | World-space JUMP/HOLD E labels use the authoritative encounter cue. A bounded downward camera preview exposes lower return leaves only when approaching a collected summit edge. Rendered checks confirm the preview without changing player position or progression. |
| App UI | Actual Chrome checked start/movement, persistent controls, settings Escape, journal focus/short-window footer, save/continue, cancel-new, returning-player emphasis, fullscreen change, ending exploration and injected storage failure feedback. No page/console errors in these checks. |
| Revised first encounter | A checkpoint-start regression followed visible guidance and earned the first friend and culture in 11.775 seconds without falling. The setup seeds a checkpoint, not any friendship/sample; it is not a fresh campaign or human comprehension test. |
| Field journal | All 20 unique original observations match actual chapter/specimen identities. Five seeded chapter UI fixtures display correct text; an earned-history fixture displays all 20 once, supports keyboard scrolling and retains its footer. A new game remains empty. These are content/layout checks, not earned campaign proof. |
| Music | Four original produced tracks decode with finite, unclipped signals and conservative gain. No pre-gesture audio/fetch, pause/frozen phase, repeated resume, mute/volume, stale loads, shared-track phase, overlapping loops and cleanup passed. Receipts and prompts are retained in assets/audio and docs. |
| Published identity | All 24 runtime resources on GitHub Pages match canonical-LF local source or exact binary SHA-256 for the frozen runtime. Repeat with `node tools/verify-published.mjs`. |
| Entry points | Desktop Stillwild shortcut target/icon/arguments verified; local Play-Local.cmd readiness checked without opening a browser. The deployed title screen was opened and visually verified in installed desktop Chrome at 19:47 UTC, without starting playback. Chrome’s extension browser surface was unavailable, so native window controls provided the handoff. The physical shortcut click was not simulated. |

## Independent first-region review

A source-free AI reviewer on the preceding e816e60 candidate earned four cultures and four friendships, recovered from one fall with discoveries retained, and entered Glassfen using the visible passage. The reviewer praised the coherent art, learnable movement and phase/range/trust feedback. Distant jump-cue placement and descending landing visibility prompted the final world cue and bounded camera preview. Repetition across the four teaching loops remains a taste risk; later chapters add moving leaves, the giant bridge and restoration.

The review's 19:12 transition clock is **not human pacing evidence**: approximately 99 seconds were held inputs, 44 seconds explicit waits, and nearly 17 minutes unpaused tool/reading/analysis overhead. The reviewer used short polling near one cue and disclosed it. Full details: [newcomer review](newcomer-review.md).

## Final frozen browser campaign

A fresh zero-progress Chrome profile reached the ending through ordinary keyboard inputs with **20 cultures, 21 friendships and zero returns**, including the mandatory sleeper bridge. Game time was **10:14.4**; the solution-aware driver pauses for inspection and does not represent human first-play duration. All earned journal names/descriptions were checked in the actual UI at 4/8/12/16/20 cultures. Start/end runtime and asset hashes were unchanged, all seven served modules matched canonical local source, and no page errors occurred. “Stay a little longer” entered harmless exploration. Save/title/reload/Continue retained all counts, finds and earned companion states, with no stale charm. Completed Continue correctly displays the ending overlay; Stay returns to play 90 pixels from the restored filter. All 20 journal entries passed again after reload.

Local receipt folder: `artifacts/cold-play/frozen-0f2b622-final20261201/`, including initial/final state, input traces, journal results, screenshots, response hashes and integrity manifest. Raw failed landing attempts remain preserved in that same profile.

## Preserved failed gates

The initial source-free first look understood movement/climbing and liked the art, but reached only 32% trust and no sample in 59 seconds of active play across eight wall minutes. This prompted persistent Watch→Dodge→Hold E guidance, explicit range/hold feedback, a guarded-vial label and sustained clean-song attention. The later review is separate evidence.

An earlier full browser path reached 20 cultures/21 friendships/zero falls with 17:06 displayed time, but loaded modules were not frozen; it is a preceding-candidate observation. Frozen f08c5a3 then failed a distant-moth cue: a universal pre-onset prompt was too early. Arrival-based cues and ending the harmful rush when it physically stops corrected that cause. See [cue quality](cue-quality.md).

The first 30f0630 full-browser attempt is excluded from acceptance: its navigator started a crossing on an upper summit instead of the ground approach, retried invalid targets and accumulated 96 returns. Preserved progress did not make that a passing route. The controller was repaired to verify Down-to-soil setup and airborne→intended landing, and stop immediately on a return/mismatch. Both soil and summit-entry repairs were verified with ordinary inputs; failed traces remain local. A subsequent final-runtime attempt stopped safely at a wrong crossing landing with zero returns; its controller was adjusted without changing runtime or progression.

## Limits

No human first-play duration, subjective listening or speaker-balance approval (the model could not receive audio input), physical touch/gamepad testing or broad cross-device qualification. Source-free AI review, rendered fixtures, actual-input simulation, browser completion and listening support different claims.
