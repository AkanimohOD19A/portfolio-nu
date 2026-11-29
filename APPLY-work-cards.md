# Work page: label tiles

Unzip over the repo root. Replaces 2 theme files:
- themes/afl-profile/layouts/work/list.html
- themes/afl-profile/static/css/afl.css   (full CSS file)

## What it does
Every card on /work shows a tile with its type (Blog, Tutorial, Thought) instead of a cover image.
The type comes from `format:` in the post's front matter. Posts without it count as "blog".
Each type has its own tint, and a filter chip for a type appears as soon as one post uses it.
Cover images (`image:` in front matter) still appear at the top of the post itself.

## Switch back to cover images on the cards
Add this to hugo.yaml (top level):

    params:
      work:
        cardStyle: "image"

If you already have a `params:` block, add `work:` inside it. Posts with no cover keep the label tile.
Remove the setting (or use "label") for the tiles.

## Reclassify a post
Edit its front matter, e.g. `format: "tutorial"`. Any other word also works and gets the accent tint.
