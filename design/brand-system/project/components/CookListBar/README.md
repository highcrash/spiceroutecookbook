The cook-list ingredient row: one ingredient's total across the selected recipes, with a tick to send it to shopping.

- **You provide:**
  - the ingredient name (+ Banglish)
  - the total in buying units
  - one segment per recipe that uses it (its amount as flex)
  - the shopping tick state
- **Recipe colours** follow the list order along the route gradient: `route-blue` → `route-violet` → `route-pink`. For more than 3 recipes, interpolate evenly. The legend always names the recipe, so colour is never the only key.
- Estimated amounts (as needed) carry ≈ in the legend.
- Ticked rows go to the shopping list. Untick what is already in the pantry.
