# Applying the new design + Work section to portfolio-nu

This zip is cumulative: it contains everything from the first update plus the new Work section.
Unzip it over the root of your portfolio-nu repo.

Paths added or replaced:
- themes/afl-profile/          the theme (layouts, CSS, JS, game, markdown extras)
- hugo.yaml                    content + params unchanged; see "hugo.yaml changes" below
- archetypes/work.md           template used by `hugo new work/...`
- content/work/_index.md       the Work page heading and intro
- content/work/writing-guide.md  an example post that uses every feature (delete when done)
- content/play.md              the /play page
- content/blogs/_index.md      heading for the old /blogs list

First time only, retire the old theme submodule:

    git submodule deinit -f themes/hugo-profile
    git rm -f themes/hugo-profile
    rm -rf .git/modules/themes/hugo-profile

## hugo.yaml changes
If you already applied the first zip and edited hugo.yaml since, don't overwrite it. Just replace the
Blog menu entry with this one:

    - identifier: work
      name: Work
      title: Writing, tutorials and thoughts
      url: /work
      weight: 1

Everything else is in the first update: theme: afl-profile, a Play menu entry, navbar.monogram,
the module.mounts block for image thumbnails, and removal of the JSON output.

## Writing a post

    hugo new work/my-post.md      # creates content/work/my-post.md from archetypes/work.md
    hugo server -D                # preview, including drafts
    # set draft: false when ready, then commit and push

Front matter: title, date, draft, format (blog | tutorial | thought), description, tags,
image (optional cover), toc (false hides the contents sidebar), font ("sans" for a sans body),
github_link (optional button).

In the body, plain Markdown works, plus:
- fenced code with a language, optionally {title="file.py"}; each block gets a copy button
- tables, footnotes, task lists, blockquotes, <kbd>, <mark>, <details>
- {{< callout type="note|tip|warning|important" title="..." >}}Markdown{{< /callout >}}
- {{< figure src="/images/x.jpg" caption="..." >}}
- display math in a ```math fence; inline math with {{< tex `\rho < 1` >}}
- diagrams in a ```mermaid fence
See content/work/writing-guide.md for a working example of each.

## Good to know
- /work lists everything: new posts in content/work/ AND your 28 existing posts in content/blogs/.
  Old URLs (/blogs/post-27/ and so on) keep working. Existing posts pick up the new code blocks,
  heading links and contents sidebar automatically.
- Posts that use math or diagrams load KaTeX or Mermaid from the jsDelivr CDN, only on those pages.
  Fonts load from Google Fonts. Nothing else is loaded from third parties.
- The first build generates ~80 resized images (about 40s). Later builds are faster.
