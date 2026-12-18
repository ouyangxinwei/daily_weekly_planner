# Concept Art Asset Register — Pixel Hero

Status: concept-art files have been generated in this ChatGPT work session, but the original PNG binaries have **not yet been uploaded to this repository**. This document records the intended asset locations and the approved visual direction so the work is not confused with production-ready sprites.

## Approved visual direction

- Style: Premium Fantasy Pixel Art.
- Base: classic fantasy adventure.
- Effects: restrained epic/magical-fantasy accents, especially for elite monsters and the final boss.
- Hero: refined proportions, clear silhouette, detailed clothing and weapon, expressive animation.
- Monsters: match the hero's pixel density and finish; preserve distinct silhouettes and behaviors.
- Quality priority: do not reduce character or animation quality merely to increase the number of monsters.

## Intended concept-art files

When the original PNG files are uploaded, place them here:

- `characters/hero-design-v1.png` — generated hero character design sheet.
- `monsters/monster-design-v1.png` — generated monster design sheet.

## Production-use distinction

These concept sheets are visual references, not game-ready sprite sheets. They contain presentation layouts and are not yet separated into animation frames. Before runtime use, create production assets with transparent backgrounds and consistent frame dimensions, then export sprite sheets/metadata for PixiJS.

## Planned runtime asset structure

```text
assets/
  concept-art/
    characters/
      hero-design-v1.png
    monsters/
      monster-design-v1.png
  sprites/
    hero/
    monsters/
    bosses/
  maps/
  effects/
  ui/
  audio/
```

## Current limitation / next asset step

The generated PNGs are available in the current work session, but the connected GitHub write operation available here can create text files and Git blobs only when the binary bytes are supplied as base64. The original image binaries have not been committed yet. Do not mark the concept-art image upload as complete until both PNG files are visible in the repository and their file URLs have been verified.
