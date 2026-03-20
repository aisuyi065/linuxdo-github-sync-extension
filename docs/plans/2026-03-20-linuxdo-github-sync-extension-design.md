# Linux.do GitHub Sync Extension Design

**Date:** 2026-03-20
**Status:** Approved
**Target Browser:** Chrome 146.0.7680.81 (64-bit)

## Goal

Build a Chrome MV3 extension that lets the user sync the first post of a `linux.do` topic to a GitHub repository from either:

- a page-level button injected into the topic page
- the Chrome toolbar popup

The sync must:

- store the topic as a readable `Markdown` file in the repository
- mirror all images referenced by the first post into the repository
- generate a high-fidelity `HTML` snapshot so layout remains close to the original topic
- refuse duplicate syncs and show `已同步` if the topic already exists
- write all topic files atomically so the repository never contains partial results

## Approved Product Decisions

### Scope

- Sync only the first post of the current topic
- Do not sync replies

### Triggering

- Support both triggers:
  - injected page button
  - toolbar popup action

### Storage Format

- Generate both:
  - `Markdown` archive for GitHub repository reading
  - `HTML` snapshot for higher-fidelity rendering

### Image Strategy

- Download post images and upload them into the target repository
- Rewrite both `Markdown` and `HTML` to use repository-relative image paths

### Duplicate Policy

- Use the topic as an idempotent unit
- If the topic already exists in the repository, do not upload again
- Show `已同步`

## Key Constraint: GitHub Rendering Limits

GitHub repository `Markdown` rendering cannot reproduce `Discourse` topic styling 1:1. GitHub sanitizes large parts of raw HTML and does not preserve arbitrary page-level styling. As a result:

- `Markdown` is optimized for stable repository reading
- `HTML` snapshot is optimized for higher-fidelity presentation
- GitHub Pages is the recommended way to view the high-fidelity snapshot

This design explicitly separates:

- semantic readability in `Markdown`
- layout fidelity in `HTML`

## Architecture Overview

The extension uses `linux.do` topic pages as the user interaction surface, but treats the `Discourse` topic JSON API as the source of truth for content extraction.

The sync flow is:

1. detect the active topic
2. fetch `topic JSON`
3. extract the first post
4. mirror all images
5. generate `Markdown` and `HTML`
6. atomically commit all output files to GitHub

## Chosen Approach

### Rejected: DOM Scraping as Primary Source

Pure DOM scraping was rejected because it is too fragile:

- CSS selectors can break when the site changes
- rendered content is harder to normalize
- image extraction and metadata extraction are less reliable

### Chosen: Discourse JSON + Repository Snapshot

The extension will fetch:

- `https://linux.do/t/<slug>/<topicId>.json`

This gives stable access to:

- topic title
- topic metadata
- first post `cooked HTML`
- author
- created time

This approach reduces coupling to `linux.do` front-end implementation details and makes the sync pipeline more stable.

## Extension Modules

### `content script`

Responsibilities:

- detect supported `linux.do` topic pages
- inject a `同步到 GitHub` button into the page
- collect topic context from the current page URL
- display sync status feedback in-page

### `popup`

Responsibilities:

- inspect the active tab
- show whether the current page can be synced
- allow one-click sync from the toolbar
- display the latest result for the active page

### `background service worker`

Responsibilities:

- orchestrate the full sync pipeline
- validate settings
- fetch topic JSON
- fetch image binaries
- check duplicate existence in GitHub
- generate output files
- create an atomic Git commit through GitHub APIs

### `options page`

Responsibilities:

- save GitHub configuration
- test repository connectivity
- store display-related settings such as optional GitHub Pages base URL

## Output Model

Each topic gets its own stable directory keyed by `topic_id`.

Example:

```text
posts/
  1783491/
    index.md
    index.html
    assets/
      001.png
      002.webp
      003.gif
```

This ensures:

- deterministic paths
- easy duplicate detection
- no title-based path collisions
- image and topic content stay grouped together

## `Markdown` Output Rules

The repository `Markdown` file is intended for direct reading inside GitHub.

It must include:

- title
- author
- publish time
- original topic URL
- optional link to the high-fidelity `HTML` page
- normalized topic body

It should preserve:

- headings
- paragraphs
- emphasis
- blockquotes
- ordered and unordered lists
- code blocks
- tables
- images
- topic links

It does not need to reproduce the exact visual styling of `linux.do`.

## `HTML` Snapshot Rules

The repository `HTML` file is intended to preserve layout more faithfully.

It will:

- use the `Discourse cooked HTML` body as the base content
- inject local stylesheet rules for topic-body presentation
- rewrite all image URLs to repository-relative asset paths
- avoid depending on remote `linux.do` CSS

The goal is:

- stable self-contained rendering
- near-original content layout
- better visual fidelity than GitHub `Markdown`

## Settings Model

The extension stores the following configuration in `chrome.storage.local`:

- GitHub personal access token
- repository owner
- repository name
- branch name
- root directory, default `posts`
- optional GitHub Pages base URL
- `HTML` snapshot enabled flag, default on

`chrome.storage.local` is used instead of sync storage to avoid silently replicating credentials across browser profiles.

## Permissions

### Extension Permissions

- `storage`
- `activeTab`
- `scripting`

### Host Permissions

- `https://linux.do/*`
- `https://*.linux.do/*`
- `https://api.github.com/*`
- `https://*/*`

The broad host permission is required because post images may be hosted outside `linux.do`. Without this, mirrored image support would be incomplete.

## Duplicate Detection

Duplicate detection is path-based and deterministic.

The extension checks whether:

- `posts/<topicId>/index.md`

already exists in the target branch.

If it exists:

- stop the sync
- do not upload anything
- return `已同步`

## Atomic GitHub Write Strategy

The extension must avoid partial uploads. Multi-file sync should never leave a repository in a half-written state.

Instead of writing each file separately through repeated contents writes, the sync pipeline should:

1. read the branch head
2. create blobs for all generated files
3. create one new tree
4. create one new commit
5. update the branch reference once

This produces all-or-nothing topic commits.

## Error Handling

Errors must be explicit and user-readable.

Required failure cases:

- missing GitHub settings
- current page is not a supported topic page
- topic JSON fetch failure
- image download failure
- GitHub authentication failure
- missing repository or branch
- GitHub rate limit issues

The extension must not respond with opaque messages like `Unknown error` when the underlying failure can be identified.

## Testing Strategy

### Unit Tests

Test:

- topic URL parsing
- output path generation
- image path rewriting
- `Markdown` generation
- GitHub commit payload construction

### Manual Tests

Test at least:

- text-only topic
- topic with multiple images
- topic with code blocks
- topic with tables and blockquotes
- topic with external-hosted images

### Browser Validation

Validate in:

- Chrome 146.0.7680.81 (64-bit)

Check:

- page-level button injection
- popup behavior
- options page save and validation
- successful sync
- duplicate detection
- failure messaging

## Acceptance Criteria

The feature is considered complete when:

1. the extension can be loaded in Chrome 146
2. both the page button and popup can start a sync
3. only the first post is archived
4. images are mirrored into the repository and render from repository-relative paths
5. both `index.md` and `index.html` are created
6. duplicate topics return `已同步` without any write
7. topic writes are atomic
8. failure messages are specific and readable
9. `index.md` is readable in GitHub
10. `index.html` preserves layout well enough for high-fidelity viewing

## Risks and Tradeoffs

### GitHub `Markdown` Fidelity

`Markdown` will preserve structure, not exact forum styling. This is a platform limitation, not an implementation defect.

### External Image Availability

Mirroring images requires broad host fetch permissions. Narrowing permissions would reduce completeness.

### Content Processing Environment

The extension may need a DOM-capable processing environment for HTML normalization and `Markdown` generation. This should be solved in implementation without changing the product contract above.

## Workspace Note

The current workspace at design time is not a Git repository. The brainstorming workflow normally expects the design document to be committed, but that step cannot be executed until the workspace is initialized as a repository or moved into one.
