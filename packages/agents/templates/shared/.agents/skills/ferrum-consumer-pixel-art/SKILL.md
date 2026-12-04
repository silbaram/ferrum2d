---
name: ferrum-consumer-pixel-art
description: Use when creating or validating pixel sprites, frame tags, tile atlases and pixel-perfect presentation in a Ferrum2D consumer game. Do not use for engine internals or image-generation services.
---

# Ferrum Consumer Pixel Art

## Scope

Read `.agents/harness/ferrum-game-presentation.md` and the project's scene, manifest and SDK version. Create game assets only when requested. Draw new sources in the Ferrum dot editor or edit the project's existing source; Aseprite is not required. Keep the editable `.pixel.json` source and explicitly register its PNG, manifest or scene bundle. The dot editor can export forward, reverse and ping-pong tags to runtime animation clips.

Choose the palette, tile size, pivots and durations before drawing. Preserve transparent RGB and alpha. Do not enlarge the source with interpolation; scale at display time. Match normal maps to the source UVs and frames, using sRGB for color and no color conversion for normals. Regenerate normals after source edits.

## Validate the source

When the generated project contains `scripts/ferrum-pixel-assets.mjs`, put the profile in `public/assets/pixel-art.profile.json`. Adapt the palette and paths to the actual sprite:

```json
{
  "format": "ferrum2d.consumer.pixel-art-profile",
  "version": 1,
  "scale": 3,
  "filter": "nearest",
  "palette": ["#00000000", "#ffffffff"],
  "assets": [{"source": "public/assets/hero.png", "tileWidth": 16, "tileHeight": 16}]
}
```

Run `npm run ferrum:asset-validate -- --profile pixel-art`. The normal asset check also picks up this profile. If an older generated project lacks the command or script, check a supported generator update instead of importing tools from the engine repository. Use non-interlaced RGBA8 PNGs up to 2048 pixels per side and 16 MiB; convert other PNG formats explicitly and compare the result. Palettes contain 1–256 exact RGBA colors including transparent RGB. Each asset may override the palette. Tile dimensions must divide the image, or declare atlas frames with padding and extrude. The validator checks integer, nonoverlapping content rectangles, reserved padding and duplicated border pixels. It reads only the declarations and PNG files, not the running renderer or camera.

## Verify in the game

Use only the public `@ferrum2d/ferrum-web/core`, `/authoring` and `/labs` subpaths. Use integer scaling (1–16) and nearest filtering. Check the actual camera, render textures and atlas edges at more than one device pixel ratio. Exercise movement, rotation, animation and lighting. Run the project's smoke and build. A passing profile validation is not runtime evidence. Report the source, generation command, validation result and screenshots.
