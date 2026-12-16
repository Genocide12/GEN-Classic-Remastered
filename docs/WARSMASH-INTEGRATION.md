# Warcraft III / iCCup integration

2026-12-16. The procedural demo is rejected. This branch builds the upstream browser port, not a new game.

## Source and build
- https://github.com/ErikSom/WarsmashModEngine/tree/HTML
- License: AGPL-3.0 (retain upstream notices; provide corresponding source when distributing the engine).
- GitHub Actions: `.github/workflows/warsmash-build.yml`. It clones HTML, records the resolved commit, compiles `:html:buildWeb` and checks the output. The first run uses a moving branch for discovery; pin its exact commit once the build logs are available.
- Output: `html/build/dist/webapp`. Do not deploy until the build succeeds and distributable content has been reviewed.
- https://warsmash.pages.dev/ is the independent upstream demo, not our finished product.

## Asset and map acceptance
Use lawfully obtained classic Warcraft III MPQs; do not commit them, Blizzard executables, keys, or third-party installer archives. Keep private user assets in browser OPFS. Browser upload/extraction is documented by upstream; version 1.26a support in this specific browser branch must be demonstrated.

Test the official unmodified iCCup map (version to verify; no guessed filename or hash). Record SHA-256, origin, exact engine commit, browser and OS. Verify import, menu, map load, JASS/natives, hero selection, movement/turning, spells, items, shops, combat and original visuals/audio. Compare to the original client with reproducible tests. Then test a private 1v1 and 5v5; measure actual latency and sync. No claim of access to official iCCup servers without separate documented compatibility and authorization.

## Known blockers
Previous client downloads failed from this environment and a MediaFire GitHub runner received HTTP 403. No original game archive has been obtained. Engine source checkout is not equivalent to obtaining Warcraft game data. Do not execute repack installers or publish proprietary assets. No paid services authorized.

## Completion gates
1. Upstream checkout/build succeeds.
2. Legitimate asset staging works on Windows/macOS desktop browser.
3. Original iCCup map starts, with documented parity gaps.
4. Actual network match verified.
5. Integrate and release only validated browser launcher features.
