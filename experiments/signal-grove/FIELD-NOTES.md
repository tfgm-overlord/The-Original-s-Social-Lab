# What the benchmark established

## Original question

Can a beginner learn why a machine gives a particular answer by changing the examples and watching a game world respond? The design starts with a child exploring an RPG. Introduce the terms after the player has seen the effect. Keep training local and implement model logic in Rust.

The early browser prototype measures a small CPU workload to budget training. Its synthetic classifiers can use different input features. The word lab introduces context. The map and PremConX turn disputed claims into incidents a player can inspect. TOJ records an observation. NJ links a possible interpretation and a next test to the observation. Preserve that distinction when bringing the journals to PC.

## Reproducible checks

1. In G1 train the same task with and without the relevant feature. The included test uses 100 seeds for each of three matched tasks, plus 200 comparisons with the feature disabled. The target is 461 correct out of 512 after 16 epochs. This is a fixed validation set. It cannot establish general learning or intelligence.
2. In G6 watch the scene before approaching a witness. Check that the journal distinguishes the visible clue from the suggested explanation. The earlier G5 version gives a comparison for the change from explicit encounters to live incidents.
3. In P1 read TEA twice. GO should still have one vote. FIX adds WAIT. At the tie, the train should stay parked. FM adds GO. Use LINE 01. The lights and train should activate. Restart to check the saved state.
4. Ask Sol why he waited. A broken door is information that a one-word history cannot represent. Ask the player what extra observation would change their prediction.

## Observation and limits

The original Windows run reached 3/3, GO 2, WAIT 1 and ONLINE. A player confirmed the game ran after the soundtrack repair. This supports the feasibility of the loop on one PC. It gives no measured frame rate, controller coverage, learning outcome or broad hardware guarantee. The public copy uses a portable launcher, optional music, a fixed Bevy version and a standalone package name. It has no original PC lockfile. Its dependency resolution can differ.

P1 reconstructs counts from three distinct report flags. It has no large language model, unrestricted model roster, hardware calibration or journal system. The browser versions contain earlier work worth porting. Future ideas include machine-aware inference, graph choices, tool connections, sound, voice, coding, image and video capabilities. These remain design requests. Keep the scope of each playable lesson explicit.

## Recovery notes

- On the tested Windows GNU setup, the linker split the physical compiler path at a space. A virtual drive alone failed. Placing the compiler itself in a path without spaces worked.
- A scene macro rejected the initial separator syntax. P0 uses explicit entity spawning instead.
- The first native soundtrack files contained a video stream before Vorbis. The decoder rejected them. Removing the video stream preserved the decoded audio and the user confirmed a successful run.
- Recordings, personal saves, hosting settings and local toolchains are excluded. For optional PC music place your own audio-only Ogg Vorbis files at pc/assets/reception.ogg and pc/assets/change.ogg. Use the first for exploration and the second for restored service. To repair a mixed Ogg file without encoding it again, use the command below.

      ffmpeg -i mixed.ogg -map 0:a:0 -vn -c:a copy clean.ogg

For G6 the original location cues live under dist/music. A1 and A2 expect rain.mp3, rush.mp3 and reply.mp3 in dist. Leave browser music off unless you supply local tracks. The public restore checks game code and excludes soundtrack assets.

## P2 design test

The player considered the block characters adequate for a benchmark and too crude for the game. Replace the shared box construction in pc/src/street.rs and the rigid part movement in pc/src/main.rs together. First design distinct silhouettes, hair, clothing, faces and walking cycles. Keep the same camera distance, street lighting and controls. Compare front, side and back views while standing and walking. Ask a player to identify all three characters without relying on accent colour. Record failures before expanding the district.

Keep the pixel signage, neon palette and reactive music. Make the permanent controls strip optional. Bring one G6 incident and its paired journals into the street before growing the map. The longer-term direction is an original cyber-psychedelic world that changes through exploration. Procedural expansion and a new animated title sequence remain open.
