# Jibin Jose · Game QA portfolio

Personal career site: a static HTML, CSS and JavaScript page with GSAP, ScrollTrigger and Lenis for scroll animation. No build step.

A glowing molten-glass object rides down the page. It is drawn live in WebGL (`js/jelly.js`, ray-marched shapes that blend into each other) and directed by `js/stage.js`:

- it turns into an object for each section (`data-jelly="controller"` and so on, on the empty `.anchor` elements);
- each section's colour (`data-theme`) floods out from it as you scroll, and the accent colour of the page follows;
- it splits into a team of eight at GlobalStep (`data-split`), tilts toward the cursor, and reacts to typing and clicks;
- pull it hard and a bug tears off (`BUG-101`); drop it back on to close it;
- the hero box ("Give me a ___") rewrites the giant word and changes its shape.

Without WebGL it falls back to a flat 2D drawing; with reduced motion it stays still and the colours switch without the flood.

Run it locally with any static server, for example `python -m http.server`, then open http://localhost:8000.

Game art and trailers belong to SuperGaming, Gram Games / Zynga and Scopely.

## Witnesses

`js/witness.js`: original jelly characters (Sarge, Hatch, Bounce, Sunny) pop up beside each game's key art and tell short, made-up bug stories. Their bodies are soft (a ring of springs): poke, drag and tap them.
