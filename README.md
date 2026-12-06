# KitForge: CKC Custom Kit Creator

Design custom sports kits in the browser. Pick a sport, choose colours and patterns, add logos, sponsors, player names and numbers, then export a PNG or SVG.

- **Sports:** football, basketball, volleyball, rugby, ice hockey, cycling, esports
- **Garments:** shirt, shorts and socks where the sport uses them, front and back views
- **Design:** 15 patterns, full colour control, neck styles, sleeve and trim options, fabric shading, 12 quick styles, randomise and swap
- **Logos and sponsors:** upload PNG, JPG, WebP or SVG, or build a crest in the crest maker; drag, resize, rotate, flip, fade and reorder layers
- **Names and numbers:** curved name text, back, front and shorts numbers, 14 fonts, outline and spacing
- **Export:** PNG (1x to 4x), front and back sheet, SVG, save and load project files; autosaves in your browser
- **Shortcuts:** arrow keys nudge the selected layer (Shift for 10px), Delete removes a layer, Ctrl/Cmd+Z undo, Ctrl+Y redo

Uploaded images never leave your browser.

## Run locally

Static site, no build step:

```bash
npx serve . -l 3000
```

## Deploy on Vercel

1. Push this repo to GitHub.
2. In Vercel choose Add New, then Project, and import the repo.
3. Framework Preset: Other. Leave build command and output directory empty.
4. Deploy.

## Structure

```
index.html        page
css/styles.css    styles
js/data.js        sports, garment shapes, patterns, fonts, quick styles
js/render.js      SVG kit renderer
js/export.js      PNG and SVG export with embedded fonts
js/app.js         state, UI, drag and drop, undo
vercel.json       Vercel config
```

## Notes

- Fonts load from Google Fonts. Exports embed them, so the first export of each font needs an internet connection.
- On touch screens the kit preview captures touch so layers can be dragged. Scroll using the panel below it.

## License

MIT
