# NEIL · Signal Grove 0.1

Open Signal-Grove.html in a current desktop browser. All code is embedded. No account, server, model download or internet connection is required. Use the landmark buttons or arrow keys. Visit Seed Lab first. The test measures generated inputs plus Rust inference on one CPU thread. It sets epochs per turn. Browser hardware hints are approximate. There is no GPU or VRAM detection.

Visit each beacon, name a companion and choose a graph. Train and test. Open the inference controls to change the inputs. Mint regions predict on. Purple regions predict off. If the score stalls, keep the old model and create another with a different feature. A companion earns a beacon at 461/512 correct or better after training.

The game imposes no roster count limit. The roster lives in memory with browser local storage for persistence. Storage limits and file-origin policies vary. Use Roster → Export all for backups. Import appends copies. The JSON holds each name, seed, task, graph, epochs, weights and progress. Use the same build for reloading. Benchmark again after each launch.

## Implementation

Rust implements independent logistic classifiers with optional product and squared-distance features, sigmoid inference and stochastic gradient descent on binary cross-entropy. Each seed generates 256 training cases. Each task uses a fixed 512-case validation split for feedback, not an independent final evaluation. Data is synthetic. The graph presets control which features reach the weighted sum. The browser manages the map, input, benchmark timing, rendering and serialization. The five weight slots are bias, X, Y, XY and X²+Y². Disabled slots do not affect inference.

## Rebuild

Install stable Rust with Cargo and Python 3. Run these commands in this directory.

    rustup target add wasm32-unknown-unknown
    cargo test
    python build.py

The build script embeds the compiled Rust module into index.in and writes Signal-Grove.html. It needs no Python packages. The optional check.py browser smoke test requires Playwright and Chromium.
