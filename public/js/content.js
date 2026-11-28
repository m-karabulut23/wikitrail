const allowedTags = new Set(
  "P A B STRONG I EM UL OL LI H2 H3 H4 BLOCKQUOTE BR SUP SUB TABLE THEAD TBODY TR TH TD DL DT DD FIGURE FIGCAPTION IMG SPAN DIV".split(
    " ",
  ),
);

export function articleTitle(href) {
  try {
    const url = new URL(href, "https://en.wikipedia.org");
    if (
      url.hostname !== "en.wikipedia.org" ||
      !url.pathname.startsWith("/wiki/")
    )
      return null;
    const title = decodeURIComponent(url.pathname.slice(6)).replaceAll(
      "_",
      " ",
    );
    return title &&
      !/^(File|Category|Help|Special|Wikipedia|Talk|Template|Portal|User|Draft|Media|Module)( talk)?:/i.test(
        title,
      )
      ? title
      : null;
  } catch {
    return null;
  }
}

export function readableContent(html) {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  parsed
    .querySelectorAll(
      "script,style,iframe,object,form,input,button,.mw-editsection,.navbox,.vertical-navbox,.infobox,.metadata,.ambox,.reflist,.reference,.noprint,.sidebar,.toc",
    )
    .forEach((element) => element.remove());
  // Rebuild an allowlisted tree instead of trusting remote markup or event attributes.
  function clean(node) {
    if (node.nodeType === 3) return document.createTextNode(node.textContent);
    if (node.nodeType !== 1) return document.createDocumentFragment();
    const element = allowedTags.has(node.tagName)
      ? document.createElement(node.tagName)
      : document.createDocumentFragment();
    if (node.tagName === "A") {
      const href = node.getAttribute("href") || "";
      const title = articleTitle(href);
      if (title) {
        element.href = "#";
        element.dataset.article = title;
      } else if (href.startsWith("#")) element.href = "#wiki-" + href.slice(1);
      else {
        try {
          const url = new URL(href, "https://en.wikipedia.org");
          if (url.protocol === "https:") {
            element.href = url.href;
            element.target = "_blank";
            element.rel = "noopener noreferrer";
          }
        } catch {
          /* Malformed external links remain readable text. */
        }
      }
    }
    if (node.tagName === "IMG") {
      try {
        const url = new URL(
          node.getAttribute("src"),
          "https://en.wikipedia.org",
        );
        if (
          url.protocol !== "https:" ||
          url.hostname !== "upload.wikimedia.org"
        )
          return document.createDocumentFragment();
        element.src = url.href;
        element.alt = node.getAttribute("alt") || "";
        element.loading = "lazy";
      } catch {
        return document.createDocumentFragment();
      }
    }
    if (node.id) element.id = "wiki-" + node.id;
    for (const child of node.childNodes) element.append(clean(child));
    return element;
  }
  const fragment = document.createDocumentFragment();
  for (const child of parsed.body.childNodes) fragment.append(clean(child));
  return fragment;
}
