# Wheel

## Vision

Wheel is a pottery studio stub: a spinning clay wheel in front of the camera, warm wood and clay stains, soft messy light. You drag to reshape a lathe profile that revolves into a pot mesh — the simplest honest pottery loop. A tools palette and clay color swatches support play; “Hand off to kiln robot” runs a short firing animation and drops the piece into an inventory list. Optional crude physics firing viz (heat glow, crack risk) stays stubby on purpose. The long-term feel is a cozy maker’s bench where finished ware accumulates and kiln drama stays playful rather than punishing.

## Play

```bash
npm install
npm run dev
```

Drag vertically on the spinning clay to push/pull the profile. Pick a tool and color in the side panel. Press **Hand off to kiln robot** to fire and collect inventory.

## Develop

```
wheel/
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  src/
    main.ts       # lathe pot, sculpt, kiln stub, inventory
    style.css
    vite-env.d.ts
```

## Roadmap

- Better profile editing (multi-band brushes, thickness)
- Kiln schedule presets and glaze layers
- Export fired meshes / glTF gallery wall
- Audio: wheel hum, water splash, kiln roar
- Coop “pass the pot” multiplayer shaping
- Real crack simulation based on wall thinness
