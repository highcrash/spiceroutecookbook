# Spice Route: Cookbook by Aupee
## Software Requirements Document (SRD) v0.2

| | |
|---|---|
| Date | 2026-12-20 |
| Status | v0.2: owner answered Q1, Q3, Q5 on 2026-12-20. Next: brand guideline → mockup → build → deploy |
| Live URL (planned) | https://aupee.highcrash.top |
| Users | A few named household users, password protected, mobile first |

---

## 1. Purpose

Spice Route is a private, password-protected recipe book. It should feel as easy as writing in a notebook. It has to:

1. **Capture recipes the way they are written.** That includes rough English, Banglish or Bangla text ("2 cha chamuch morich, ek chimti lobon"), photos of handwritten pages (one page can hold several recipes, and one recipe can run over several pages), and dish photos.
2. **Understand every ingredient.** Each line links to a shared ingredient database, so amounts can be scaled, added up, costed and shopped for later.
3. **Plan cooking for events.** For example "24 December, 24 guests": pick recipes, set servings per recipe, build a shopping list, then cook in **batch prep** or **single recipe** mode.

## 2. Scope

**In scope (v1):** auth for a few users; recipe capture (quick text, photo, manual); ingredient database seeded from NeatEat; sub-recipes; variants; labels and sources; search; cook lists; shopping lists with reminders; batch and single cook mode; ingredient cost from supermarket data; a price refresh button; AI-assisted parsing; PWA install on phones; deployment on the homelab.

**Also in scope (added 2026-12-20):** nutrition and calorie facts per recipe, per serving, per cook list (§5.14).

**Out of scope (v1):** public sign-up, social sharing, multi-language UI switching (the UI is English, and ingredient names show English, Banglish and Bangla), native Android or iOS apps (the PWA covers phones).

## 3. Users and roles

| Role | Can do |
|---|---|
| **Owner / Admin** (Aupee) | Everything in their own book, plus manage users, AI settings, AI usage limits and price refresh |
| **Cook** | Their own recipes, cook lists and shopping lists; edit shared ingredient prices |

**Decided (Q1): every user has a private cookbook.**
- Recipes, sub-recipe links, cook lists, shopping lists, photos and cook history belong to one user. Other users can't see them, the admin included.
- These are **shared** by all users: the ingredient database, aliases and learned words, supermarket products and prices, and the label / cuisine / source lists. So everyone benefits when the app learns "chimti".
- Optional, phase 2: **"Send a copy to…"** copies a recipe, with its sub-recipes, into another user's book.

---

## 4. What we reuse from existing projects

| From | What | Use in Spice Route |
|---|---|---|
| NeatEat `data/<store>/products.json` | About 43,400 products from 10 BD supermarkets (Shwapno, Agora, Meena Bazar, Prince Bazar, Unimart, …) | Product catalogue for **ingredient cost**. Store names are kept only as a price source, not shown as a "where to buy" feature |
| NeatEat `data/curated/ingredient-map.json` | 201 canonical ingredients (en / banglish / bn / section) + 9,532 raw recipe strings mapped to ids | **Seed of the ingredient database** and its alias table |
| NeatEat `data/curated/measures-learned.json` | Grams per unit for 323 ingredient × unit pairs | Unit → gram conversion (1 cha chamoch holud ≈ 3 g, 1 peyaj ≈ 60 g …) |
| GroSo `packages/contracts/seed/measures.json` | Banglish units (chamoch, tukra, cup…), phrases ("cha chamoch" → tsp, "boro chamoch" → tbsp), number words (ek, dui, dedh, half…), "to taste" defaults | The **deterministic measure parser** |
| NeatEat `lib/synonyms.mjs`, `lib/text.mjs` | Banglish/Bangla → English dictionary with phonetic and typo matching; pack-size parsing ("6x250ml", "/KG") | Ingredient matching + product unit price |
| GroSo `server/src/ai-import.ts` | Heuristic recipe reader (headings, servings, steps, junk lines) + AI prompt pattern | Starting point for the import pipeline |
| NeatEat `bangladeshi_recipes.json` | 2,642 recipes, 34,566 structured ingredient lines | A **test set** for the parser and a source for "typical amount" estimates (e.g. "poriman moto peyaj"). Not imported into the user's book |
| NeatEat `scrapers/` + `lib/scrape-kit.mjs` | No-dependency scrapers, each one a child process | The **"Update prices" button**: run in the background per store |
| Eatro `apps/api/src/chatbot/ai/` | AI router: ordered fallback per job, OpenAI-compatible + Anthropic providers, `:free` / vision detection from `/models`, budgets, usage and cost log | Copy the pattern for Spice Route's AI layer (§9) |

---

## 5. Functional requirements

### 5.1 Authentication
- **FR-A1.** Username + password login. No public sign-up; the Owner creates users.
- **FR-A2.**
  - Passwords are hashed with scrypt.
  - The session is an HttpOnly, Secure, SameSite=Lax cookie that lasts 30 days ("keep me signed in" on phones).
  - 5 wrong tries per IP locks login for 15 minutes.
- **FR-A3.** The Owner can reset a user's password and disable a user.

### 5.2 Recipe model
A recipe has:

| Field | Notes |
|---|---|
| Title | Plus an optional Bangla title |
| Photos | One cover photo of the finished dish + more photos; the original handwritten page images are kept as "source scans" |
| **Yield** | Either *servings* ("4 servings") or *quantity* ("3 L stock", "500 g paste"). Quantity is needed for sub-recipes |
| Ingredient lines | See 5.3; grouped under headings ("Marinade", "Dressing", "Gravy") |
| Steps | Numbered, each with an optional timer ("simmer 4–5 min" → detected 5-min timer) |
| **Story / notes** | Free text: the little story behind it, tips |
| **Variants / styles** | Named alternatives for part of the recipe (§5.5) |
| **Labels** (many) | Spicy, Tangy, Sweet, Snacks, Juice, Main Dish, Dessert, Soup, Salad, Stock, Sauce, Side, Breakfast … The Owner can add more |
| **Cuisine** | Bangladeshi, Indian, Italian, Thai, Chinese, Continental, Bhutanese, Greek … |
| **Source** | Free list that grows as used: "My fusion", "My Ramiz Chef", "Rajshahi Cook style", "Bhutan Special" … |
| Main ingredient(s) | Auto-picked as the heaviest protein or veg and editable; used by search ("Beef") |
| Time | Prep / cook times (optional) |
| Added by | Author, created / updated dates |

### 5.3 Ingredient lines
Each line stores:
- `raw` text, exactly as written: "2 cha chamuch morich gura"
- `ingredient_id` **or** `sub_recipe_id` (§5.4)
- Amount:
  - `qty_lo` / `qty_hi` for ranges ("7–8 pcs", "20–30 ml")
  - `unit`
  - `grams` (normalized, if it can be computed)
- `kind`:
  - **exact**: "100 g onion"
  - **to taste**: "lobon sad moto", "salt to taste"
  - **as needed**: "poriman moto peyaj", "oil for frying"
  - **optional**: "mustard sauce (opt.)"
  - **ratio**: "50% butter, 50% flour"
- `prep` note: chopped, sliced, paste, minced, boiled. This drives batch prep (§5.10).

"To taste" and "as needed" lines still link to an ingredient. They get an **estimated amount** used only for shopping and batch prep. The estimate comes from (a) the ingredient's default per-serving amount, or (b) the median amount in similar recipes from the 2,642-recipe set. The UI always marks it as "≈ estimate".

### 5.4 Sub-recipes (recipe → recipe links)
- **FR-S1.** An ingredient line can point to another recipe. For example, Prawn Chowder → "1 L Seafood Stock".
- **FR-S2.** The import step detects names of existing recipes ("seafood stock", "roux", "ginger garlic paste") and links them. If the sub-recipe doesn't exist yet, it offers to **create a placeholder** that can be filled in later.
- **FR-S3.** Scaling goes through the link. If Prawn Chowder is scaled ×3, Seafood Stock is scaled by the needed amount ÷ the stock recipe's yield.
- **FR-S4.** Cook lists and shopping lists **expand** sub-recipes recursively. Cycles are refused.
- **FR-S5.** The recipe page shows "Uses: Seafood Stock" and "Used in: Prawn Chowder, Seafood Paella".

### 5.5 Variants / styles
- **FR-V1.** A recipe can have **variant groups**, each with options. Example: *Stock*, group "Aromatics":
  - **Asian style**: pepper, bay leaf, spring onion root / white part
  - **Continental style**: onion, carrot, celery
- **FR-V2.** Each option holds its own ingredient lines (and optional extra steps). The recipe page shows tabs per option. When the recipe is added to a cook list, the user picks the option (with a default).
- **FR-V3.** Reference notes such as "Aromatic Vegetable / Aromatic Herb / Aromatic Spice", or "Roux = 50 % butter + 50 % flour", can be saved as small **basic recipes** (yield by ratio). Other recipes can then link to them.

### 5.6 Adding recipes (the most important flow)

**Tab 1 "Quick add"** is the default:
- One big text box: "Write or paste your recipe, any language…"
- An **Add photos** button: camera or gallery, several at once, handwritten pages and dish photos mixed.
- Optional chips: Servings, Labels, Source. They can be set now or on the review screen.
- One button: **Read recipe**.

**Tab 2 "Manual"** is for hand-picking:
- Title and servings.
- **Ingredient picker**: type "peyaj" → Onion (পেঁয়াজ). Tap a unit chip (g, kg, pc, cha chamoch, boro chamoch, cup, chimti, to taste), enter the amount, and add.
- Steps as a growing list, plus photos, labels and source.

**The pipeline** behind Read recipe:
1. **Photo prep.** Auto-rotate (the sample pages are sideways), downscale to about 1600 px, and keep the original.
2. **Classify each photo** as handwritten / printed page or dish photo. Dish photos become cover-photo candidates.
3. **Read.**
   - Text from the box goes to the deterministic parser first (§8).
   - Photos and anything the parser can't settle go to AI (§9).
   - All pages from one upload are sent **together in order**, so a recipe that continues on page 7 is joined up.
4. **Split** into one or more recipe drafts. One note can contain several recipes, e.g. "Chicken Stock" + "Roux" + "Aromatics" on one page.
5. **Link.**
   - Each ingredient line is matched to the ingredient database (alias → phonetic → fuzzy → AI suggestion).
   - Each sub-recipe mention is matched to existing recipes.
6. **Fill in the gaps.** Suggest servings if missing (from the amounts), labels (Salad, Spicy…), cuisine (Greek salad → Greek), main ingredient and step timers. Suggestions are shown as chips the user can remove.

**The review screen** comes before anything is saved:
- One card per detected recipe, with a "1 of 3" swiper.
- Each ingredient line shows its link status:
  - ✅ matched
  - 🟡 "Did you mean Green chilli / Kacha morich?" with alternatives
  - ➕ **New ingredient**, which opens the quick form in §5.8
- Inline editing of any field, merging or splitting recipes, and choosing the cover photo.
- **Save** stores the recipe, links the source scans, and *teaches* the system: new aliases and new units are learned (§8.4).

### 5.7 Recipe book and search
- **Home of the book:**
  - A photo-card grid with search on top.
  - Filter chips: labels, cuisine, source, "has photo", "quick (< 30 min)".
  - Sort by recently added, A–Z or most cooked.
- **Smart search** in one box. The query is understood deterministically first:
  - **"Italian food"** → cuisine = Italian, plus a text match.
  - **"Bhutan recipes"** → source or cuisine contains Bhutan.
  - **"Beef"** / "gorur mangsho" → recipes where beef is the **main ingredient** rank first, then recipes that contain beef.
  - **"spicy snacks"** → label Spicy AND label Snacks.
  - **"peyaj chara"** → recipes without onion (a stretch goal).
  - Free text also matches title, story, steps and ingredient names in English, Banglish and Bangla.
  - It is typo tolerant via Postgres trigram plus the NeatEat phonetic key.
- **The recipe page:**
  - A servings stepper (4 → 12) that rescales every amount live, with nice rounding: "1.5 kg", "7–8 pcs", "3 boro chamoch".
  - Cost estimate: total and per serving.
  - Buttons: **Add to cook list** and **Cook now**.

### 5.8 Ingredient database
- **Seed:** 201 curated ingredients + aliases (English / Banglish / Bangla), unit weights, and categories (vegetables, spices, meat & fish, dairy, grains, oils, sauces, herbs …).
- Each ingredient has:
  - `name_en`, `name_bn`, `name_banglish`, aliases[]
  - category, `default_prep_unit` (onion → pcs; garlic → cloves / bulb; chilli → pcs)
  - `piece_weight_g`, `density_g_per_ml`, grams per tsp/tbsp/cup/chimti
  - `typical_per_serving_g` (for estimates)
  - price: `price_per_base` (per kg / L / pc), with source and date
- **Product links:**
  - Matching products from the supermarket catalogue are linked automatically (NeatEat search + ranking).
  - The **price** is the median (or cheapest) per-kg price across in-stock matches.
  - The user can pin the product to trust.
- **A completely new ingredient** (e.g. Roman lettuce) gets a quick form:
  - name (+ Bangla optional), category
  - price + pack size ("৳250 per 250 g")
  - optional **link** to an online page and a note ("buy at Unimart Gulshan")
  - optional piece weight
  - Next time the ingredient is recognized, it is costed from this data. If a link is given, the price refresh tries to read the price from that page (§5.13).
- There is an ingredients screen to browse, search, edit, merge duplicates and see "used in N recipes".

### 5.9 Cook lists (event planning)
- **FR-C1. Create a cook list:** a name ("Christmas dinner"), a **date** (24 Dec) and **default guests** (24).
- **FR-C2. Two ways to add recipes, both lead to the same list:**
  - from the cook list: "Add recipes" (search / chips, multi-select);
  - from anywhere in the book: **Add to cook list** → choose or create a list.
- **FR-C3.** Each selected recipe shows its **servings**, which default to the guest count. Each can be changed: Meat Kabab 12, Juice 30, Polao 24. The variant is picked per recipe.
- **FR-C4. Ingredients tab:**
  - Every ingredient across all selected recipes, with sub-recipes expanded.
  - Each recipe gets a **colour from the brand gradient** (blue → violet → pink).
  - Each ingredient row shows coloured segments for which recipes use it and how much. Example: Onion 2.1 kg, with polao 0.8, roast 0.9, kabab 0.4.
  - Toggle between "by recipe" and "combined".
- **FR-C5. Pick for shopping:**
  - A tick on each ingredient row sends it to a shopping list. Items that are already in the pantry are left unticked.
  - Quantities can be edited before saving.
  - The ingredients tab shows the estimated total cost.
- **FR-C6.** Statuses: Planned → Shopping → Cooking → Done. Done lists stay as history and can be duplicated ("same as last year").

### 5.10 Start cooking: batch vs single
**Start cooking** asks: **Batch prep** or **One recipe at a time**.

**Batch prep mode:**
1. The user ticks which recipes go into the bulk prep (default: all).
2. The app groups **prep tasks** by ingredient + prep action across the chosen recipes, sub-recipes included. Examples:
   - **Onion, sliced**: polao 400 g + chicken roast 300 g + "poriman moto" in kabab (≈150 g est.) → **≈ 850 g ≈ 12–14 medium peyaj**.
   - **Ginger paste**: 3 recipes → **6 boro chamoch ≈ 90 g ≈ 1 big ada**.
   - **Garlic paste**, **chopped tomato**, **green chilli (slit)**, **soak rice** …
3. Amounts are shown in **practical units** using `default_prep_unit` + `piece_weight_g`. Weight is shown too: "half kg ≈ 7–8 pcs".
4. Each task shows which recipes need it. The task can be ticked off, and an optional "split into bowls" line shows the share per recipe.
5. Sub-recipes needed by several dishes (stocks, pastes, roux) come **first**, as their own batch step.

**Single mode:**
- A step-by-step full-screen cook view with big text, the screen kept awake, and swipe for the next step.
- The ingredients for each step are shown inline and scaled.
- Built-in timers come from the step text.
- Order: sub-recipes first, then the main recipe.

After cooking, the user can mark "Cooked on 24 Dec for 24" (cook history, used for "most cooked") and add a photo of today's result.

### 5.11 Shopping lists
- **FR-SH1.** A shopping list is created from a cook list (§5.9) or by hand. It is saved with a name and a link to its cook list.
- **FR-SH2.** Each item has an ingredient, quantity in **buying units** ("2 kg peyaj", "1 pack 500 g butter"), an estimated price and a tick.
- **FR-SH3.** **Shop date / reminder:**
  - Quick chips "Today / Tomorrow / pick a date" (e.g. "I'll shop on 22 December").
  - The home screen shows "Shopping due tomorrow" banners.
  - An optional **PWA push notification** fires at 9:00 on that date (Q4).
- **FR-SH4.** **Mark shopping done** stamps the date. Actual prices can be entered and are kept as that ingredient's latest price (it then has price source "my purchase").
- **FR-SH5.** Lists are shown **by date**: upcoming, then done (history).
- **FR-SH6.** The items of a list can be **shared** by copy-as-text or WhatsApp share, for whoever goes to the market.

### 5.12 Cost
- Recipe cost = Σ (grams × price per gram). Sub-recipes are costed recursively.
- "To taste" lines use the estimate. Lines with no price are counted and shown as "+3 items without price".
- The cost is shown per recipe, per serving, per cook list and per shopping list.

### 5.13 Price data refresh
- **Settings → Ingredient prices** shows the last update per store.
- **Update prices** runs the bundled NeatEat scrapers in the background, one store at a time, with progress. A full run takes about 1 hour; Shwapno and Unimart are the slow ones.
- The existing safety rule is kept: a scrape that returns under half the usual products does not overwrite data.
- After a scrape, the ingredient ↔ product links and prices are recomputed. A change log shows, for example, "Onion ৳80 → ৳95 / kg".
- Custom links for new ingredients (§5.8) are re-read where possible. If a page can't be read, the old price stays and is marked "stale".
- There is optional **auto refresh weekly** (cron in the container).

### 5.14 Nutrition and calorie facts
- **FR-N1.** Each ingredient stores **nutrition per 100 g**: kcal, protein, carbs, fat, fibre, sugar, sodium; saturated fat optional.
  - It also stores an **edible portion %**: bone-in chicken ≈ 70 %, whole fish ≈ 60 %, unpeeled onion ≈ 90 %. Weights in recipes are "as bought", so this makes the numbers honest.
- **FR-N2. Seed data:**
  - The 201 curated ingredients get values from **USDA FoodData Central** (SR Legacy / Foundation Foods, public domain), matched by name and checked by hand.
  - BD-specific items (deshi fish, shutki, local greens, mishti) use the **Food Composition Table for Bangladesh** (INFS, Dhaka University) where available.
  - The source and food code are stored on each ingredient.
- **FR-N3. New ingredients** (e.g. Roman lettuce):
  - The new-ingredient form offers **"Fill nutrition"**. It runs a USDA lookup first, then an AI suggestion (§9 SUGGEST job, counts toward the AI limit).
  - The values are shown for confirmation and stored with source "estimate".
  - The user can always type values from a pack label.
- **FR-N4. Recipe nutrition** = Σ (grams × edible % × value / 100).
  - Sub-recipes are included recursively, scaled by the amount used.
  - The result is shown as a **total**, **per serving**, and per 100 g when the recipe yield is a quantity (stocks, pastes).
  - Frying oil counts only an absorbed share (default 15 % of the oil listed; can be edited per line).
- **FR-N5. Honesty:**
  - "To taste" / "as needed" lines use the estimated grams. If they hold more than 10 % of the kcal, the panel shows **≈**.
  - Lines with no nutrition data are listed: "+2 ingredients without nutrition".
  - Numbers are rounded the way labels are: kcal to 5, grams to 1.
- **FR-N6. Where it shows:**
  - The recipe page has a **Nutrition panel** under the cost: kcal per serving large, then protein / carbs / fat as a bar, with "Show details" for fibre, sugar and sodium. It rescales live with the servings stepper.
  - Recipe cards show kcal per serving in the meta line.
  - Cook lists show total kcal and kcal per guest.
  - Search filters: "under 400 kcal", "high protein" (≥ 20 g a serving).
- **FR-N7.** A disclaimer line: "Estimated from ingredients, not lab tested."

### 5.15 Editing a recipe after it is saved
The recipe page has an **Edit** button. It offers two ways to make the same change, and nothing is saved until the user sees what will change.

- **FR-E1. Say what to change** (the default sheet):
  - One text box: "What should change?", in English, Banglish or Bangla.
  - Examples: "Feta cheese 100 gm, don't use paprika", "olive oil 30 ml", "lebur bodole vinegar", "serves 6", "add 1 ta kacha morich", "step 2 e 10 minute simmer".
- **FR-E2. Rules first, AI second:**
  - The change text goes through the same deterministic parser as Quick add (§8).
  - It understands amounts and units, set ("X to 100 g", "X 100 gm"), remove ("don't use / bad dao / without X"), replace ("X bodole Y"), add, and servings.
  - It matches X against the recipe's own lines first (alias → phonetic → fuzzy).
  - Only text the rules can't settle goes to AI (PARSE_TEXT job, counts toward the AI limit). The preview says which was used: "Understood without AI" or "Read with AI".
- **FR-E3. Steps follow the ingredients.**
  - When an ingredient is removed or replaced, its mentions in the steps are found, and the step is rewritten in the preview. Example: "Top with feta and a pinch of paprika" → "Top with feta."
  - Amounts written inside step text are updated too.
- **FR-E4. Preview before apply:**
  - A "3 changes" sheet lists each change, old struck through → new: ingredient amounts, removed lines, step text.
  - It also shows the knock-on effect on cost and nutrition (210 → 195 kcal, ৳ 310 → ৳ 290 a serving).
  - Buttons: **Change text** and **Apply**.
- **FR-E5. Amounts are stored per the recipe's base yield.**
  - If the user is viewing 8 servings and says "feta 200 g", the change is converted back to the base (100 g for 4), and the preview says so.
- **FR-E6. Edit by hand (never uses AI):**
  - The same page switches to edit mode.
  - Every ingredient line gets an amount box, a unit, and a remove (×) button. "+ Add ingredient" opens the ingredient picker.
  - Steps become text boxes that can be reordered and deleted.
  - Title, servings, labels, source, story and photos are editable in place.
  - A sticky bar has **Cancel** and **Save**.
- **FR-E7. Undo and history:**
  - After any edit, a toast offers **Undo**.
  - Every save keeps a version (who, when, a summary like "Feta 150 → 100 g, paprika removed").
  - Older versions can be viewed and restored from the recipe's ⋯ menu.
- **FR-E8. Learning:** confirmed changes teach new words to the alias and unit tables (§8.4), the same as Quick add.
- **FR-E9.** Edits apply to the recipe from now on. Cook lists that are already Done keep the amounts they were cooked with. Planned cook lists pick up the new version.

### 5.16 Recipe story and history
- **FR-H1. Story** (the "little story" behind a recipe): a section on the recipe page, shown in the cook's own words. Example: "Learned from Ramiz Chef in Rajshahi, 2019. Ma always adds extra lemon."
  - It can come from Quick add: text the reader recognises as a story, not an ingredient or step, is put here.
  - It is editable like any other field.
- **FR-H2. Variants / style notes:** "Asian style vs Continental style" sit next to the story as tabs (see §5.5).
- **FR-H3. Recipe history**, in a **History** section on the recipe page:
  - **Cooked:** each time it was cooked, with the date, servings, cook list and an optional photo ("24 Dec 2026 · Christmas dinner · 24 servings").
  - **Changes:** every saved version, with who, when and a summary ("Feta 150 → 100 g, paprika removed"). Any version can be viewed or restored.
  - **Origin:** created on, by whom, from what (typed / photo pages, with the original scans).
- **FR-H4. Ingredient detail page**, opened from any ingredient line or the ingredients screen:
  - Names: English / Banglish / Bangla, plus the aliases the app has learned ("peyaj, piyaj, pyaj").
  - **Price history:** a small chart and a list of prices with their source and date. Sources are "Supermarket data 18 Dec", "My purchase 12 Dec (Eid lunch)" or "Manual entry".
  - **Where to buy:** the user's saved links and notes (e.g. Roman lettuce → Unimart link, "Gulshan branch has it fresh"). Linked supermarket products are shown with their latest price.
  - Nutrition per 100 g, the source, edible %, piece weight and default prep unit.
  - **Used in:** this user's recipes that use it, with amounts.
  - Edit, and merge duplicates.

### 5.17 Recipe diary (printable PDF book)
The user can turn their cookbook into a **printable diary that looks handwritten**, to print and bind like a book.

- **FR-D1. Choose what goes in** (More → **Make my recipe diary**):
  - **Which recipes:** All · Picked (tick recipes, or a whole cook list) · By date range (added or cooked between) · By cuisine · By label · By source.
  - **Order and sections:**
    - Alphabetical (A–Z dividers)
    - By cuisine (a section per cuisine)
    - By date (a section per month, "December 2026")
    - By label
  - **Include:** cover photo · story · nutrition · cost (off by default) · original handwritten scan (as a small taped-in picture) · cooked history.
- **FR-D2. Five diary styles**, each with a live preview of the first pages. Styles 1 and 2 follow the owner's reference photos (2026-12-20) and are offered first:
  - **Bullet Journal:** white dotted page. The title is spaced serif capitals plus a script line ("GREEK / summer salad"), with the dish photo in the centre as a soft-edged round plate. Lower-case script headings "ingredients:" and "method:", dashed lists in two columns, black-ink handwriting.
  - **Framed Keepsake:** dotted page inside a double-line frame with Greek-key corner blocks, and a tilted rust-red script title. Warm brown print handwriting flows around the round dish photo on a plate, with small line-drawn doodles (lemon, olives) beside the ingredients. The doodles are a fixed set of simple drawings picked by ingredient category, not AI art.
  3. **Kitchen Notebook:** lined notebook paper with a red margin and spiral holes. All text in handwriting (Caveat, with Bangla in Galada / Atma). Pencil-style underlines, the photo pinned with tape, ingredient ticks in the margin.
  4. **Spice Route Journal:** warm cream paper with a dotted grid. The title is handwritten, there's a polaroid photo with washi tape, red octagon stamps for servings and page numbers, a coloured edge tab per cuisine, and a road-band divider between sections.
  5. **Grandma's Recipe Cards:** two vintage index cards per page (cream card, blue ruled lines, red header line). Typewriter heading (Special Elite) with handwritten amounts and notes. It can also be cut out for a recipe box.
- **FR-D3. Book structure:**
  - Cover: logo, "{Name}'s Recipe Diary", the date range, and a photo collage of up to 4 dishes.
  - Optional dedication page.
  - **Contents** grouped by the chosen order.
  - A divider page per section.
  - Recipe pages: one recipe per page, continuing onto a facing page when long.
  - An **ingredient index** at the back ("Onion → p. 12, 18, 33").
  - "Notes" blank lined pages at the end of each section, for writing by hand after printing.
- **FR-D4. Print settings:**
  - Page size: A5 (diary), A4, or Letter.
  - Single-sided, or double-sided with mirrored margins and a binding gutter.
  - Page numbers in the style's look.
  - Bleed-safe margins (≥ 12 mm), 300-dpi photos.
- **FR-D5. Making the PDF:**
  - The server renders the chosen style from HTML templates with headless Chromium (Playwright) to a vector PDF. Text stays real text, so it is searchable, and fonts are embedded.
  - It runs as a background job with progress ("Building page 24 of 60…"). The finished PDF is listed under **My diaries** with date, style and recipe count, to download or share.
  - No AI is used.
- **FR-D6. Handwritten feel without faking:** handwriting fonts, slight random rotation (±1°) on photos and stickers, and paper textures as CSS backgrounds. All of it is generated, with no stock images. The text is always the recipe exactly as saved.

---

## 6. Screens (mobile first)

The **bottom navigation** has 5 items: **Book · Add (+) · Cook lists · Shopping · More**.

| # | Screen | Key content |
|---|---|---|
| 1 | Login | Logo (stacked), username, password, keep me signed in |
| 2 | Book (home) | Search bar, chips, "Up next" card (next cook list + shopping due), recipe grid |
| 3 | Add: Quick | Text box, Add photos, Read recipe |
| 4 | Add: Manual | Ingredient picker with unit chips |
| 5 | Review import | Swipe cards per detected recipe; link status per line; new-ingredient sheet |
| 6 | Recipe detail | Cover photo, **Edit** (say what to change / edit by hand, §5.15), servings stepper, cost, **nutrition panel**, ingredients (grouped, variants tabs), steps, story, uses / used in, source scans |
| 7 | Cook lists | Upcoming / done |
| 8 | Cook list detail | Tabs: **Recipes** (servings per recipe) · **Ingredients** (gradient bars, pick for shopping) · **Cost** |
| 9 | Start cooking | Batch / single choice → recipe pick |
| 10 | Batch prep | Grouped prep task checklist with practical units |
| 11 | Cook mode | Step by step, timers, keep awake |
| 12 | Shopping lists | By date, due banners |
| 13 | Shopping list detail | Tick items, prices, share, mark done |
| 14 | Ingredients DB | Search, edit, merge, product links, price |
| 14b | Ingredient detail | Names + learned aliases, price history chart, where to buy (links, notes), nutrition, used in (§5.16) |
| 15 | Settings | Users, labels / sources / cuisines, AI connections + usage, price update, backup |
| 16 | Recipe diary | Pick recipes, order (A–Z / cuisine / date / label), include options, style (Bullet Journal / Framed Keepsake / Notebook / Journal / Recipe cards), page size, preview, My diaries (§5.17) |

On a desktop or tablet the same app shows two columns (list + detail).

---

## 7. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-1 Mobile | Designed for 360–430 px first. Touch targets ≥ 44 px. One-hand reach for the main actions. Works on Android Chrome and iOS Safari |
| NFR-2 PWA | Installable on the home screen. Recipes already opened, plus the active cook list, work **offline** in the kitchen. Cook mode keeps the screen on (Wake Lock) |
| NFR-3 Speed | Book and search respond in < 300 ms on the LAN. Photos are served as WebP thumbnails |
| NFR-4 Type and Bangla | UI font is **Figtree** (self-hosted, variable 300–900). Bangla letters and ৳ fall back to Hind Siliguri. Bangla digits are accepted in input |
| NFR-5 Privacy | No public pages. Photos are only served to logged-in users. AI calls send only recipe text and images, never user data |
| NFR-6 Backup | Nightly `pg_dump` + photos tarball kept 14 days in the CT; optional copy to the PC or another host |
| NFR-7 Reliability | AI failure never blocks saving: the user can always finish manually. A scrape failure never wipes prices |
| NFR-8 Cost | Running cost is about $0–2 a month (§9.4) |

---

## 8. Understanding recipes without AI first (deterministic layer)

Order of work: **rules first, AI only for what rules can't settle.**

### 8.1 Measure parser
Built from GroSo `measures.json` plus new entries:
- **Numbers:**
  - Digits, Bangla digits, fractions ("½", "1/2"), ranges ("7-8", "20–30")
  - Words: ek, dui, tin, char, panch, adha, half, dedh (1.5), arai (2.5), soya (+¼), poune (−¼)
- **Units:**
  - g / gm / gram, kg / kilo, ml, L / liter
  - cha chamoch / chamuch / tsp, boro / table chamoch / tbsp, cup, glass
  - **chimti** (pinch ≈ 0.5 g), mutho (fistful)
  - pc / ta / ti / khana / tukra / koa (clove), fali (slice), aanti (bunch), packet
- **Kinds:**
  - "sad moto / swad moto / to taste" → *to taste*
  - "poriman moto / proyojon moto / as needed / for frying" → *as needed*
  - "(opt.) / optional / icchemoto" → *optional*
  - "50% … 50%" → *ratio*
- **Prep words:** kucho (chopped), kuchi, slice, bata / paste, gura (powder), kima (minced), sheddho (boiled), phali (slit) → `prep`.

### 8.2 Ingredient matcher
1. Exact alias (seeded with 9,532 mapped strings)
2. NeatEat phonetic key ("payaj" → peyaj)
3. Levenshtein ≤ 1–2
4. Learned aliases
5. AI suggestion (from §9) → the user confirms

### 8.3 Structure reader
Adapted from GroSo `ai-import.ts`:
- Headings ("Ingredients / Upokoron / উপকরণ", "Method / Pronali / প্রণালী", "Dressing:")
- Servings ("4 joner jonno", "serves 4")
- Numbered steps
- Recipe boundaries: a title line followed by an ingredient list
- Sub-recipe mentions (matched against existing recipe titles)

### 8.4 Learning
Every confirmed review saves new aliases (raw word → ingredient) and new unit words, so the same handwriting or wording is understood without AI next time.

### 8.5 Test set
The 2,642 structured recipes give a regression test: parse the `raw_text` of all 34,566 lines → compare with their stored quantity / unit / item. The target is ≥ 90 % agreement before release.

---

## 9. AI: recommendation

### 9.1 What AI is used for
| Job | Input | Needs vision | Volume |
|---|---|---|---|
| **READ_PHOTO** | 1–10 handwritten / printed page photos (rotated, crossed-out words, mixed EN/Banglish) | **Yes** | Low: a few dozen pages a month, maybe a few hundred during the first import |
| **PARSE_TEXT** | Rough text the rules couldn't fully settle | No | Low |
| **SUGGEST** | Labels, cuisine, servings, ingredient match for unknown words, "as needed" estimates | No | Low |

Output is always **strict JSON** (a draft), validated by the server, then shown on the review screen. Nothing is saved without the user confirming.

### 9.2 Options compared

| Option | Handwriting / vision quality | Banglish understanding | JSON reliability | Cost | Notes |
|---|---|---|---|---|---|
| **A. Claude Haiku 5.5** (Anthropic API direct, or via OpenRouter) | Good | Good | Very good | **$0.10 in / $0.50 out per MTok** → ≈ **$0.001–0.002 a page** | Cheapest reliable path. Uses the GroSo code (`@anthropic-ai/sdk`) |
| **B. Claude Sonnet 5.5** | Best for messy handwriting | Best | Excellent | $2 / $10 per MTok → ≈ $0.02–0.03 a page | Use as the **escalation** model for hard pages |
| **C. OpenRouter `:free` models** | Mixed; free vision models often misread handwriting | Weak to medium | Often breaks JSON | $0 (50 requests a day; 1,000 a day after a one-time $10 credit) | Good as a first try for *text*, not photos. Models change often |
| **D. OmniRoute (self-hosted, Tradmein)** with free provider keys (Gemini / Groq / Mistral) and `model=auto` | Depends on provider; Gemini vision is decent | Medium | Medium | $0 | Runs on the LAN. It is a router, not a model, so quality is whatever free provider it lands on |

### 9.3 Recommendation
Copy **Eatro's AI router pattern**: provider connections stored in the DB (encrypted key), an ordered fallback per job, a budget and daily cap, a usage and cost log, and `/models` discovery of `:free` and vision models. Configure it like this:

| Job | 1st | 2nd (fallback) | 3rd |
|---|---|---|---|
| PARSE_TEXT / SUGGEST | Rules (§8) | **OpenRouter free** *or* OmniRoute `auto` (your choice: both are OpenAI-compatible, same code) | Claude Haiku 5.5 |
| READ_PHOTO | **Claude Haiku 5.5** | Claude Sonnet 5.5 (auto escalate if JSON is invalid or confidence is low; there is also a "Read again, more carefully" button) | Gemini via OmniRoute / OpenRouter free vision |

Why:
- Handwriting is the hard part, and Claude Haiku 5.5 is so cheap that 1,000 pages cost about **$1–2**.
- Free models stay in the chain for text, so most everyday quick-adds cost nothing.
- Fallbacks mean the app still works if one provider is down or out of quota.

**Rough monthly cost:** 50 photo pages + 100 text adds is about **$0.10–0.50**. A first import of 300 pages, with 20 % escalated to Sonnet, is about **$2–3** one time.

### 9.4 Usage limits (decided, Q3)
Anthropic API is approved. **Settings → AI → Limits** is admin only:

| Setting | Example | Effect |
|---|---|---|
| **Monthly request limit** (all users) | 500 AI calls / month | Counts every AI call |
| **Monthly budget (USD)** | $3 / month | Soft limit: at 80 % the admin sees a warning banner; at 100 % paid models stop for the rest of the month |
| **Max limit (USD)** | $5 | Hard ceiling that is never passed, even by "Read again, more carefully". It is checked *before* every call using a worst-case cost estimate |
| Per-user monthly limit *(optional)* | 100 calls / $1 per user | Stops one user from using the whole budget |
| Per-connection daily cap | e.g. Sonnet 20 calls / day | From Eatro's router |

- Cost is tracked from real token usage × model price, stored per call (user, job, model, tokens, $).
- The admin sees a **usage screen**: this month's $ and calls, by user, by model, and the trend.
- **When a limit is reached**, paid models are skipped:
  - Text still works with the rules + free models.
  - Photo import tells the user: "AI limit reached for this month. Type the recipe, or ask the admin to raise the limit." The photos are kept on the draft, so it can be read later.
- Limits reset on the 1st of each month (Asia/Dhaka time).

**What you'd need:**
- An Anthropic API key with ≥ $5 credit. You may already have one from GroSo / Eatro.
- Optionally the OpenRouter key (Eatro) or the OmniRoute URL + client key (Tradmein).
- Keys are typed into Settings → AI by you. They are stored encrypted and never shown again.

---

## 10. Technical design

### 10.1 Stack
This is the same family as GroSo / Eatro, so the code can be reused:

| Layer | Choice | Why |
|---|---|---|
| Frontend | **React + Vite + TypeScript, PWA** (Workbox), Tailwind with brand tokens | Fast mobile SPA, offline cache, installable |
| Backend | **Node 22 + Fastify 5 + TypeScript** | Same as GroSo; reuses `ai-import.ts`, the measures parser and the scrapers (Node, no dependencies) |
| DB | **PostgreSQL 16** + `pg_trgm` + `unaccent` | Fuzzy and full-text search, recursive CTEs for sub-recipes |
| Images | `sharp`: auto-rotate (EXIF), WebP thumbnails (400 / 1200 px) on a disk volume | |
| Jobs | In-process queue (import jobs, scrape jobs) + `node-cron` (weekly prices, nightly backup) | No Redis needed for a few users |
| Packaging | **One Docker image** (API serves the built SPA) + Postgres, via docker compose | |

### 10.2 Data model (main tables)
```
users(id, username, name, role, pass_hash, disabled, created_at)
sessions(id, user_id, expires_at, ip, ua)

recipes(id, title, title_bn, yield_kind[servings|quantity], yield_qty, yield_unit,
        story, cuisine_id, source_id, prep_min, cook_min, cover_photo_id,
        main_ingredient_ids[], is_basic, created_by, created_at, updated_at, search_tsv)
recipe_labels(recipe_id, label_id)            labels(id, name, color, sort)
cuisines(id, name)                            sources(id, name)
recipe_groups(id, recipe_id, title, sort)     -- "Dressing", "Marinade"
variant_groups(id, recipe_id, name)           variant_options(id, group_id, name, is_default)
recipe_lines(id, recipe_id, group_id, variant_option_id NULL, sort, raw,
             ingredient_id NULL, sub_recipe_id NULL, qty_lo, qty_hi, unit, grams_lo, grams_hi,
             kind[exact|to_taste|as_needed|optional|ratio], ratio_pct, prep, note, est_grams)
recipe_steps(id, recipe_id, variant_option_id NULL, sort, text, timer_sec)
photos(id, recipe_id NULL, import_id NULL, kind[dish|scan], path, w, h, created_by)

ingredients(id, name_en, name_bn, name_banglish, category, default_prep_unit,
            piece_weight_g, density, g_per_tsp, g_per_tbsp, g_per_cup, typical_per_serving_g,
            price_per_base, price_base[kg|L|pc], price_source, price_url, price_note, price_at,
            kcal_100g, protein_100g, carbs_100g, fat_100g, fibre_100g, sugar_100g, sodium_mg_100g,
            satfat_100g, edible_pct, nutrition_source[usda|bd_fct|label|estimate], nutrition_ref)
recipe_lines.absorb_pct NULL                  -- e.g. frying oil counted at 15 %
ingredient_aliases(alias_norm, ingredient_id, source[seed|learned])
unit_words(word_norm, unit, factor)          -- learned measure words
products(id, store, store_product_id, name, price, size_qty, size_unit, url, in_stock, seen_at)
ingredient_products(ingredient_id, product_id, score, pinned)
price_history(ingredient_id, price_per_base, source, at)

cook_lists(id, name, date, guests, status, notes, created_by)
cook_list_items(id, cook_list_id, recipe_id, servings, variant_option_ids[], sort)
cook_history(id, recipe_id, cooked_on, servings, cook_list_id, photo_id)
recipe_versions(id, recipe_id, version, snapshot_json, summary, edited_by, at)
diaries(id, owner_id, style[bujo|framed|notebook|journal|cards], filter_json, order_by, page_size, duplex, status, pages, pdf_path, created_at)

shopping_lists(id, name, cook_list_id NULL, shop_date, remind, status, done_at, created_by)
shopping_items(id, list_id, ingredient_id NULL, text, qty, unit, est_price, actual_price, done)

import_jobs(id, user_id, text, photo_ids[], status, draft_json, ai_log, created_at)
ai_connections(id, name, provider[openai_compat|anthropic], base_url, key_enc, model,
               supports_vision, daily_limit, monthly_budget, enabled)
ai_routes(job, connection_id, sort)
ai_usage(id, user_id, job, connection_id, model, tokens_in, tokens_out, cost_usd, ok, at)
ai_limits(monthly_requests, monthly_budget_usd, max_usd, per_user_requests, per_user_usd)
-- recipes, cook_lists, shopping_lists, photos, import_jobs, cook_history carry owner_id (private per user);
-- ingredients, aliases, products, labels, cuisines, sources are shared
scrape_runs(id, store, status, products, started_at, finished_at, log)
```

### 10.3 Key algorithms
- **Scaling:** factor = target servings ÷ recipe yield. Sub-recipe factor = needed amount (converted to the sub-recipe's yield unit) ÷ its yield.
- **Nice rounding:**
  - g < 50: nearest 5
  - g < 1000: nearest 25
  - ≥ 1000: kg to 0.1
  - pcs: a range like ceil/floor ("7–8")
  - spoons: nearest ½
- **Aggregation for cook lists and batch prep:**
  1. Expand sub-recipes recursively.
  2. Convert each line to grams (unit → grams via ingredient conversions; for pcs, use `piece_weight_g`).
  3. Group by `ingredient_id` (+ `prep` for batch).
  4. Sum `lo` / `hi`.
  5. Convert back to `default_prep_unit` for display.
  6. Lines that can't be converted are listed separately as "+ 2 bunches coriander".
- **Buying units:** match the shopping amount to typical pack sizes from the linked products ("2 kg" → "2 × 1 kg pack").

### 10.4 API (outline)
REST under `/api`:
- `auth/*`
- `recipes` (CRUD, `/search`, `/:id/scaled?servings=`)
- `imports` (POST text + photos → job → draft; POST `/:id/confirm`)
- `ingredients` (CRUD, `/match?q=`, `/merge`)
- `cook-lists` (CRUD, `/:id/ingredients`, `/:id/prep-plan?mode=batch&recipes=`)
- `shopping-lists`
- `prices` (`/runs`, POST `/refresh`)
- `settings/ai` (connections, routes, usage, test)
- `admin/users`
- `backup`

---

## 11. Deployment (homelab)

- **Target:** a new container on **pve2**. It is **not** on pve1 (proxmos), which is live with real users.
- **Recommended:** a panel CT, created with `hp ct-create spiceroute --image debian-13 --size m` (2 cores, 2 GB RAM, 32 GB disk). It gets a static IP from the .210–.249 pool. Docker compose runs `app` + `postgres` inside it.
- **Domain:** `hp add aupee.highcrash.top <ct-ip> 8080` through the existing Cloudflare tunnel `home`. highcrash.top is active on Cloudflare, and a one-level subdomain is allowed.
- **Deploy:** a `deploy.sh` run from this PC (build image → copy → `docker compose up -d`), like the Algo server. Coolify on VM 202 is the alternative, but it needs a GitHub repo, and private repos need the GitHub App, which is not connected yet.
- **Every homelab step** (create CT, add domain) is confirmed with you in chat first, following the homelab safety rules.
- **Security (decided, Q5):**
  - No Cloudflare Access. The domain is open, and the **app's own login page** protects everything: per-user accounts made by the admin, scrypt hashes, lockout after 5 wrong tries.
  - Every API route and photo URL needs a session.
  - Secrets (AI keys) are entered in the app UI and stored encrypted with `SECRETS_KEY` from the CT env file.
- **Data import at first start:**
  - NeatEat products + curated ingredient map + measures are copied into the image as seed JSON and loaded into Postgres.
  - The scrapers ship inside the image for the Update prices button.

---

## 12. Delivery plan (phases with sign-off)

| Phase | Output | Sign-off |
|---|---|---|
| **0. SRD** | This document | ✅ you approve / change |
| **1. Brand guideline** | From CookBook.pdf: logo usage (stacked, horizontal, signpost, icon), clear space, colours (Spice Red, Ink Black, Road Grey, gradient Blue → Pink), typography (distressed display for the logo only, a clean sans for UI, Bangla font), iconography, app icon / favicon / PWA splash, UI tokens. Published as a page | you approve |
| **2. Mockup** | Clickable mobile mockup (HTML) of the key flows: login, book + search, quick add → review, recipe detail, cook list (recipes / ingredients gradient / shopping pick), batch prep, cook mode, shopping list | you approve |
| **3. Build M1** | Auth, ingredient DB + seed, recipe CRUD (manual), book + search, photos | demo |
| **3. Build M2** | Quick add: rules parser, AI router, photo import, review screen, learning, sub-recipes, variants | demo |
| **3. Build M3** | Cook lists, ingredients tab, shopping lists + reminders, cost, nutrition (seed + panel) | demo |
| **3. Build M4** | Batch prep + cook mode, PWA offline, price refresh, backups | demo |
| **3. Build M5** | Recipe diary PDF (5 styles), recipe history, ingredient detail with price history | demo |
| **4. Deploy** | CT on pve2, aupee.highcrash.top, first user accounts (you set passwords) | live |

---

## 13. Open questions (defaults will be used if not answered)

| # | Question | Default if not answered |
|---|---|---|
| Q1 | ~~Shared or private book?~~ | ✅ **Decided: private book per user**; ingredient DB + prices shared (§3) |
| Q2 | How many users, and their names? | Admin "aupee" + up to 4 cooks |
| Q3 | ~~Anthropic API OK?~~ | ✅ **Decided: yes**, with admin monthly request limit, monthly USD budget and max USD limit (§9.4). Text fallback: OpenRouter free unless you prefer OmniRoute |
| Q4 | Push notifications for shopping reminders, or an in-app banner only? | In-app banner + optional push |
| Q5 | ~~Cloudflare Access?~~ | ✅ **Decided: no Access**, app login per user only |
| Q6 | Price shown: cheapest or median of the matching products? | Median of in-stock matches |
| Q7 | Should UI text (buttons, labels) be English, or also have a Bangla UI? | English UI; ingredient names in all 3 forms |
| Q8 | Should the 26 sample photos in `Recipes Handnote Photo/` be imported as the first recipes once the app is ready? | Yes, as the first real test |
