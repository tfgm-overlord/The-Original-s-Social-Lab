# NEIL · Signal Grove — After Dark

**Resume at P1, Rainline 01.** The native 3D benchmark reached a running train. The character art is still a placeholder. The next task is to distinguish the player, Ira and Sol at ordinary playing distance. Keep the existing street and controls as a comparison.

[PC source](pc/src/main.rs) · [Scene and characters](pc/src/street.rs) · [Design and evidence](FIELD-NOTES.md) · [Checkpoint hashes](versions.json)

## Choose where to resume

| ID | What you can return to | Where to look |
| --- | --- | --- |
| G1 | Original standalone Signal Grove. Test the machine, create a companion, choose features, train and export a roster. | [Rust classifier](history/G1/src/lib.rs) |
| G2 | Guided school with short lessons about words, context and the machine budget | [Lessons](history/G2/lesson.js) |
| G3 | Word companions and learned next-word patterns | [Word lab](history/G3/lesson.js) |
| G4 | Walking between towns, interiors and NPCs | [Map](history/G4/world.js) |
| G5 | PremConX encounters, The Original’s Journal (TOJ) and Neil Journal (NJ) | [First journal implementation](history/G5/continuity.js) |
| G6 | Observe an incident in the world, look for clues and compare a witness account. Location music cues. | [Live incidents](history/G6/continuity.js) |
| A1 | After Dark changes the setting to a neon railway district with a rotating view and music cues. | [First street](history/A1/dist/street.js) |
| A2 | Explore at street level, collect lamp examples, train with the Rust module and revisit paired observations. | [Street](history/A2/dist/street.js) and [Rust](history/A2/engine/src/lib.rs) |
| P0 | Native rendering check with two coloured towers | [Bevy example](pc/examples/towers.rs) |
| P1 | Rainline 01. Third-person camera, two moving couriers, three reports, one train and one local save. | [PC](pc/) |

G1–G6 and A1–A2 follow the saved versions of two separate Sites projects. G1 also matches the standalone HTML export byte for byte. P0 and P1 are local milestones. The PC is a separate implementation. Browser rosters, music, journals and progress do not migrate to it automatically.

## Run the PC benchmark

Use a current stable Rust installation with Cargo and a desktop that supports Bevy 0.19.1. From this directory run the following commands. The first tests rendering. Close that window before the second.

    cd pc
    cargo run --example towers
    cargo run --bin rainline

Windows users with Cargo on PATH can open pc/Play.cmd directly. This portable launcher does not install a compiler. Existing F15 users can keep using the installed Start-Rainline.cmd for the original build. Keep that working installation separate from this checkout.

Move with WASD or the left stick. Hold right mouse and drag, use arrows or move the right stick to turn. Shift or B runs. E or the lower face button interacts. M toggles music. Follow TEA, FIX and FM. Ask the gold machine under LINE 01 for a prediction after each report. For a fresh run, close the window and rename pc/line-01.save.

## Restore a browser version

Use Python 3.9 or later from this directory. Replace A2 with any G or A ID. Use a different port for each version to isolate browser storage.

    python restore.py A2
    python -m http.server 8012 --bind 127.0.0.1 --directory restored/A2/dist

Open http://127.0.0.1:8012/ in a browser. Stop with Ctrl+C. For G1 you can also open restored/G1/dist/index.html directly. Use the server for A2 because the game fetches its WebAssembly module. Local play starts with separate browser storage. Export any roster or journal you care about from the original site first.

## Verify or continue development

    python restore.py ALL
    node test-web.mjs

The restore script layers only changed source files from each numbered folder, embeds the matching archived Rust module and checks every restored file against versions.json. Windows checkouts must preserve LF endings. Each commit ID in the manifest belongs to its source Site. The test parses scripts, instantiates available modules and replays G1’s classifier checks. It does not simulate a full browser session.

Copy a restored checkpoint to a new working directory before editing it. The restore command refuses to replace changed files. To rebuild G1–G6 install the wasm32-unknown-unknown Rust target and run python build.py from the copied folder. G1 writes Signal-Grove.html at its root. Later builds write dist/index.html. For A2 run cargo build --release --target wasm32-unknown-unknown inside engine and copy target/wasm32-unknown-unknown/release/grove.wasm to the sibling dist folder. A1 uses plain JavaScript.

Record the next milestone as P2 with its starting commit, controls, observed results and unresolved defects. Keep P1 available as the baseline.
