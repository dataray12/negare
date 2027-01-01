# Negaré

The Negaré portfolio: one walk through a 3D garden, with the work in eight places along the water.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev        # opens at http://localhost:5173
npm run build      # makes the finished site in dist/
npm run preview    # shows the finished site locally
```

To put it online, upload the `dist` folder to any static host.

## Change the content

| What | Where |
| --- | --- |
| Email, form address, Instagram, About text, skills | `src/content/site.js` |
| Titles, descriptions, case studies | `src/content/works.js` |
| Which pieces appear in which area, area texts | `src/content/areas.js` |

Fields set to `null` or `''` are not written yet. While you run `npm run dev` they appear in a dashed box marked **To write**. The live site leaves them out.

**Contact form.** While `formEndpoint` is empty, the button opens the visitor's email app with the message written to the address in `email`. To receive messages without that step, create a form at Formspree and paste its address into `formEndpoint`.

**New piece.** Put the image in your folder of originals, add its file name to the list in `scripts/prepare-images.mjs` and run `node scripts/prepare-images.mjs "path/to/that/folder"`. Then describe it in `works.js` and add its id to an area in `areas.js`. The garden shows as many logos as the Branding list holds. In the other areas each piece has a set position, in `src/areas/Places.jsx`.

## How it is built

- `src/world`: the garden. `layout.js` is the ground plan, `rail.js` the camera's path, `light.js` the hour of the day in each area, `Director.jsx` runs every frame.
- `src/world/bake.js`: draws the ground plan into textures. It runs in a background worker, so loading stays smooth.
- `src/areas`: how the work is shown in each place.
- The kettle and cup on the loading screen are in `index.html`, so they show at once. `src/ui/pour.js` raises the tea.
- `src/ui`: words, menu, viewer, contact form, and the simple page for browsers without 3D.
- `src/lib/sound.js`: wind, water, birds and music, generated in the browser. Off until the visitor turns it on.

The site picks a quality level for the device and lowers resolution when frames get slow. Add `?quality=low`, `medium` or `high` to the address to force one, and `?nogl` to see the simple page.

`node scripts/look.mjs <folder>` photographs the walk while a server runs on port 5199 (`npm run dev -- --port 5199`).

## Personal projects

Where Imagination Takes Form, Saral Chai and The Night Gardener come from `Samples/new`. The files' own records name AI tools (Claude, Ideogram), so each piece is labelled "made with AI" in `src/content/works.js`. Their texts are in `notes` in the same file. If the artwork is redrawn by hand, replace the image and then change the label and the "Made with" line.
