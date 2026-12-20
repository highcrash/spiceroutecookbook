Buttons start an action; one `spice-red` primary per screen.

- **Primary** (`sr-btn sr-btn--primary`): the screen's main action, like Read recipe, Save, Start cooking or Mark shopping done. `on-spice-red` text, `spice-red-deep` when pressed.
- **Secondary** (`sr-btn--secondary`): a 2px `ink` outline. Use it for the other actions next to a primary.
- **Quiet** (`sr-btn--quiet`): underlined text, for escape hatches like "Type it instead".
- Add `sr-btn--block` for full-width bottom actions on phones.
- **You provide:** the label in sentence case, verb first, and an optional 20px Lucide icon before the label.
- **Minimum height** is `touch` (48px).
- **Don't** use red for destructive actions (use a `danger` text button with a confirm sheet), or put two primaries side by side.
