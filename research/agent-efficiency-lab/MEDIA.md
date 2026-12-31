# Proposed protocol: verified original media artifacts (AM01)

**Status: feasibility evidence only; no new media generation or automated integration claimed.** Creative artifacts are an applied research track for checking task state and detecting unacceptable outputs.

## Existing observed feasibility

On 27 December 2026, a separately executed Wan2.1-T2V-1.3B-Diffusers run completed 49 frames at 16 fps, 672×384, FP16, seed 271226, 25 denoising steps. Reported generation time 373.67 s; reported peak allocated GPU memory 4.481 GiB, which is not total GPU memory. Pinned revision `0fad780a534b6463e45facd96134c9f345acfa5b`. The output was silent. This is a single observed Kaggle T4 test, not a visual-quality or throughput benchmark. A separate ACE Music V1 Flash original instrument-only 30-second music test produced an audio file; retrieval and playback were manual. No synchronized video/music automation is established. Only cleared observation summaries are public here; original media files, private requests and any third-party weights are not included.

## Proposed video benchmark

Pin the Wan checkpoint and runtime. Define 12 original, synthetic scene prompts (no copyrighted references, identifiable people, personal or corporate footage), three predeclared seeds, matched quality/resolution/frame count/step settings. Test the same pipeline on a T4 baseline and a supported higher-memory GPU, recording setup, cold and warm generation, failure reasons, decoded frame count, runtime, dimensions, fps, output SHA-256, peak allocation, and estimated or measured cost per verified clip. Hash proves file identity, not that different devices must generate identical outputs. The planned 36 generations at the earlier single-run T4 time would imply about 3.74 T4 accelerator hours before setup or retries; do not extrapolate this to H100 performance. Use an initial capped compatibility/profile run before allocating the remainder.

For perceptual review, predefine a two-person independent rubric if reviewers are available (otherwise label single-rater exploratory): coherent perspective, stable object identity, contact and occlusion, camera/motion continuity, artifacts/flicker, and suitability to prompt. Technical decode success is not creative approval. Publish failed attempts alongside permitted samples and exact criteria.

## Artifact-state evaluation

An independently verified parent job receipt links immutable child task IDs, model revisions and source/output hashes; statuses include queued, running, completed, invalid, unsupported, and unknown. Unverified, missing or corrupt files cannot be labelled complete. Preserve source files; retries must reference the original job and have a cap. For a basic deterministic workflow replay, validate previously generated user-owned clips and audio and their technical durations before combining; report replay as assembly, not fresh model inference or soundtrack alignment. Prioritize only video for the initial public hardware grant experiment and avoid unsupported promises about audio model licensing or provider APIs.

[Wan model card and license](https://huggingface.co/Wan-AI/Wan2.1-T2V-1.3B-Diffusers); [ACE Music source and model materials](https://github.com/ACE-Music/ACE-Music-V1-Flash). ACE weights are subject to separate community licensing; confirm terms before any publication or redistribution. No protected music reconstruction; original prompts/assets only.
