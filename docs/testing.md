# Verification

Run `npm test` from the repository root. Tests use Node's built-in test runner and mocked upstream responses, so live Wikipedia availability does not determine test results.

## Automated coverage

- Unique graph nodes and edges across branching, repeated visits, and cycles.
- Article-response normalization and empty search results.
- Network failures, missing pages, and upstream HTTP errors.
- Static application serving, empty API input, missing routes, and upstream failure responses.
- Saved sessions preserving notes, history, and branches through JSON serialization.
- Rejection of corrupt sessions, dangling connections, duplicate nodes, and invalid parents.
- Storage errors reaching the UI rather than silently claiming a successful save.

## Manual acceptance checks

1. Start with `npm start` and open the printed localhost URL.
2. Search `Albert Einstein`; select the exact title and follow a highlighted link.
3. Return using the map and follow another link. Confirm a branch, not duplicate nodes.
4. Press Back repeatedly. Confirm each click returns to the preceding article.
5. Write a note, reload, and reopen that article. Confirm the note remains.
6. Export the session. Start a new trail, then import the export; confirm map and notes return.
7. Import a text file containing invalid JSON. Confirm a readable error and unchanged trail.
8. Try whitespace and an unmatched search. Confirm no crash.
9. With Wikipedia unavailable, confirm errors preserve the existing map. Start the offline sample and follow Space exploration → Moon, then return and branch to Earth.
10. Use a narrow browser window and keyboard Tab/Enter navigation. Check that controls and article text remain usable.

## Clean checkout procedure

In a fresh terminal, clone the repository into an empty directory and follow the root README exactly. No files from an editor, old Java build, global package installation, or untracked configuration should be necessary. `npm test` and `npm start` must work directly after cloning with Node 22+ installed.

## Verified build — November 28, 2026

- Cloned the published GitHub repository into a fresh temporary checkout.
- Ran the README commands with Node 24.11.1: all eight tests passed, and `PORT=3001 npm start` served the app with no dependency installation.
- Confirmed live Wikipedia search for Albert Einstein and successful full-article retrieval.
- In the browser, verified hyperlink navigation, graph navigation, notes surviving reload, and the offline sample.
- In the clean checkout, verified two successive Back actions reach the starting article and disable Back, while preserving graph nodes.
- Downloaded a JSON export, cleared the sample trail, imported the file, and confirmed all three nodes, both connections, and the Moon note were restored.
- Inspected narrow and desktop layouts. The README screenshot is the clean-checkout sample run.

Automated tests exercise network failures through mocked responses. Wikipedia availability and complex article formatting remain external constraints.
