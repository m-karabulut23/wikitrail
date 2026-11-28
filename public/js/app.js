import { emptyTrail, visit } from './trail.js';
import { readableContent } from './content.js';
import { renderGraph } from './graph.js';
import { samples } from './demo.js';

const $ = selector => document.querySelector(selector);
let trail = emptyTrail();
let zoom = 1;
let demoMode = false;
let requestVersion = 0;
const cache = new Map();

function notice(message = '') {
  $('#notice').textContent = message;
  $('#notice').hidden = !message;
}
async function api(path) {
  const response = await fetch(path, { signal: AbortSignal.timeout(16000) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Unable to load this topic. Please try again.');
  return result;
}
function renderTrail() {
  $('#trail-count').textContent = trail.nodes.length;
  $('#map-count').textContent = ` · ${trail.nodes.length} articles · ${trail.edges.length} connections`;
  $('#graph-empty').hidden = trail.nodes.length > 0;
  $('#trail-list').replaceChildren();
  trail.nodes.forEach((node, index) => {
    const button = document.createElement('button');
    button.className = 'trail-item' + (node.title === trail.current ? ' selected' : '');
    button.textContent = `${String(index + 1).padStart(2, '0')}   ${node.title}`;
    button.addEventListener('click', () => openArticle(node.title));
    $('#trail-list').append(button);
  });
  $('#back').disabled = trail.history.length < 2;
  renderGraph($('#graph'), trail, openArticle, zoom);
}
async function openArticle(title, parent = null, goingBack = false) {
  const version = ++requestVersion;
  notice(`Opening ${title}…`);
  $('#reader-label').textContent = 'LOADING ARTICLE…';
  try {
    const key = `${demoMode}:${title}`;
    let article = cache.get(key);
    if (!article) {
      if (demoMode) {
        if (!samples[title]) throw new Error('This topic is not in the offline sample. Start a new trail to search live Wikipedia.');
        article = { title, html: samples[title] };
      } else article = await api(`/api/article?title=${encodeURIComponent(title)}`);
      cache.set(key, article);
    }
    if (version !== requestVersion) return;
    if (goingBack) trail.history.pop();
    visit(trail, article.title, parent);
    $('#welcome').hidden = true; $('#article').hidden = false;
    $('#article-title').textContent = article.title;
    $('#article-body').replaceChildren(readableContent(article.html));
    $('#source').hidden = false;
    $('#source').href = `https://en.wikipedia.org/wiki/${encodeURIComponent(article.title.replaceAll(' ', '_'))}`;
    notice(demoMode ? 'Offline sample · Original demonstration text, not a live Wikipedia article.' : '');
    renderTrail();
    $('#article-title').focus({ preventScroll: true });
  } catch (error) {
    if (version === requestVersion) notice(error.name === 'TimeoutError' ? 'The request timed out. Please try again.' : error.message);
  } finally {
    if (version === requestVersion) $('#reader-label').textContent = demoMode ? 'OFFLINE SAMPLE' : 'THE READING ROOM';
  }
}
$('#search-form').addEventListener('submit', async event => {
  event.preventDefault();
  const query = $('#search').value.trim();
  if (!query) return notice('Enter a topic to search Wikipedia.');
  const version = ++requestVersion;
  notice('Searching Wikipedia…'); $('#results').replaceChildren();
  try {
    const results = await api(`/api/search?q=${encodeURIComponent(query)}`);
    if (version !== requestVersion) return;
    notice(results.length ? '' : 'No articles found. Try a broader topic or different spelling.');
    for (const result of results) {
      const button = document.createElement('button');
      button.className = 'search-result';
      const title = document.createElement('strong'); title.textContent = result.title;
      const description = document.createElement('span');
      description.textContent = new DOMParser().parseFromString(result.snippet, 'text/html').body.textContent;
      button.append(title, description);
      button.addEventListener('click', () => { demoMode = false; $('#results').replaceChildren(); openArticle(result.title); });
      $('#results').append(button);
    }
  } catch (error) { if (version === requestVersion) notice(`Search unavailable. ${error.message} You can still try the offline sample.`); }
});
$('#article-body').addEventListener('click', event => {
  const link = event.target.closest('a[data-article]');
  if (link) { event.preventDefault(); openArticle(link.dataset.article, trail.current); }
});
$('#back').addEventListener('click', () => { if (trail.history.length > 1) openArticle(trail.history.at(-2), null, true); });
function reset() {
  ++requestVersion; trail = emptyTrail(); demoMode = false; zoom = 1;
  $('#article').hidden = true; $('#welcome').hidden = false; $('#source').hidden = true;
  $('#results').replaceChildren(); notice(); renderTrail();
}
$('#new-trail').addEventListener('click', () => { if (!trail.nodes.length || confirm('Start a new trail? The current map will be cleared.')) reset(); });
$('#demo').addEventListener('click', () => { reset(); demoMode = true; openArticle('Space exploration'); });
document.querySelectorAll('[data-topic]').forEach(button => button.addEventListener('click', () => { demoMode = false; openArticle(button.dataset.topic); }));
$('#zoom-in').addEventListener('click', () => { zoom = Math.min(2, zoom + 0.2); renderTrail(); });
$('#zoom-out').addEventListener('click', () => { zoom = Math.max(0.4, zoom - 0.2); renderTrail(); });
$('#fit-map').addEventListener('click', () => { zoom = 1; renderTrail(); });
renderTrail();
