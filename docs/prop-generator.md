# New props from Elsa's ideas

When Elsa invents something new ("en drake med paraply"), it becomes a prop in the show's style.

## The flow

1. **Idea → SVG.** An AI model writes the prop's SVG from the template below. Today that's Claude in this session; later it can be automated with a Claude API key.
2. **Style check + add:** `npx tsx tools/add-prop.ts <id> "<svenskt namn>" <file.svg>`.
   The check (`src/props/lint.ts`) only accepts:
   - simple shapes
   - the show's palette
   - the navy outline `#2B2D5C` at 2.5–14 units
   - the right scale
   - no links, scripts or animation

   If the prop passes, it's added to `src/props/generated.ts`.
3. **Use it in a script:** `{ "type": "prop", "id": "drake", "prop": "drake-med-paraply", "x": 0.6 }`. Props can glide (`tween`), be held (`attach`), be dropped (`drop`) and be hidden (`hide`).

Example: `design/props/drake-med-paraply.svg` was made and added exactly this way.

## Prompt template

> Draw a children's-show prop as SVG **inner markup** (no `<svg>` wrapper) for the show *Elsas Vinterland*.
> The prop: **{IDEA}**.
> Rules:
> - Style B "Mjuk & rund": round, soft, friendly shapes; nothing scary or sharp.
> - Every main shape gets `stroke="#2B2D5C" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"` (details: width 3–4).
> - Use only these colours: {PALETTE from src/props/lint.ts}. One flat shade tone, light from the upper left. No gradients unless needed.
> - The prop rests on y = 0 and is centred on x = 0, at character scale: a carrot is ~65 units long, a basket ~180 wide. Keep all coordinates within ±300.
> - Only `g`, `path`, `circle`, `ellipse`, `rect`, `polygon`, `line`. No text, images, links or animation.
> - If it has a face: navy oval eyes with one white highlight and soft pink cheeks (`#FF9FB3`), like the characters.
