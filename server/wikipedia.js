const endpoint = "https://en.wikipedia.org/w/api.php";

export async function wikipedia(parameters, fetcher = fetch) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    format: "json",
    formatversion: "2",
    ...parameters,
  });
  let response;
  try {
    response = await fetcher(url, {
      headers: {
        "User-Agent":
          "WikiTrail/1.0 (https://github.com/m-karabulut23/wikitrail)",
      },
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new Error(
      "Wikipedia could not be reached. Check your connection and try again.",
    );
  }
  if (!response.ok)
    throw new Error(
      `Wikipedia is temporarily unavailable (${response.status}). Please try again.`,
    );
  const result = await response.json();
  if (result.error)
    throw new Error(
      result.error.code === "missingtitle"
        ? "This article does not exist. Try searching for a different title."
        : "Wikipedia could not load this request. Please try another topic.",
    );
  return result;
}

export async function searchArticles(query, fetcher) {
  const result = await wikipedia(
    {
      action: "query",
      list: "search",
      srsearch: query,
      srlimit: "8",
      srprop: "snippet",
    },
    fetcher,
  );
  return result.query.search.map(({ title, snippet }) => ({ title, snippet }));
}

export async function getArticle(title, fetcher) {
  const { parse } = await wikipedia(
    {
      action: "parse",
      page: title,
      prop: "text",
      redirects: "1",
      disableeditsection: "1",
    },
    fetcher,
  );
  return { title: parse.title, html: parse.text };
}
