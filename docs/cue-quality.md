# Encounter cue quality

Engine frozen on 2026-12-01. Current `src/simulation.js` SHA-256:

`38CB9FD8A99FFDA9096E9363F5A087842CDF1BEF59F1A6BB03C59A1506C92198`

The original cue said “jump now” during the final 350 ms of every warning. Cold play exposed opposite failures: a pointblank flyer needed anticipation before attack onset, while a distant moth reached the player after that early jump had descended. Changing the attack label to “stay clear” did not solve the distant approach.

An arrival-based cue addressed spacing, but uniform leads still had limits. A 250 ms lead could meet the distant moth's rising wings during descent. A 200 ms lead helped immediate input but left pointblank flyers too little lift after a 100 ms response. Those intermediate constants were not accepted as sufficient evidence of forgiving play.

The physical cause was a rush that had reached its movement limit and stopped while remaining damaging until its maximum timer elapsed. Moving insects now enter recovery at that stop. Their authored path, speed and maximum attack duration remain unchanged; the stationary caterpillar sweep is unchanged. This makes the stopped body harmless and its relaxed state truthful, instead of compensating with narrow cue timing.

Measured moth jump-start intervals illustrate the difference. Values are seconds relative to attack onset; negative values mean before onset. Each interval came from controlled replay with a 650 ms held jump followed by E, sampled in 25 ms increments, so endpoints are approximate.

| Starting origin separation | Direction | Before stop fix | After stop fix | Approximate width after |
| --- | --- | --- | --- | --- |
| 210 px | right | +0.275 to +0.475 | −0.025 to +0.475 | 500 ms |
| 210 px | left | +0.275 to +0.600 | +0.025 to +0.600 | 575 ms |

The final cue uses projected contact time, relative horizontal speed, charge limits and whether the body has passed. Lead is 350 ms, with 400 ms for very early flyer contact and 300 ms for the sleeper. Far approaches can therefore request a jump during the attack rather than during its warning. Airborne players receive “stay clear.” Safe refuges beyond the rush extent do not request a jump.

A subsequent visual first look still found an incomplete first friendship despite readable movement and climbing. This was an agent learning stall, not proof of a human timing limit. A clean recovering creature now pauses its retreat and remaining recovery time while actually listening to an in-range held song. Release or range loss resumes the window; hit-blocked passes cannot extend it. This prevents a connection that has already begun from walking away or expiring mid-song, without changing warnings or attacks.

`tests/simulation.test.mjs` verifies 252 controlled trials at each of 120 Hz and 30 Hz: three moving insect types, six spacings from 39–240 px, both directions, and response delays of 0/50/100/150/175/200/250 ms. Every trial uses ordinary input, holds jump for 650 ms, then hums; all avoid contact and befriend the insect. Additional tests cover the sleeper's response range, safe refuges, immediate recovery at a boundary, late song engagement/release/range loss, blocked-pass expiry, depletion and refill retention, completed-save composition without new achievements, and the complete fresh input-driven campaign. All thirteen tests pass at both rates.

This supports the tested grounded encounter conditions and response range. It does not establish success for arbitrary movement during a warning, entering an attack already airborne, a different jump duration, every intermediate spacing, browser frame stalls, or every person's reaction. Visual timing and enjoyment still require browser play; simulation evidence does not substitute for that review.
