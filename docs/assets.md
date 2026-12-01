# Original asset provenance

Stillwild uses new original assets made for this game. The four environment paintings, transparent botanical cutouts, insect atlas and moss ledge were created with OpenAI image generation. Exact production prompts are retained in [art-prompts.json](art-prompts.json). The cleaner insect atlas is an image-generation edit of the first atlas, retaining the original anatomy and improving the exterior transparency.

The original PNG paintings remain in `assets/`. Runtime backgrounds use JPEG derivatives with identical dimensions, encoded at quality 94 using Windows System.Drawing: canopy 618,994 bytes, marsh 779,463, chasm 682,493, crown 770,054. This is technical re-encoding, not a separate illustration. Transparent art remains PNG.

`src/renderer.js` draws the explorer, articulated poses, moving feelers/wings/legs, field instruments, specimen vials, particles, heartwood and supporting vegetation. It consumes the paintings in parallax layers and places painted ledges against the actual collision surface. The sleeper bridge uses cropped painted leaf armour segments with a fixed traversable back and separately moving belly/legs.

The original leaf icon is retained as SVG and a Windows ICO derivative for the desktop shortcut. No Nausicaä, ABZÛ or other film/game artwork, characters, sound recordings or music were imported.

Four new instrumental music tracks were generated with Eleven Music v2 through Higgsfield. Their prompts, durations and generation identifiers are in [music-provenance.json](music-provenance.json). The original synthesized fallback score, ambient sound, soft footsteps, charm responses and gameplay cues are implemented in `src/audio.js`; see [audio.md](audio.md) for the arrangement and verification limits.

The explorer now uses two new transparent painted puppet sheets: `hero-core.png` (1254×1254, four cells) and `hero-limbs.png` (1536×1024, eight cells). Native articulated drawing remains a complete loading/missing-file fallback. `src/paint.js` calibrates the actual source joints and boot soles; fixed-length kinematics, integrated stride phase and world-space stance planting preserve continuous motion. No animation frames or characters were borrowed.

`heartbloom.png` is a new transparent two-state atlas of the same braided root filter, dormant and restored. Runtime preserves the common root anchor and natural aspect ratio, blends the opening crown, and adds local water/motes. Its prompt is retained with the character prompts in `art-prompts.json`. These images were generated with the built-in OpenAI image-generation tool and saved into this project; the originals remain unchanged.
