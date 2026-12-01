# Stillwild audio

The normal soundtrack uses four local original produced recordings, mapped across five chapters: **field / marsh / chasm / marsh / heartbloom**. Root generated these through Higgsfield's ElevenLabs Music v2 on 2026-12-01 using existing credits (reported total 34.55). Source filenames are `stillwild-field-score.mp3` (180 seconds), `stillwild-marsh-score.mp3`, `stillwild-chasm-score.mp3`, and `stillwild-heartbloom-score.mp3` (120 seconds each), under `assets/audio/`. Exact prompts and generation IDs are preserved in **`docs/music-provenance.json`**, the owning prompt/provenance source. They request original D minor/Dorian acoustic flute, cello/viola, harp, felt piano and celesta music around 72 BPM, with no borrowed themes, reference audio or artist imitation. Generation is separate from a listening review; no listening approval is claimed.

Produced tracks load lazily after the Start gesture. A decoded track replaces the procedural **music** with a gentle fade; live charm responses, movement cues and the biome's synthesized ecology continue. Missing/undecodable files retain the complete composed procedural fallback described below. Only two long decoded buffers are cached, limiting retained memory. Track level is attenuated from decoded RMS/peak, with no upward loudness normalization: gain is bounded by 0.42, an RMS target of 0.064 before the quiet master, and a sampled peak target of 0.28. Successive full-track plays overlap by 4.5 seconds with sine/cosine equal-power envelopes. Scene transitions fade the outgoing recording; chapters sharing the marsh track retain its current phase.

“A Place That Answers” is an original eight-bar woodwind melody. The first eight bars speak above a slow five-part bowed harmony; the following eight answer an octave below with a warmer reed and sparse wooden plucks. Deliberate rests, a two-bar rise to the melodic peak, and a descending glass response keep the loop from becoming an arpeggiator. The score has no random notes. Its theme, voicings, timing and dynamics are explicit in `src/audio.js`.

Five arrangements follow the journey: open D-dorian canopy at 60 BPM; low A-dorian marsh at 54 BPM with water and a darker filter; hollow D-dorian chasm at 58 BPM with wind and longer reflections; brighter crown at 64 BPM with more glass; and D-major restoration at 60 BPM. The final melody changes only the minor third and seventh, preserving its identity. These names describe the arrangements, not new in-game chapter copy.

The fallback and responsive sound use local synthesis: additive woodwind and bowed periodic waves, slow vibrato, soft envelopes, three-part inharmonic glass, filtered brown-noise breath/wind/water/chitin, pitch-shaped bird calls, stereo convolution from an original generated impulse, and a quiet reflected delay. Runtime requests are same-origin local MP3 files only; no CDN or external service is needed to play. Randomness shapes noise/air only; it does not compose the fallback music.

## Integration

`createAudio()` returns `unlock`, `setScene`, `update`, `event`, `setMuted`, `setVolume`, `suspend`, `resume`, `destroy`.

- Constructing the controller creates no AudioContext. Call `unlock()` directly from Start's click/keyboard gesture. It resolves to a success boolean.
- Master starts at 0.38. `setVolume` clamps to 0–1; mute and volume changes ramp softly. There is a gentle dynamics compressor for peaks.
- `update(state, dt)` reads `levelIndex`, `finished`, and `player.grounded/vx/charming/energy`. It never mutates game state. It handles speed-related natural footfalls and a restrained three-note humming call every 2.9 seconds while charming.
- Forward engine events individually: `jump`, `warning`, `attack`, `recover`, `calm`, `bridge`, `hurt`, `fall`, `respawn`, `checkpoint`, `energy`, `sample`, `ending`, `restoration`. `chapter` is safe; scene changes come from `levelIndex`. Event aliases are accepted for common collection/refill names.
- Warning/attack use quiet chitin rustles. Recovery falls by a tone, inviting the player's hum. Calm answers the hum with a rising woodwind phrase. Bridge formation opens a bowed chord. Hurt is soft low wood/noise rather than an alarm. Ending and restoration share one guarded final cadence.
- Root owns pause/visibility. Await `suspend()` for pause/hidden, `resume()` after returning; no clock advances while suspended. Calling resume before the first unlock cannot start sound.
- Async loading never calls resume. A file arriving while paused can be cached but cannot start. Transport request versions prevent a pending unlock/resume from defeating a newer pause; repeated unlock/resume cannot start duplicate produced sources. `getStatus()` is a read-only development receipt for mode, selected track, pending/cache/failure names, voice count and bed gain.
- Scene music and environment crossfade. A 120 ms scheduler maintains a 1.2-second lookahead and recovers from long browser stalls without bursting missed bars.

## Checks and audition

Run `node --test tests/audio.test.mjs`. The tests inspect 160 planned bars for finite times, playable pitches, mode membership, bounded note density, repeatable thematic structure and the lower answer; the API harness checks no context before unlock, lifecycle and every gameplay cue. They caught and corrected a restoration chord spelling before integration.

Produced-bed unit checks cover the exact five-chapter map, conservative RMS attenuation, no fetch before unlock, late fetch during pause, idempotent resume, shared-marsh phase, stale scene completion, failed-file fallback, and an outstanding context resume losing to a newer pause. `node assets/audio/check-produced.mjs` performs real muted Chromium decode/signal and lifecycle checks and writes `assets/audio/produced-signal-report.json`, including SHA-256 source/MP3 hashes. Browser tests use a separate temporary profile and close it afterward.

`assets/audio/audition.html` is a local, gesture-only listening page with biome and event controls. Serve the project normally and visit that path. The Listen button also resumes after Pause.

`node assets/audio/render-preview.mjs` launches a separate muted headless Chromium profile, checks real AudioContext gesture/lifecycle/event behavior, renders the **actual** score graph through OfflineAudioContext, exports an 82-second mono WAV (34 seconds of canopy and 12 of each other arrangement), and records waveform peak/RMS/finite/clipping checks in `signal-report.json`. The development renderer uses locally installed Chrome; it is not a game dependency. The WAV is an audition artifact, not downloaded or loaded by the game.

The first real render passed all five arrangements: peak 0.070–0.093, RMS 0.018–0.023 at the quiet default, zero nonfinite samples, zero clipped samples. Re-render after score changes; the JSON is the current numeric evidence.

`assets/audio/audition-short.webm` is an 18-second perceptual-audit excerpt of the **procedural fallback**: **14.0–32.0 seconds of the unmodified canopy mix** in `stillwild-score-preview.wav`. It contains the theme's second half, melodic rise, and return. `node assets/audio/make-short-audition.mjs` decodes that WAV and sends its unchanged mono PCM only to a MediaStreamAudioDestination; Chrome MediaRecorder encodes Opus at a requested 16 kbps. No normalization, gain, filtering or remix is applied; nothing is sent to hardware speakers. `audition-short.json` records exact source timing, file size, codec and a decode-back signal check. The model's attempted native audio-content view explicitly did not support audio input; this attempt did not provide a listening review.

Verification limits: numeric, schedule and rendered-signal checks do not establish the subjective beauty of the score or its balance on Tal's speakers. No human listening is claimed by the audio agent.
