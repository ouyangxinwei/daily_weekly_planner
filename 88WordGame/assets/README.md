# Game Assets

This directory is the single source of truth for runtime game assets used by both the visual demo and the evolving game.

## Directory map

- `tilesets/` — terrain and ground tile sheets.
- `sprites/characters/` — player and friendly character sprite sheets.
- `sprites/monsters/` — enemy and boss sprite sheets.
- `sprites/environment/` — trees, plants, rocks, props, and other world objects.
  - `idylwild-foliage.png` — CC0 Idylwild foliage atlas, currently used by the forest demo for tree, bush, and flower sprites (240×320).
- `effects/` — combat, magic, hit, and environmental effect assets.
- `maps/` — map and level data (JSON and related files).
- `audio/` — music and sound effects.

## Rules

1. Keep source images and runtime-ready assets in the appropriate folders; do not embed large art assets as data URLs in HTML.
2. Use transparent PNG for pixel-art sprites unless a format is deliberately chosen for a documented reason.
3. Keep sprite sheets on a documented frame grid with consistent frame dimensions and animation names.
4. Use paths relative to the game page so the same assets work on GitHub Pages.
5. The current visual demo may temporarily retain procedural PixiJS drawing as a fallback. Replace elements incrementally with files from this structure; do not break gameplay while assets are being added.
6. Keep concept references in `concept-art/`; do not load concept art as runtime assets unless explicitly prepared for that purpose.

The tiny `tilesets/upload-test-grass.png` file is an upload-pipeline test, not final game art.


## Terrain TileSet adoption (A2)

The A2 candidate evaluation is documented in `../docs/development/forest-tileset-research-2026-12-18.md`.

- Preferred source: reodesuxz, Free Pixel Top-down Forest and Village Tileset (16x16).
- CC0 fallback: Shade, Free 16x16 Puny World Tileset.
- Visual alternative: Pixel Moss, MistRain Isle (free starter / paid full pack).
- Do not mix packs casually. Prefer one coherent source for ground, path, water, shore, bridge and foliage.
- Use 16x16 logical tiles, nearest-neighbor sampling, integer scaling and pixel-aligned positions.
- The selected ZIP has not yet been downloaded or imported; no runtime asset is claimed as integrated.
