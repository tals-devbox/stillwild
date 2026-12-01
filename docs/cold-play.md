# Stillwild independent cold play

Tested 2026-12-01 ~15:54–15:59 UTC in a fresh, isolated headless Chrome context at 1440×900; muted. Agent-operated screenshots and keyboard input, not human playtesting or subjective audio review. No simulation/level source, route tests, internal state, teleports, save writes, or seeded progress used in the initial pass.

## First blind pass

- Opening controls and broad objective were clear: four living cultures, dodge warnings, hold E near resting insects. The first staircase was easy to identify and land on with ordinary movement and held jumps. Camera tracking was smooth in sampled screenshots, although the player stayed low with much backdrop above.
- The painted background is attractive and gives strong jungle depth. The drawn foreground figures/platforms read clearly, but look flatter and simpler than the highly detailed background. Amber culture outlines are faint against bright foliage; they can initially read as scenery or field markers.
- **Primary blocker: first guardian teaching.** After roughly five minutes wall time (journal showed 4:23 active trail time), still 0/4 cultures and 0 insects calmed. Held E near the first insect, approached its sample, and tried jumping before humming. Feedback repeated “Give it room. Hum when it rests.” / “The insect guards this culture. Dodge, then hum during its rest.” No visible listening progress or distinct readable rest window was observed. Close humming attempts drained rebreather from100 to10 through repeated contact.
- The warning icon itself is visible; exactly when/where a dodge succeeds and humming is allowed remains unclear. The journal repeats the instruction but does not resolve that timing uncertainty.
- This is an observational usability failure, not proof that the mechanic is impossible. Large scripted input chunks and gaps between screenshots limit fast reaction fidelity.

## Evidence

- `artifacts/cold-play/00-title.png`: title and visible controls.
- `01-start.png`: opening chapter objective and first staircase.
- `04-second-platform.png`: warning visible above insect.
- `08-charm-attempt.png`: low rebreather after close humming,0/4.
- `10-journal.png`:0 samples,0 insects,4:23 on trail.
- `12-land.png`: failed jump/hum experiment, still guarded culture.

Root was notified at first stall and is revising encounter teaching. A fresh follow-up pass will be recorded separately; no completion or15-minute pacing claim is currently supported.

## Post-blind assistance disclosure

After the initial pass, one read-only `window.__stillwild.snapshot()` was taken while paused and saved to `artifacts/cold-play/post-blind-diagnostic.json`. It exposed the current guardian recovery/charmable state and all level route coordinates. Current player x1519 versus guardian x1366 suggested the final attempt was outside humming distance despite a valid rest state. Future passes are informed verification, even if started with a fresh save and driven from visible UI; they cannot be described as fully blind. No simulation or save state was mutated.

## Revised teaching: informed retake

A new isolated context loaded the encounter teaching fix. At the left end of the first broad guardian platform, beside its golden marker, a single Playwright call waited for the visible JUMP CLEAR cue, held Space for650ms, waited for HOLD E, then held E1900ms. Walking right1050ms gathered Breath moss. Screenshot24 shows1/4 samples and100 rebreather; screenshot25 and journal text confirmed1 sample,1 insect calmed,1:45 on trail. This was timed automation from live DOM cues, with prior diagnostic knowledge; it proves ordinary keyboard attainability, not a fresh human timing test.

The new GET READY / JUMP CLEAR / HOLD E card materially improved instruction clarity. The painted insect and fern assets also fit the backdrop better than the original flat vector insects.

**Journal layout finding:** after collecting the first culture and adding the companion entry, the modal extends beyond the1440×900 viewport. Screenshot25 clips the Back button and omits the bottom stats. Tab still closes it. Root notified.

The second moth was also calmed and its sample gathered through ordinary input (screenshots36 and37); the route reached the third guardian with2/4 cultures. Later navigation used read-only snapshot routes and state to drive keyboard input, so this was an instrumented route check.

### Correction: timing and range claims

The earlier moth screenshot-to-input gap consumed its rest window. A HOLD E cue seen in one screenshot does not establish that the cue remained present when the next tool call began. Therefore the failed delayed E attempt is **not** evidence of an unfair human reaction window. Jumping during the latter part of the warning, then humming in the same call, succeeded. Likewise, a HOLD E cue one tier below a creature is not a defect by itself: the game legitimately permits humming within its true215-unit center distance. No measured cue/progress mismatch was established. Future reaction checks should record the cue/state at input time and pause between analysis turns.

### Infrastructure interruption and restart limits

A30-second node_repl timeout reset the test kernel and lost the ephemeral browser bindings during the third encounter. This was a test-tool interruption, not a game failure. A minimal persistent-profile keyboard harness was saved as `tools/cold-play.mjs`, with traces under `artifacts/cold-play/input-log.json`. It reads state for diagnosis/navigation but writes progress only by game UI and keyboard inputs.

The restart encountered severe wall-clock/simulation-time divergence while other capture sessions were active: a long wall command advanced the game only24.9seconds and real-time movement caps missed their destinations. This run earned0 cultures; it is not used for mechanics acceptance. At root's request the owned persistent browser was paused, saved through Save & return to title, and closed for an isolated performance probe. The earlier2-culture session is documented by captures but its ephemeral context was lost. No other agent's/user's browser was closed.

Remaining acceptance limits: no full campaign finish, reliable15-minute pacing, subjective audio listening, or human playtest. Further route verification pending isolated browser availability.

P2 visual camera observation: artifacts/cold-play/38-second-ravine.png places the player feet roughly850px into a900px viewport while destination leaves lie at/below the bottom edge. Downward lookahead or a stronger safe margin may improve descent preview. This is screenshot evidence of readability limits, not proof of a collision or timing defect.
