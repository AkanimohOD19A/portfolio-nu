# Gallery: no-crop frames with ambient blur

Unzip over the repo root. This replaces 3 theme files only:

- themes/afl-profile/layouts/_default/gallery.html   framed tiles (photo + blurred backdrop)
- themes/afl-profile/layouts/partials/img.html       now rotates photos per EXIF before resizing
- themes/afl-profile/static/css/afl.css              frame styles (this is the full CSS file)

## Optional: change the frame shape
In content/gallery.md front matter add one of:

    frame: "landscape"   # default, 4:3
    frame: "square"      # 1:1
    frame: "portrait"    # 3:4

Photos are never cropped; whatever doesn't fit the frame is filled by a blurred copy of the photo.

## Optional: silence build warnings
Phone photos can make Hugo print "UserComment: expected []uint8" warnings. They are harmless, but to
silence them add this to hugo.yaml (top level, e.g. just above `markup:`):

    imaging:
      exif:
        excludeFields: "UserComment|MakerNote"

(It is already in the cumulative zip's hugo.yaml if you re-apply that one.)

## Why img.html changed
Some of your photos are stored sideways with an EXIF "rotate" flag. Browsers honor it on the original
file, but Hugo's resized copies ignored it, so those thumbnails came out sideways. The thumbnail step
now auto-orients first. This also applies to every other resized image on the site.

## Captions (title + description)
Add `title` and `description` under any photo in content/gallery.md:

     - src: "/gallery/100_2172.JPG"
       title: "Evening rehearsal"
       description: "Short line shown on the tile. In the viewer it appears in full, at the side."

- Tiles get a dark gradient across the bottom with the title and up to two lines of description.
- Clicking a photo opens the viewer with the title and full description beside the photo
  (below it on phones). Photos without a caption show no gradient and open centred.
- gallery-captions-template.yaml lists every photo with empty title/description lines to fill in.
- Plain text only. "\n\n" inside a description makes a new paragraph in the viewer.
