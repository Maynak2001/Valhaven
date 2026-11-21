# Artwork slots

Drop image files into `public/` with these names (`.jpg`, `.png`, `.webp` all work).
Any slot you leave empty falls back to a built-in illustration, or is hidden.

| Where it shows | File |
| --- | --- |
| Hero background (full screen) | `public/images/hero.jpg` |
| Characters under the hero buttons (transparent PNG) | `public/images/hero-art.png` |
| About section, right side | `public/images/about.jpg` |
| Crew section background | `public/images/crew-bg.jpg` |
| Rules / connect section, right side | `public/images/community.jpg` |
| Each player's big picture | `public/crew/<name>.jpg`, e.g. `player-1.jpg` (lowercase, dashes) |
| Each boss card | `public/bosses/<boss>.jpg`, e.g. `the-elder.jpg` |
| Screenshots grid (5 columns, shown only if the folder has images) | `public/screenshots/*.jpg` |
