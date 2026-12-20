The recipe card is a full-bleed photo card: the dish photo fills the card, the title and time sit on a dark scrim at the bottom, a white add-to-cook-list button (list-plus icon) is top right, and the octagon servings badge is top left.

- **You provide:**
  - the cover photo (object-fit cover; set `object-position` to keep the food in frame)
  - the title, in English or Bangla (`lang="bn"`)
  - a meta line (time · kcal per serving)
  - the yield (servings "4", or a quantity "3L")
  - the recipe id for the + action
- **Shape:** portrait 4:5, `radius-lg` corners, `shadow-card`. Two columns on phones with a `space-3` gap; 3–4 columns on tablet.
- **Text:** pure white with a soft shadow (Figtree 700 18px title, 600 14px meta), on a black scrim that runs from transparent at 38 % height to 90 % black at the bottom, so it stays readable on any photo. Never put text on the bare photo.
- **Bangla cards** (`lang="bn"`) go one step bigger and bolder, because Bangla glyphs look smaller and thinner at the same size: title 20px, meta 16px bold.
- **Add-to-cook-list button:** a 40px white square with a 10px radius and the black Lucide `list-plus` icon (not a bare +, which doesn't say what it adds). It **adds the recipe to a cook list**: it opens a sheet to pick Christmas dinner / Eid lunch / + New cook list and set servings. Its accessible name is "Add <recipe> to a cook list". It is a sibling of the card link, not nested inside it, and a tap on it does not open the recipe. The first time someone uses the Book, a one-time hint says "Tap to add to a cook list".
- **Octagon badge** (`sr-octa`), top left: a road sign with a white ring, `sign-red` face and white bold text, SERVES or MAKES. It is the only octagon on the card.
- **No photo:** `sr-card--empty` shows a `road` panel with the brand icon at 22 % opacity, and the same white text.
- **Don't** add label chips or more text to the card (labels belong on the recipe page), or put the add button and the badge on the same side.
