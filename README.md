# WikiTrail

An interactive Wikipedia reader that maps the connections you discover as you follow article links.

## The Problem

Wikipedia makes it easy to follow an interesting link—and lose your original research question a dozen tabs later. WikiTrail combines a focused reading view with a branching map, so you can explore related ideas and return to any earlier article without losing the thread.

## How It Works

Search for a topic and select an article. WikiTrail requests the article from Wikipedia, removes navigation clutter, and displays its text with clickable links. Following a Wikipedia article link opens it in the reader and connects it to the article you came from. Revisited articles reuse the same node; new connections remain visible. Click a map node or sidebar entry to revisit it, or use **Back** to retrace your reading history.

Your map and article notes save automatically in this browser. **Export trail** downloads a JSON backup; **Import trail** restores a validated backup. Article content is cached only for the current page session; opening live articles after a reload requires an internet connection.

![WikiTrail system architecture](docs/architecture.svg)

The original proposal was a Java terminal app with a future Swing graph. The final implementation uses a browser interface and a small Node server to make inline article navigation and the graph the main experience. The original search, navigation, and history goals remain; notes and saved sessions implement the original Schedule features. Historical planning files are retained under [`docs/planning/`](docs/planning/).

## Tech Stack

- **Language:** JavaScript (ES modules), HTML, CSS.
- **Runtime:** Node.js 22 or newer; built-in HTTP server, `fetch`, and test runner.
- **Interface:** Browser DOM APIs and SVG; responsive CSS and keyboard-accessible controls.
- **External service:** English Wikipedia's [MediaWiki Action API](https://www.mediawiki.org/wiki/API:Main_page), using [search](https://www.mediawiki.org/wiki/API:Search) and [article parsing](https://www.mediawiki.org/wiki/API:Parsing_wikitext).
- **Storage:** Browser `localStorage` for the current session; JSON files for portable backups. No database or account.
- **Dependencies:** No third-party runtime packages, API keys, Java, Maven, or build tools required.

## Setup

1. Install [Node.js](https://nodejs.org/) **22 or newer** (npm is included) and [Git](https://git-scm.com/downloads). Use a current Chrome, Firefox, Edge, or Safari browser.
2. Open a new terminal and clone the repository:

   ```sh
   git clone https://github.com/m-karabulut23/wikitrail.git
   cd wikitrail
   ```

3. Check Node and run the tests:

   ```sh
   node --version
   npm test
   ```

   Expected: all tests pass. The tests use mock Wikipedia responses and do not require internet access. They temporarily open a localhost port.

4. Start the application:

   ```sh
   npm start
   ```

   Expected terminal output:

   ```text
   WikiTrail is ready at http://localhost:3000
   ```

5. Open **[http://localhost:3000](http://localhost:3000)**. No `npm install` or build command is needed. Keep the terminal open; press `Ctrl+C` to stop the server.

If port 3000 is already occupied, use `PORT=3001 npm start` on macOS/Linux, or `$env:PORT=3001; npm start` in PowerShell, then open `http://localhost:3001`. Browser storage is separate for each origin/port.

### Example input and output

**Live Wikipedia:** Search `Albert Einstein`, choose the matching result, then click an article link in the text. The reader opens the linked article, the sidebar gains a visited title, and the graph adds a connecting branch. Click **Albert Einstein** in the graph to return and follow a different link.

**Repeatable offline example:** Click **Try an offline sample trail**. Open **Moon** from **Space exploration**, return to **Space exploration** using the map, and click **Earth**. The result is three article nodes and two branches:

```text
Space exploration ──→ Moon
                  └─→ Earth
```

The sample uses clearly labeled original demonstration text, not downloaded Wikipedia content. It works with the local server running even when Wikipedia is unavailable. Write a note on Moon, reload, and reopen Moon to see the saved note. Export the trail to keep a separate backup.

![WikiTrail running with the offline sample, branching graph, and article notes](docs/app-preview.png)

### Error handling

- Blank/whitespace input is rejected; unsuccessful searches show a no-results message.
- Missing articles, connection failures, and Wikipedia rate limits show a readable error while preserving the existing trail.
- Requests time out rather than leaving the UI loading indefinitely.
- Invalid or oversized imported files are rejected without replacing the current trail.
- If browser storage is blocked or full, the app reports it and JSON export remains available.
- A local server must remain running. The offline sample is not a service-worker install or an offline copy of Wikipedia.

## Repository Guide

```text
public/
  index.html          App layout and accessible controls
  styles.css          Responsive reader and graph styling
  js/
    app.js            UI events, navigation, and request coordination
    content.js        Allowlisted article HTML and internal link handling
    graph.js          SVG layout and interactive nodes
    trail.js          Unique articles, relationships, and visit history
    storage.js        Session validation and local persistence
    demo.js           Original offline sample articles
server/
  index.js            Static serving and validated API routes
  wikipedia.js        Wikipedia requests, timeouts, and error translation
test/                 Node unit and HTTP integration tests
docs/
  architecture.svg    Diagram of the implemented system
  testing.md          Automated and manual verification guide
  planning/           Archived original proposal artifacts
```

## Roadmap

- [x] **MVP:** Search Wikipedia and read article content.
- [x] **MVP:** Follow article hyperlinks and return to visited articles.
- [x] **MVP:** Track reading history with reliable Back navigation.
- [x] Interactive branching graph with clickable nodes, zoom, and fit controls.
- [x] **Schedule:** Per-article research notes.
- [x] **Schedule:** Automatic session persistence and JSON import/export. Implemented on `codex/saved-trails` and merged into `main`.
- [x] Network/invalid-input handling and an offline sample.
- [x] Automated tests, responsive interface, and updated architecture documentation.
- [ ] Graph panning and improved layout for very large research trails.
- [ ] Optional contextual explanations and structured research summaries.
- [ ] Recommendations based on a reader's explored topics.

## Limitations and Content Credits

WikiTrail currently uses English Wikipedia. It simplifies article layout: infoboxes, navigation boxes, and citation lists are omitted for reading clarity; the **Read on Wikipedia** link provides the original references and layout. Complex mathematical or media formatting may be simplified. Graphs are intended for small-to-medium research sessions; very large maps become dense.

Wikipedia article text remains available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); individual media may have other licenses. Original articles link to their contributors and licensing details. WikiTrail is an independent student project, not affiliated with Wikipedia or the Wikimedia Foundation.

## Author

Mehmet Karabulut · [GitHub](https://github.com/m-karabulut23)
