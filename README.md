# Stillwild: The Glassroot Journey

An original hand-painted 2D exploration platformer about studying a toxic jungle and calming its frightened insects. Five chapters, living samples, rebreather refuges, insect companions and a giant caterpillar bridge.

**[Play Stillwild](https://tals-devbox.github.io/stillwild/)** · [Source](https://github.com/tals-devbox/stillwild)

On this Windows development machine, double-click `Play-Local.cmd` to run the local copy. Alternatively run `node tools/serve.mjs`, then open http://127.0.0.1:4178. No runtime packages or CDN services. Sound begins only when you start; pause or mute it at any time.

Move with **A/D** or **arrows**; **Space** jumps (hold for height); hold **E**, **X** or **J** to soothe resting insects. Dodge a flare/charge first. **Down/S** drops through leaves. **Tab** opens the journal, **Escape** pauses, **M** mutes, **H** keeps controls visible, **F** toggles fullscreen. Progress saves in this browser. Pause includes return to the last rest and save/return to title.

![Actual gameplay in the Breathing Canopy](docs/screenshots/breathing-canopy.png)

## Development

The 1.0.1 [motion update](docs/motion-update.md) improves the explorer's arm anatomy, stride cadence, airborne poses, turns, landings and charm transitions.

`node --test tests/*.test.mjs` runs fast simulation and music tests. `node tools/build.mjs` creates a static distribution under dist/. Authored asset/technical provenance is in docs/. Browser checks use optional local Playwright tooling, never a runtime dependency.

Explore the Breathing Canopy, Glassfen, Sleeping Span, Copper Crown and First Clearing. Gather 20 living cultures, befriend the creatures guarding them, and restore the Heartbloom's root filter. Friends follow your song; a giant sleeper makes a bridge across the ravine. Four original instrumental tracks accompany the journey, with local synthesized ambience and gameplay sounds. Each collected culture adds its own original observation to the field journal.

Original game/illustration/music sources are retained in [asset provenance](docs/assets.md). Generated paintings are original OpenAI image-generation outputs and produced music uses Eleven Music v2; no film/game artwork, characters or music were imported. The game draws inspiration from ecological empathy, visual depth and thoughtful natural movement, without claiming affiliation with any referenced work.

Verification and its limits are recorded in [release validation](docs/release-validation.md).

Made by Morrow and the creative team for Tal, December 2026.
