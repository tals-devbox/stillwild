# Stillwild — independent newcomer UI review

Completed the first region and visibly entered **Glassfen**. No progression blocker found. This was AI testing with keyboard/mouse automation, screenshots, visible text and pauses, not human playtesting.

Tested https://tals-devbox.github.io/stillwild/ on 2026-12-01, 18:43:05–19:05:28 UTC, fresh isolated headless Chrome, 1440×900, muted. Root supplied frozen candidate `e816e600b2de82f2bbbb4bffacbab2e46e25df37`; I did not inspect source or independently identify its runtime files. No game source, authored routes, other reports, hidden globals, storage/save values or network responses were read. Only the owned browser was closed.

## Earned result and evidence

- Chapter I: **4/4 cultures, 4 insects calmed**, journal **16:54 on the trail** at collection completion: [063 journal](../artifacts/newcomer/063-journal-first-region-complete.png). Breath moss, amber lichen, rain fern and canopy culture were visibly recorded.
- The objective changed to reaching the glowing right-edge passage and pressing E: [062 objective](../artifacts/newcomer/062-sample-four.png). At the arch, the UI said “Press E to enter the next region”: [068 passage](../artifacts/newcomer/068-visible-passage.png).
- Pressing E visibly entered **Chapter II — Glassfen**: [069 transition](../artifacts/newcomer/069-region-two-transition.png). Its journal showed **4 samples recorded, 4 insects calmed, 19:12 on the trail**: [070 journal](../artifacts/newcomer/070-journal-after-transition.png). Chapter II was not played.
- Input/frame evidence: [input-log.jsonl](../artifacts/newcomer/input-log.jsonl); harness: [newcomer-play.mjs](../tools/newcomer-play.mjs).

## Timing and automation limits

Wall time was **22:27**. Harness state marks estimated **19:21 unpaused**, leaving about **3:06 in title/journal/pause**. The game's own final counter remains **19:12**; the harness estimate is not a replacement for it.

At the **16:54** collection journal, logged controls comprised **95.05 seconds of held input** plus **39.10 seconds of explicit observation waits**. The remaining approximately **14:49** of the harness's unpaused interval combined screenshot/tool latency, reading, planning and analysis while the game continued. These categories cannot be cleanly separated afterward; the interval was not sustained manual action. The whole session contained **99.20 seconds held input**, **44.20 seconds explicit observation waits**, and roughly **16:57 other unpaused time**. There were **52 jump-hold commands**, including combat retries and recovery. These figures do **not** establish a human first-region completion time or test a 15-minute whole-game target.

The first beetle took five repeated jump/song cycles before a successful hold. The moth was soothed from the ledge below on its first song attempt. The dragonfly took four further jump/song cycles; energy briefly reached single digits, then a clean pass and sustained E worked. The last beetle reached 94% trust on approach, survived three mistimed cycles with that progress intact, then completed after I polled the **visible “JUMP NOW” text** at 100 ms intervals and issued an ordinary jump followed by E. That final reaction assistance is material: this review establishes discoverable rules and achievable progress, not unaided human reaction difficulty. Gameplay frames were captured before pauses used for inspection.

## Experience and exact recovery

Movement, held-jump height and the climbing route were learnable from the opening UI. The camera generally exposed the next ascent. Phase, range and trust feedback explained failed songs, and preserved trust made retries forgiving. Samples unlocked after calming their guardians and gathered by walking to them. Refuges visibly refilled the filter and saved progress. One fall returned me to the prior perch with all three earned cultures and friendships retained.

The only navigation stall was a mistaken wide-gap attempt after culture three: [046 before attempt](../artifacts/newcomer/046-low-hanging-route.png), [047 returned perch](../artifacts/newcomer/047-wide-gap.png). I recovered by retracing the climb, dropping to the safe lower ground, and following its reachable steps: [050 recovered ground route](../artifacts/newcomer/050-first-drop-retry.png). This was resolved; it does not establish an impossible jump.

The lush painted forest, detailed insects and observational journal give a coherent gentle expedition feel. Calming rather than killing fits that world. Four climb/guardian/jar loops became predictable despite the switchback variation; I would want stronger changes in the activity across later chapters. I did not play those chapters and cannot judge whether they provide them. Audio was muted and is unreviewed.

## Material improvements to consider

1. Put the urgent jump cue near the guardian as well as in the upper-right panel. Attention currently splits between the moving creature and a distant paragraph; [058](../artifacts/newcomer/058-fourth-guardian-result.png) shows the separation. Human timing still needs direct testing.
2. Expose more of the safe landing route when approaching descending edges. The lower continuation was sometimes below the frame before committing, contributing to the resolved gap mistake above.
3. For a roughly 15-minute entire adventure, check the repeated stairs/guardian loops in one continuous human run. My impression is that four similar collection beats already need more variation, but my inflated AI clock is not evidence that the human runtime exceeds the target.

Confidence is high that the first-region objectives, collections, guardian progression, one fall recovery and region transition worked in this session; moderate on discoverability and visual coherence; low on human pacing, reaction balance, audio and the unplayed remainder.
