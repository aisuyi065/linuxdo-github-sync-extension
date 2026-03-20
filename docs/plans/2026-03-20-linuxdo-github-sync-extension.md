# Linux.do GitHub Sync Extension Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a Chrome MV3 extension that syncs the first post of a `linux.do` topic to a GitHub repository as both `Markdown` and high-fidelity `HTML`, mirrors topic images into the repository, and refuses duplicate syncs.

**Architecture:** Use a content script and popup as user entry points, with a background service worker orchestrating sync. Fetch content from the `Discourse` topic JSON API, process and normalize output in an offscreen DOM-capable extension document, then atomically commit all generated files with GitHub Git Data APIs.

**Tech Stack:** TypeScript, Chrome Extension MV3, esbuild, Vitest, Turndown with GFM plugin, DOM-capable offscreen document, GitHub REST API

---

### Task 1: Scaffold the extension workspace

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `scripts/build.mjs`
- Create: `scripts/copy-static.mjs`
- Create: `manifest.json`
- Create: `.gitignore`

**Step 1: Write the failing package metadata and build commands**

Create `package.json` with scripts for:

- `build`
- `watch`
- `test`

Include dependencies placeholders for:

- `turndown`
- `turndown-plugin-gfm`

Include dev dependencies placeholders for:

- `typescript`
- `esbuild`
- `vitest`

**Step 2: Write the TypeScript configuration**

Create `tsconfig.json` with:

- `target` set for modern Chrome
- `module` as `ESNext`
- `strict` enabled
- source root `src`
- output handled by esbuild

**Step 3: Write the build script**

Create `scripts/build.mjs` to bundle these entry points:

- `src/background/index.ts`
- `src/content/index.ts`
- `src/popup/index.ts`
- `src/options/index.ts`
- `src/offscreen/index.ts`

Output bundled assets under `dist/`.

**Step 4: Write static copy script**

Create `scripts/copy-static.mjs` to copy:

- `manifest.json`
- popup HTML
- options HTML
- offscreen HTML
- CSS files
- icons if present

into `dist/`.

**Step 5: Run build to verify scaffolding works**

Run: `npm run build`
Expected: build completes and `dist/` is created

**Step 6: Commit**

If this workspace is a git repository:

```bash
git add package.json tsconfig.json scripts/build.mjs scripts/copy-static.mjs manifest.json .gitignore
git commit -m "chore: scaffold chrome extension workspace"
```

If this workspace is not a git repository, skip this step.

### Task 2: Define shared types, messages, and storage helpers

**Files:**
- Create: `src/lib/types.ts`
- Create: `src/lib/messages.ts`
- Create: `src/lib/storage.ts`
- Create: `tests/lib/storage.test.ts`

**Step 1: Write the failing test**

Create `tests/lib/storage.test.ts` with cases for:

- validating required GitHub settings
- building default settings
- detecting missing token, owner, repo, or branch

**Step 2: Run test to verify it fails**

Run: `npm run test -- tests/lib/storage.test.ts`
Expected: FAIL because `src/lib/storage.ts` does not exist yet

**Step 3: Write minimal implementation**

Create:

- `src/lib/types.ts` for topic metadata, GitHub settings, sync result, processed assets
- `src/lib/messages.ts` for runtime message contracts between content, popup, background, and offscreen
- `src/lib/storage.ts` for:
  - settings defaults
  - settings validation
  - `chrome.storage.local` load and save helpers

**Step 4: Run test to verify it passes**

Run: `npm run test -- tests/lib/storage.test.ts`
Expected: PASS

**Step 5: Commit**

If this workspace is a git repository:

```bash
git add src/lib/types.ts src/lib/messages.ts src/lib/storage.ts tests/lib/storage.test.ts
git commit -m "feat: add shared types and settings storage helpers"
```

If this workspace is not a git repository, skip this step.

### Task 3: Implement topic URL parsing and topic JSON fetching

**Files:**
- Create: `src/lib/linuxdo.ts`
- Create: `tests/lib/linuxdo.test.ts`

**Step 1: Write the failing test**

Create `tests/lib/linuxdo.test.ts` covering:

- parsing valid `linux.do` topic URLs
- rejecting unsupported URLs
- building topic JSON URL from parsed topic context

**Step 2: Run test to verify it fails**

Run: `npm run test -- tests/lib/linuxdo.test.ts`
Expected: FAIL because `src/lib/linuxdo.ts` does not exist yet

**Step 3: Write minimal implementation**

Create `src/lib/linuxdo.ts` with:

- `parseTopicUrl(url: string)`
- `buildTopicJsonUrl(parsedTopic)`
- `fetchFirstPostTopicData(fetchImpl, parsedTopic)`

The fetch helper must extract:

- `topicId`
- `slug`
- `title`
- `author`
- `createdAt`
- `topicUrl`
- `cookedHtml`

from `post_stream.posts[0]`.

**Step 4: Run test to verify it passes**

Run: `npm run test -- tests/lib/linuxdo.test.ts`
Expected: PASS

**Step 5: Commit**

If this workspace is a git repository:

```bash
git add src/lib/linuxdo.ts tests/lib/linuxdo.test.ts
git commit -m "feat: add linuxdo topic parsing and fetch helpers"
```

If this workspace is not a git repository, skip this step.

### Task 4: Implement repository path rules and duplicate detection

**Files:**
- Create: `src/lib/paths.ts`
- Create: `tests/lib/paths.test.ts`

**Step 1: Write the failing test**

Create `tests/lib/paths.test.ts` covering:

- root directory normalization
- topic directory path generation
- `index.md` path generation
- `index.html` path generation
- asset filename ordering

**Step 2: Run test to verify it fails**

Run: `npm run test -- tests/lib/paths.test.ts`
Expected: FAIL because `src/lib/paths.ts` does not exist yet

**Step 3: Write minimal implementation**

Create `src/lib/paths.ts` with deterministic helpers for:

- `posts/<topicId>/index.md`
- `posts/<topicId>/index.html`
- `posts/<topicId>/assets/001.ext`

Keep title out of the filesystem key.

**Step 4: Run test to verify it passes**

Run: `npm run test -- tests/lib/paths.test.ts`
Expected: PASS

**Step 5: Commit**

If this workspace is a git repository:

```bash
git add src/lib/paths.ts tests/lib/paths.test.ts
git commit -m "feat: add deterministic topic output paths"
```

If this workspace is not a git repository, skip this step.

### Task 5: Implement GitHub repository reads and atomic commit builder

**Files:**
- Create: `src/lib/github.ts`
- Create: `tests/lib/github.test.ts`

**Step 1: Write the failing test**

Create `tests/lib/github.test.ts` covering:

- duplicate existence check against `index.md`
- blob request payload creation
- tree request payload creation
- commit request payload creation

**Step 2: Run test to verify it fails**

Run: `npm run test -- tests/lib/github.test.ts`
Expected: FAIL because `src/lib/github.ts` does not exist yet

**Step 3: Write minimal implementation**

Create `src/lib/github.ts` with helpers for:

- authenticated GitHub fetch
- repository file existence check
- reading branch head ref
- reading commit and tree sha
- creating blobs
- creating a tree
- creating a commit
- updating the branch ref

The implementation must support one atomic topic commit.

**Step 4: Run test to verify it passes**

Run: `npm run test -- tests/lib/github.test.ts`
Expected: PASS

**Step 5: Commit**

If this workspace is a git repository:

```bash
git add src/lib/github.ts tests/lib/github.test.ts
git commit -m "feat: add github api helpers for atomic topic commits"
```

If this workspace is not a git repository, skip this step.

### Task 6: Build the DOM-capable offscreen processor for HTML and Markdown output

**Files:**
- Create: `src/offscreen/index.html`
- Create: `src/offscreen/index.ts`
- Create: `src/lib/offscreen-client.ts`
- Create: `src/lib/processor-types.ts`
- Create: `tests/lib/offscreen-client.test.ts`

**Step 1: Write the failing test**

Create `tests/lib/offscreen-client.test.ts` covering:

- offscreen request payload formatting
- processed result shape

**Step 2: Run test to verify it fails**

Run: `npm run test -- tests/lib/offscreen-client.test.ts`
Expected: FAIL because the offscreen client does not exist yet

**Step 3: Write minimal implementation**

Create:

- `src/offscreen/index.html` as the offscreen document shell
- `src/offscreen/index.ts` to:
  - parse `cookedHtml`
  - rewrite image URLs
  - build `index.html`
  - convert processed HTML to `Markdown` via `turndown` and GFM plugin
- `src/lib/offscreen-client.ts` so the background worker can open and message the offscreen document
- `src/lib/processor-types.ts` for request and response contracts

**Step 4: Run test to verify it passes**

Run: `npm run test -- tests/lib/offscreen-client.test.ts`
Expected: PASS

**Step 5: Commit**

If this workspace is a git repository:

```bash
git add src/offscreen/index.html src/offscreen/index.ts src/lib/offscreen-client.ts src/lib/processor-types.ts tests/lib/offscreen-client.test.ts
git commit -m "feat: add offscreen processor for markdown and html generation"
```

If this workspace is not a git repository, skip this step.

### Task 7: Implement image mirroring and asset rewriting

**Files:**
- Create: `src/lib/assets.ts`
- Create: `tests/lib/assets.test.ts`

**Step 1: Write the failing test**

Create `tests/lib/assets.test.ts` covering:

- image URL extraction from processed HTML
- content-type to extension mapping
- deterministic asset naming
- rewritten relative asset links

**Step 2: Run test to verify it fails**

Run: `npm run test -- tests/lib/assets.test.ts`
Expected: FAIL because `src/lib/assets.ts` does not exist yet

**Step 3: Write minimal implementation**

Create `src/lib/assets.ts` with helpers for:

- extracting image URLs from HTML
- downloading image bytes
- mapping MIME types to file extensions
- generating `assets/001.ext` filenames
- building rewritten relative paths

The implementation must fail fast if any required image download fails.

**Step 4: Run test to verify it passes**

Run: `npm run test -- tests/lib/assets.test.ts`
Expected: PASS

**Step 5: Commit**

If this workspace is a git repository:

```bash
git add src/lib/assets.ts tests/lib/assets.test.ts
git commit -m "feat: add mirrored asset download and path rewriting helpers"
```

If this workspace is not a git repository, skip this step.

### Task 8: Implement the background sync orchestrator

**Files:**
- Create: `src/background/index.ts`
- Create: `src/lib/sync.ts`
- Create: `tests/lib/sync.test.ts`

**Step 1: Write the failing test**

Create `tests/lib/sync.test.ts` covering:

- missing settings rejection
- unsupported URL rejection
- duplicate topic short-circuit
- successful sync calling the expected pipeline stages in order
- image failure aborting before GitHub ref update

**Step 2: Run test to verify it fails**

Run: `npm run test -- tests/lib/sync.test.ts`
Expected: FAIL because the sync orchestrator does not exist yet

**Step 3: Write minimal implementation**

Create:

- `src/lib/sync.ts` for the end-to-end sync pipeline
- `src/background/index.ts` to receive runtime messages from popup and content script and dispatch sync

The orchestrator must:

- validate settings
- parse URL
- fetch topic JSON
- check duplicate existence
- download images
- request processed `Markdown` and `HTML` from the offscreen document
- atomically commit files to GitHub
- return clear success and failure results

**Step 4: Run test to verify it passes**

Run: `npm run test -- tests/lib/sync.test.ts`
Expected: PASS

**Step 5: Commit**

If this workspace is a git repository:

```bash
git add src/background/index.ts src/lib/sync.ts tests/lib/sync.test.ts
git commit -m "feat: add end-to-end sync orchestrator"
```

If this workspace is not a git repository, skip this step.

### Task 9: Build the options page

**Files:**
- Create: `src/options/index.html`
- Create: `src/options/index.ts`
- Create: `src/options/style.css`

**Step 1: Write the failing manual expectation**

Document expected behavior:

- save token, owner, repo, branch, root directory, and pages URL
- show validation errors inline
- test GitHub connectivity

**Step 2: Write minimal implementation**

Create the options page with:

- form fields for all required settings
- save action
- test connection action
- human-readable status messages

**Step 3: Run build to verify page bundles**

Run: `npm run build`
Expected: PASS and options assets copied into `dist/`

**Step 4: Commit**

If this workspace is a git repository:

```bash
git add src/options/index.html src/options/index.ts src/options/style.css
git commit -m "feat: add github settings options page"
```

If this workspace is not a git repository, skip this step.

### Task 10: Build the popup experience

**Files:**
- Create: `src/popup/index.html`
- Create: `src/popup/index.ts`
- Create: `src/popup/style.css`

**Step 1: Write the failing manual expectation**

Document expected behavior:

- show whether active tab is a supported topic
- show topic title if available
- allow sync trigger
- show latest sync result

**Step 2: Write minimal implementation**

Create the popup page and wire it to:

- inspect the active tab URL
- send sync messages to background
- render success, duplicate, and error states

**Step 3: Run build to verify popup bundles**

Run: `npm run build`
Expected: PASS and popup assets copied into `dist/`

**Step 4: Commit**

If this workspace is a git repository:

```bash
git add src/popup/index.html src/popup/index.ts src/popup/style.css
git commit -m "feat: add popup sync entrypoint"
```

If this workspace is not a git repository, skip this step.

### Task 11: Build the page-level button injection

**Files:**
- Create: `src/content/index.ts`
- Create: `src/content/style.css`

**Step 1: Write the failing manual expectation**

Document expected behavior:

- inject a `同步到 GitHub` button only on supported topic pages
- avoid duplicate button injection
- show pending, success, duplicate, and failure states inline

**Step 2: Write minimal implementation**

Create the content script to:

- detect topic pages
- inject the button
- call background sync
- update UI state from returned sync results

**Step 3: Run build to verify content script bundles**

Run: `npm run build`
Expected: PASS and content assets copied into `dist/`

**Step 4: Commit**

If this workspace is a git repository:

```bash
git add src/content/index.ts src/content/style.css
git commit -m "feat: add in-page sync button"
```

If this workspace is not a git repository, skip this step.

### Task 12: Add extension polish and manifest wiring

**Files:**
- Modify: `manifest.json`
- Create: `src/assets/icon16.png`
- Create: `src/assets/icon48.png`
- Create: `src/assets/icon128.png`

**Step 1: Write the failing manual expectation**

Document expected behavior:

- manifest loads popup, options page, background worker, content script, and offscreen document correctly
- required permissions are declared
- icons show correctly in Chrome

**Step 2: Write minimal implementation**

Update `manifest.json` to declare:

- MV3 metadata
- popup
- options page
- background service worker
- content script match patterns
- permissions
- host permissions
- offscreen document reasons if needed

Add simple extension icons.

**Step 3: Run build to verify final extension package**

Run: `npm run build`
Expected: PASS and `dist/manifest.json` references valid built assets

**Step 4: Commit**

If this workspace is a git repository:

```bash
git add manifest.json src/assets/icon16.png src/assets/icon48.png src/assets/icon128.png
git commit -m "feat: wire manifest and extension assets"
```

If this workspace is not a git repository, skip this step.

### Task 13: Verify the full extension manually in Chrome 146

**Files:**
- Create: `docs/manual-test-checklist.md`

**Step 1: Write manual verification checklist**

Create `docs/manual-test-checklist.md` with scenarios for:

- configuring GitHub settings
- syncing a text-only topic
- syncing a topic with multiple images
- confirming duplicate detection
- checking repository output
- validating `Markdown` rendering
- validating `HTML` fidelity

**Step 2: Run the automated tests**

Run: `npm run test`
Expected: PASS

**Step 3: Build the extension**

Run: `npm run build`
Expected: PASS

**Step 4: Load unpacked extension in Chrome**

Load: `dist/`
Expected: extension loads without manifest errors

**Step 5: Execute the manual checklist**

Expected:

- both entry points work
- topic sync writes one atomic commit
- repository files match the design
- repeated sync shows `已同步`

**Step 6: Commit**

If this workspace is a git repository:

```bash
git add docs/manual-test-checklist.md
git commit -m "docs: add manual verification checklist"
```

If this workspace is not a git repository, skip this step.
