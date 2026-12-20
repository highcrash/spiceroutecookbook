**Spice Route: Cookbook by Aupee** is a private recipe book for a home kitchen. It should feel like a well-loved notebook with a bold road sign on the cover: warm paper, confident red, black type, and a road that leads from a rough note to a dish on the table. Build every screen phone-first, for one hand, in a kitchen.

## 1. Brand essence

- **Promise:** "Write it the way you cook it." Banglish, Bangla and English are all first-class: *ek chimti lobon*, *2 cha chamoch morich*, *poriman moto peyaj*.
- **Personality:** warm, practical, a little playful (the road sign, the signpost), never fussy.
- **The road metaphor:** a recipe is a route. A note → a recipe → a cook list → shopping → cooking → a meal. Use route words in copy where they are natural ("Next stop: shopping"), and never more than once per screen.

## 2. Voice and copy

- Talk to the cook as "you". The app never says "we". Short sentences. Sentence case for buttons and titles ("Read recipe", not "READ RECIPE"). UPPERCASE only in the `eyebrow` style.
- Keep the cook's own words. Show `raw` ingredient text as written, and the understood version beside it: "2 cha chamoch morich → Chilli powder · 2 tsp".
- Ingredient names show all three forms where there is room: **Onion** · Peyaj · পেঁয়াজ. English first, then Banglish, then Bangla in `ink-muted`.
- Be honest about guesses. Mark an estimate with "≈", like "≈ 12–14 medium peyaj". Questions end in "?": "Did you mean Kacha morich?"
- No emoji in UI copy. Status uses the glyphs ✓ ≈ ? and + with a word.
- Real examples:
  - Primary actions: **Read recipe** · **Add to cook list** · **Start cooking** · **Mark shopping done**
  - Empty book: "Your book is empty. Write or snap your first recipe."
  - AI limit: "AI limit reached for this month. Type the recipe, or ask the admin to raise the limit."
  - Reminder: "Shopping for Christmas dinner is due tomorrow (22 Dec)."

## 3. Logo

The mark is a **spice-red octagon (a road sign) holding a white flame-bowl**. The wordmark **SPICE ROUTE** is set in a distressed stencil face on a signpost pole, with the tagline **COOKBOOK BY AUPEE**. All files are in the **Logos** asset group. Always use those files; never retype or redraw the wordmark.

| Version | File | Use it for |
|---|---|---|
| Stacked | `spice-route-stacked.svg` | Login screen, splash, About. The default when there is vertical room |
| Stacked reverse | `spice-route-stacked-reverse.svg` | On `ink`, `road` or a dark photo. White wordmark, `road` pole |
| Horizontal | `spice-route-horizontal.svg` | Desktop header, printouts, the shopping-list share image |
| Horizontal reverse | `spice-route-horizontal-reverse.svg` | Horizontal on dark or on the gradient |
| Icon | `spice-route-icon.svg` | App icon, favicon, PWA, the phone top bar (28px), loading spinner frame |
| Signpost | `spice-route-signpost.svg` | Playful alternate for empty states and the 404 page. Never in the app header |
| Gradient lockups | `stacked-gradient.png`, `horizontal-gradient.png` | Reference artwork for the splash / share cards: reverse logo on the route gradient |

Rules:
- **Clear space:** keep a margin around the logo equal to the height of the "S" in SPICE (the icon: ¼ of its width). Nothing enters it.
- **Minimum size:**
  - Icon: 24px on screen; 32px when used as a button.
  - Horizontal: 140px wide.
  - Stacked: 96px wide. Below that, use the icon alone.
- **Backgrounds:**
  - The light versions go on `surface`, `surface-warm` or `road-dash`.
  - The reverse versions go on `ink`, `road`, dark photos, or the route gradient.
  - The octagon is always `spice-red` with a white flame. Never recolour it.
- **Don't:**
  - stretch, rotate or outline it;
  - put the wordmark in another font;
  - put the colour octagon on a red or pink field;
  - put the full logo on a busy food photo (use the icon in a white disc instead);
  - animate the letters.
- In the app, the top bar shows the **icon + "Spice Route"** set in `h3`. The full wordmark is kept for the login screen and the splash.

## 4. Colour

Every value is a token in `tokens.json`. Use tokens, never hex, in code.

**Core palette, taken from the logo file:**
- `spice-red` (#D72F28): the octagon.
- `ink` (#000000): the wordmark.
- `road` (#2E2B2B): the pole and road.
- `road-dash` (#FFF3D9): the lane dashes.
- `pole` (#D9D9D9): the light pole.

**The route gradient**, sampled from the gradient lockups:
- `route-blue` #5170FF → `route-violet` #A76BE1 → `route-pink` #FF66C4.

**Proportion on a typical screen:**
- 60 % `surface` / `surface-warm`
- 25 % `ink` + `road`
- 10 % `spice-red`
- ≤ 5 % gradient colours

Rules:
- **Octagons** (badge, Add button, icon) always use `sign-red` + `on-sign` white, so they look identical in light and dark.
- **Primary actions** are `spice-red` fills with `on-spice-red` text. There is **one** red primary button per screen. Secondary actions are `ink` outline buttons.
- **Recipe colours in cook lists:** each selected recipe takes the next stop of the gradient. With more than 3 recipes, interpolate evenly along route-blue → route-violet → route-pink, in list order. Ingredient bars show those colours as segments. Text on those fills uses `on-route`, never white.
- The **gradient as a background** is only for the splash screen, share cards and the cook-list hero. On those it always carries a reverse logo or `on-route` text. Never use gradient text, gradient buttons or gradient icons.
- **Status colours carry a glyph and a word as well as colour:**
  - `ok` ✓ matched / saved
  - `suggest` ≈ ? estimate / suggestion / due
  - `danger` delete / error
  - `ok` is a teal-blue on purpose, so matched vs error is never red-vs-green.
- `danger` is darker than `spice-red`. Never use `spice-red` to mean an error.
- **Dark theme ("Kitchen night"):** the same tokens. Cook mode defaults to dark, with `road` as its ground. In dark, red text on `surface-raised` uses `spice-red-deep`.

## 5. Typography

- **Figtree** (`--font-sans`) is the one UI typeface: a clean, friendly geometric sans with open shapes that reads well on small phone screens. The variable files are in `fonts/`, with weights 300–900 and italics (Open Font License).
  - Use 400 for body, 600 for amounts and labels, 700 for section titles, 800 for `display` and `h1`.
  - The `eyebrow` style is Figtree 600, uppercase, tracked +0.14em, echoing the logo tagline "COOKBOOK BY AUPEE".
- **Bangla fallback:** Figtree has no Bengali letters and no ৳ sign. `--font-sans` falls back to **Hind Siliguri** (Google Fonts, 400–700), so *Peyaj · পেঁয়াজ* and "৳ 620" still render cleanly in the same line.
  - Mark Bangla runs with `lang="bn"`. Bangla text on photos or small labels goes one step bigger and one weight bolder than the Latin beside it (e.g. 16px 700 for a 14px 600 Latin meta line).
  - Never set a whole screen in Hind Siliguri.
- The distressed **SPICE ROUTE** face lives only inside the logo files. Never set UI text in a distressed or stencil font.

**Scale (phone):**
| Style | Size / line height / weight | Use |
|---|---|---|
| `display` | 32/36, 800 | Hero titles |
| `h1` | 24/30, 800 | Screen titles |
| `h2` | 20/26, 600 | Recipe sections |
| `h3` | 17/24, 600 | Groups and cards |
| `body` | 16/24, 400 | Reading text |
| `body-strong` | 16/24, 600 | Amounts |
| `small` | 14/20 | Metadata |
| `caption` | 12/16, 500 | Pills and nav |
| `cook-step` | 22/32, 500 | Cook mode |

- Body and inputs never go below 16px.
- Numbers in amounts and costs use `font-variant-numeric: tabular-nums`. Taka is written "৳ 620"; ranges use an en dash: "7–8 pcs".

## 6. Shape, motifs and layout

- **Octagon:** the signature shape. Use it for the app icon, the bottom-nav Add button, and the **servings badge** on recipe cards. Every octagon is a road sign: a `sign-red` face, `on-sign` white text, and on photos a 2.5px white ring. It is the same in both themes. Never put dark text in an octagon, and don't use it as a general container.
- **Road band:** `road` with `road-dash` dashes (`road-band.svg`). Use it as the divider between "plan" and "cook" phases. It also appears as the cook-mode progress bar (dashes fill in as steps finish) and as the top edge of the bottom sheet that starts cooking. At most one per screen.
- **Signpost arrows:** the two arrows of the signpost logo. Use them for "next step" and "previous step" in cook mode, and in the signpost empty-state art. Not as general icons.
- **Corners:**
  - `radius-md` (8px) for buttons and inputs
  - `radius-lg` (14px) for cards and photos
  - `radius-pill` for chips and the stepper
  - The rest of the brand is square-edged and bold, so never round beyond these.
- **Spacing:** a 4px base. Use `space-4` (16px) side gutters on phones and `space-6` between recipe sections.
- **Touch:** every tappable control is at least `touch` (48px) tall.
- **Layout:**
  - Bottom navigation is `nav-height` (64px) + safe area, with 5 items: Book · Add · Cook lists · Shopping · More. Add is the centre `spice-red` octagon button.
  - One column below 768px. Two panes (list + detail) at 1024px+.
- **Elevation:** `shadow-card` on cards in light; `surface-raised` colour in dark. Use `shadow-float` for the Add button and sheets only.

## 7. Imagery

- **Real dishes only:** the cook's own photos, natural light. Never stock photos or illustrations of food.
- **Crops:** 4:5 portrait for recipe photo cards (with a bottom scrim), 1:1 for list thumbnails, 16:9 for the recipe cover, with a `road` scrim over the bottom 40 % and the title in white `display` on the scrim.
- With no photo, the card shows a `road` panel with `spice-route-icon.svg` at 22 % opacity and the same white text. Never a grey box.
- Reference shots are in the **Imagery** asset group: `greek-salad.jpeg` (the photo style to aim for) and `handwritten-stock-note.jpeg` (a typical source scan).
- **Handwritten source scans** show as small paper thumbnails, tilted −2° with `shadow-card`, under "Original notes".

## 8. Iconography

- **Lucide** outline icons (lucide.dev), 24px, 1.75px stroke, `currentColor`, rounded joins. This is an intentional addition: the logo file has no icon set. Lucide's round line weight sits well beside Figtree.
- **Core icons:**
  - book-open (Book), plus (Add), list-checks (Cook lists), shopping-basket (Shopping), menu (More)
  - camera, image-plus, chef-hat (Start cooking), timer, flame (Spicy label), link (sub-recipe), sparkles (Read with AI), check, pencil, trash-2, list-plus (add to a cook list)
- Icons are never the only label on primary actions: pair them with text. Icon-only buttons have an accessible name.
- No emoji as icons.

## 9. Components

The live previews are in **Components**:
- **Button:** primary `spice-red`, secondary ink outline, quiet text.
- **Chip:** labels and filters.
- **RecipeCard:** a full-bleed photo card with the title and time on a dark scrim, a white add-to-cook-list button (`list-plus` icon) top right, and the octagon servings badge top left.
- **ServingStepper**
- **IngredientLine:** raw text + understood amount + link status.
- **CookListBar:** per-recipe gradient segments for one ingredient.
- **PrepTask:** batch prep row with practical units.
- **NutritionPanel:** kcal and macros per serving, with ≈ when estimates are included.
- **BottomNav**

## 10. Motion

- 150–200ms ease-out for presses, sheet slides and tab changes. Nothing bounces.
- The servings number cross-fades on change, so amounts don't jump.
- Under `prefers-reduced-motion: reduce`, every transition is instant.

## 11. Accessibility

- Text pairs meet 4.5:1 in both themes (see each token's note). The exception: `route-blue` text in light is 4.1:1, so use it only at 16px semibold or underlined.
- **Focus:** a solid 3px `focus-ring` outline with a 2px offset on every control. It is ≥ 4.1:1 on every surface.
- Status is never colour alone: glyph + word.
- Bangla text gets `lang="bn"` so screen readers switch voice.
- Cook mode keeps the screen awake, and supports landscape and big text.

## 12. App icon and PWA

- **App icon:** `spice-route-icon.svg` on a white tile (maskable, the octagon at 80 % of the safe zone). Export at 192px and 512px, plus the favicon at 32px and 16px. Below 24px the 3 small inner flames may merge; keep them.
- `theme_color` `#D72F28`, `background_color` `#FFFFFF`.
- **Splash:** the `road` ground with `spice-route-stacked-reverse.svg` centred.
