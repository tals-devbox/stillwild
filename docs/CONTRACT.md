# Stillwild — integration contract

New original 2D browser platformer. Initial work window 1 December 2026 15:32–18:32 UTC; Tal extended it at about17:24UTC by three hours from that message, replacing the original stop with20:24UTC. Rootsong stays paused. Personal game, ~15 minute first play; complete route and ending required. Original painted toxic ecology, empathy instead of combat, no copied characters/assets.

Root owns app/UI/input/deployment/assets integration. Engine agent owns src/simulation.js + src/levels.js + tests/simulation.test.mjs. Renderer agent owns src/renderer.js and its canvas-generated reusable art. Audio agent owns src/audio.js and audio assets/docs. Do not edit another owner's files. ES modules, browser Canvas2D, no runtime CDN/dependencies.

## Engine public API (freeze now)

export createGame(saved = null), updateGame(state, input, dt), serializeGame(state), restartCheckpoint(state), getObjective(state). Export LEVELS from levels.js. dt seconds <=1/30 (root fixed 1/120 preferred). Input {left,right,jump,jumpPressed,charm,interact,interactPressed,down}. No DOM/audio/render calls. Root consumes and clears state.events array of objects {type,x,y,text?,kind?}.

state: {time,levelIndex,level,player,platforms,insects,samples,energyPickups,checkpoints,particles,events,stats,finished,chapterTitle, message, messageTime}. level {id,name,width,height,palette,index,exit:{x,y},...}. player {x,y,w,h,vx,vy,facing,grounded,energy,maxEnergy,invulnerable,charming,charmPhase,anim,dead?,...}. x/y are top-left, positive y down. Platform {id,x,y,w,h,kind,oneWay?,active?,...}. Insect {id,x,y,w,h,type,state:'wary'|'warning'|'attack'|'recover'|'calm',calm:0..1,phase,dir,telegraph?,...}. sample {id,x,y,collected,name,kind}. pickup {id,x,y,collected}. checkpoint {id,x,y,active}. state.stats {samples,calmed,deaths,playTime}. State should carry enough readonly design metadata for graphics/UI. Engine may add fields but communicate any API change immediately.

Gameplay: forgiving coyote/buffered variable-height jump, acceleration/deceleration, hazards/checkpoint restore, energy drain gentle not punitive; safe refills; clear insect telegraphs and recovery windows. Holding charm near a recovering insect builds calm, attacking windows require dodging. Calmed wildlife never hurts; some follow; at least one giant segmented caterpillar becomes a real bridge/moving platform to cross a mandatory chasm. Five coherent chapters with reachable samples and clear exit requirements, final restoration and ending. Save serializable discovery/progression/checkpoints; no permanent softlocks or lose sample progress on ordinary fall.

## Renderer

export createRenderer(canvas, assets) returning {render(state, dt), resize(), camera, destroy?}. Render handles camera/world/characters/effects only, full logical viewport canvas CSS size. assets is key->Image map, can be empty initially. Keys planned: canopy, marsh, chasm, crown, hero (transparent) and flora (transparent). Graceful illustrated Canvas fallback required during loading; final backgrounds should visibly consume generated paintings. Expose camera {x,y,zoom}. Root owns DOM HUD/title/pause/journal/ending. Render can add viewport-space subtle atmosphere but never mutate progression. world units based on player ~30x62, 1280x720 reference viewport. Painterly non-geometric materials, strong atmosphere/depth, beautiful original silhouette hero/animated insects. Avoid obvious repeated circles/rectangles as final visuals.

## Audio

export createAudio() returning {unlock(), setScene(levelIndex), update(state,dt), event(event), setMuted(bool), setVolume(0..1), suspend(), resume(), destroy?}. Original composed ambient score (warm bowed tones/flute/bell/melodic motif, not constant random tones), distinct biome arrangement, organic nature texture, soft footfalls and charm call/response, damage/refill/collect. Begins only after explicit player Start gesture, quiet by default; stops/pauses on hidden/pause. No autoplay nuisance. No external licensed downloads without explicit provenance. WebAudio synthesis + optional rendered music assets is allowed; verify signal/timing and listen when capable.

Early complete rough route+renderer skeleton within first45min; integrated playable within60min. Remaining two hours for art/feel/pacing/testing/deploy. These internal checkpoints do not lower requested final quality.
