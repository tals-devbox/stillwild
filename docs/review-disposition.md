# Integration review disposition

An independent Gemini static review considered the app, menus, saves and audio lifecycle. It did not run the game. These are source findings and owner decisions; runtime release checks are recorded separately.

| Finding | Owner change / decision |
| --- | --- |
| Ending can retain charming/running values and repeat movement sound | `finish()` clears charming and horizontal velocity before entering the ending overlay. |
| Escape ignored when a pause-menu slider/checkbox holds focus | Keyboard filtering now protects text entry while allowing Escape and normal shortcuts from range/checkbox controls. |
| Continue initializes first-chapter audio before selecting the restored chapter; audio resume can delay Start | Set scene before unlock, start gameplay without waiting for device initialization, and resume/suspend the completed initialization according to the current mode. Promise failures are contained. |
| Tab does not toggle journal closed | Intentional: Tab navigates the journal's accessible controls; Escape, close and Back return to play. Game-mode Tab opens it. HUD behind menus is inert. |
| Sample toast denominator hardcoded | Uses the actual chapter sample count. All five current chapters contain four samples. |
| Ending audio remains suspended after a tab switch | Visibility return resumes the ending audio; gameplay remains deliberately paused after hiding until the player resumes. |

Player review separately found the unclear first encounter, small specimen contrast, journal footer clipping, descending-camera framing and the flat caterpillar bridge transformation. Teaching cues are now shared with simulation (`encounter.cue`), including a pre-charge jump cue, rather than duplicating timing rules in the UI. First guardian is a gentler teaching encounter; later creatures retain their distinct rhythms. Specimens have dark outlines, journal has a scrolling body and reachable footer, and the camera anticipates descent. Bridge surface artwork is being revised without changing collision or progression.

The performance investigation used an empty-page refresh control and separate renderer/audio/CSS isolation. The full-screen live SVG noise/blend and backdrop-filter combination stalled the Windows compositor. Removing that redundant layer restores animation while retaining painted and cached pigment texture. Causal attribution is to the isolated CSS/composition combination, not a claim that every use of blur or SVG noise fails.
