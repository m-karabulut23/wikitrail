import { emptyTrail, visit, goBack } from "./trail.js";
import { readableContent } from "./content.js";
import { renderGraph } from "./graph.js";
import { samples } from "./demo.js";
import { loadSession, saveSession, validateSession } from "./storage.js";

const $ = (selector) => document.querySelector(selector);
let trail = emptyTrail();
let zoom = 1;
let demoMode = false;
let requestVersion = 0;
let searchVersion = 0;
const cache = new Map();

function notice(message = "") {
  $("#notice").textContent = message;
  $("#notice").hidden = !message;
}
async function api(path) {
  const response = await fetch(path, { signal: AbortSignal.timeout(16000) });
  const result = await response.json();
  if (!response.ok)
    throw new Error(
      result.error || "Unable to load this topic. Please try again.",
    );
  return result;
}
function persist() {
  try {
    saveSession({ trail, demoMode });
    $("#save-status").textContent =
      "Saved in this browser · Export a backup anytime";
  } catch {
    $("#save-status").textContent =
      "Browser storage unavailable. Export to keep your trail.";
  }
}
function renderTrail() {
  $("#trail-count").textContent = trail.nodes.length;
  $("#map-count").textContent =
    ` · ${trail.nodes.length} articles · ${trail.edges.length} connections`;
  $("#graph-empty").hidden = trail.nodes.length > 0;
  $("#trail-list").replaceChildren();
  trail.nodes.forEach((node, index) => {
    const button = document.createElement("button");
    button.className =
      "trail-item" + (node.title === trail.current ? " selected" : "");
    button.textContent = `${String(index + 1).padStart(2, "0")}   ${node.title}`;
    button.addEventListener("click", () => openArticle(node.title));
    $("#trail-list").append(button);
  });
  $("#back").disabled = trail.history.length < 2;
  renderGraph($("#graph"), trail, openArticle, zoom);
}
async function openArticle(title, parent = null, goingBack = false) {
  const version = ++requestVersion;
  ++searchVersion;
  notice(`Opening ${title}…`);
  $("#reader-label").textContent = "LOADING ARTICLE…";
  try {
    const key = `${demoMode}:${title}`;
    let article = cache.get(key);
    if (!article) {
      if (demoMode) {
        if (!samples[title])
          throw new Error(
            "This topic is not in the offline sample. Start a new trail to search live Wikipedia.",
          );
        article = { title, html: samples[title] };
      } else
        article = await api(`/api/article?title=${encodeURIComponent(title)}`);
      cache.set(key, article);
    }
    if (version !== requestVersion) return;
    if (goingBack) {
      goBack(trail);
    } else visit(trail, article.title, parent);
    $("#welcome").hidden = true;
    $("#article").hidden = false;
    $("#article-title").textContent = article.title;
    $("#article-body").replaceChildren(readableContent(article.html));
    $("#source").hidden = demoMode;
    $("#article-attribution").hidden = demoMode;
    $("#source").href =
      `https://en.wikipedia.org/wiki/${encodeURIComponent(article.title.replaceAll(" ", "_"))}`;
    notice(
      demoMode
        ? "Offline sample · Original demonstration text, not a live Wikipedia article."
        : "",
    );
    $("#note").value = Object.hasOwn(trail.notes, article.title)
      ? trail.notes[article.title]
      : "";
    persist();
    renderTrail();
    $("#article-title").focus();
  } catch (error) {
    if (version === requestVersion)
      notice(
        error.name === "TimeoutError"
          ? "The request timed out. Please try again."
          : error.message,
      );
  } finally {
    if (version === requestVersion)
      $("#reader-label").textContent = demoMode
        ? "OFFLINE SAMPLE"
        : "THE READING ROOM";
  }
}
function startLiveArticle(title) {
  if (demoMode) {
    if (
      !confirm(
        "Leave the offline sample and start a live trail? Export the sample first if you want to keep its notes.",
      )
    )
      return;
    reset();
  }
  $("#results").replaceChildren();
  openArticle(title);
}
$("#search-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = $("#search").value.trim();
  if (!query) return notice("Enter a topic to search Wikipedia.");
  const version = ++searchVersion;
  notice("Searching Wikipedia…");
  $("#results").replaceChildren();
  try {
    const results = await api(`/api/search?q=${encodeURIComponent(query)}`);
    if (version !== searchVersion) return;
    notice(
      results.length
        ? ""
        : "No articles found. Try a broader topic or different spelling.",
    );
    for (const result of results) {
      const button = document.createElement("button");
      button.className = "search-result";
      const title = document.createElement("strong");
      title.textContent = result.title;
      const description = document.createElement("span");
      description.textContent = new DOMParser().parseFromString(
        result.snippet,
        "text/html",
      ).body.textContent;
      button.append(title, description);
      button.addEventListener("click", () => {
        startLiveArticle(result.title);
      });
      $("#results").append(button);
    }
  } catch (error) {
    if (version === searchVersion)
      notice(
        `Search unavailable. ${error.message} You can still try the offline sample.`,
      );
  }
});
$("#article-body").addEventListener("click", (event) => {
  const link = event.target.closest("a[data-article]");
  if (link) {
    event.preventDefault();
    openArticle(link.dataset.article, trail.current);
  }
});
$("#back").addEventListener("click", () => {
  if (trail.history.length > 1) openArticle(trail.history.at(-2), null, true);
});
function reset() {
  ++requestVersion;
  ++searchVersion;
  trail = emptyTrail();
  demoMode = false;
  zoom = 1;
  $("#article").hidden = true;
  $("#welcome").hidden = false;
  $("#source").hidden = true;
  $("#results").replaceChildren();
  $("#reader-label").textContent = "THE READING ROOM";
  notice();
  persist();
  renderTrail();
}
$("#new-trail").addEventListener("click", () => {
  if (
    !trail.nodes.length ||
    confirm("Start a new trail? The current map will be cleared.")
  )
    reset();
});
$("#demo").addEventListener("click", () => {
  reset();
  demoMode = true;
  openArticle("Space exploration");
});
document.querySelectorAll("[data-topic]").forEach((button) =>
  button.addEventListener("click", () => {
    startLiveArticle(button.dataset.topic);
  }),
);
$("#zoom-in").addEventListener("click", () => {
  zoom = Math.min(2, zoom + 0.2);
  renderTrail();
});
$("#zoom-out").addEventListener("click", () => {
  zoom = Math.max(0.4, zoom - 0.2);
  renderTrail();
});
$("#fit-map").addEventListener("click", () => {
  zoom = 1;
  renderTrail();
});
$("#note").addEventListener("input", () => {
  if (!trail.current) return;
  Object.defineProperty(trail.notes, trail.current, {
    value: $("#note").value,
    enumerable: true,
    writable: true,
    configurable: true,
  });
  persist();
});
$("#export").addEventListener("click", () => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ trail, demoMode }, null, 2)], {
      type: "application/json",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "wikitrail-session.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("#import").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 2000000) throw Error("Choose a session smaller than 2 MB.");
    const session = validateSession(JSON.parse(await file.text()));
    if (
      trail.nodes.length &&
      !confirm(
        "Replace the current trail with this saved session? Export first if you want to keep it.",
      )
    )
      return;
    ++requestVersion;
    trail = session.trail;
    demoMode = session.demoMode;
    $("#article").hidden = true;
    $("#welcome").hidden = !trail.current;
    $("#source").hidden = true;
    persist();
    renderTrail();
    if (trail.current) await openArticle(trail.current);
    else notice("Empty trail imported. Search for a starting point.");
  } catch (error) {
    notice(`Could not import this file. ${error.message}`);
  } finally {
    event.target.value = "";
  }
});
try {
  const session = loadSession();
  if (session) {
    trail = session.trail;
    demoMode = session.demoMode;
    if (trail.current) openArticle(trail.current);
  }
} catch {
  notice(
    "The saved session could not be restored. You can start a new trail or import a backup.",
  );
}
renderTrail();
