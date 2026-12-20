# The daily guide routine

This is the engine from Starter Story video 19: every morning, find a search where the site shows up but nobody clicks, and write one good guide for it. One a day, not a flood.

## Inputs
* Google Search Console for the site (free). Export "Queries" and "Pages" for the last 28 days, or connect it through an MCP or API tool.
* The guides in `site/guides/` (to avoid duplicates and to add internal links).

## The prompt (for Claude, run once a day)
> You maintain the Starlock website in `site/`. Read the Search Console export for the last 28 days. List queries with at least 100 impressions, an average position worse than 8, and a click-through rate under 2%, that are about phone privacy, hiding photos or files, or storing IDs, passwords or recovery words. Skip any query an existing guide in `site/guides/` already targets well.
> Pick the one with the most impressions. Write a guide for it in `site/guides/<slug>.html` using the existing guide template:
> - Answer the question in the first two sentences. Steps must be accurate for current iOS and Android versions; if you are not sure a menu name is current, describe it in general terms.
> - 700-1,200 words, plain language, short paragraphs, numbered steps where there are steps.
> - Mention Starlock only where it genuinely helps the reader, once mid-article and once at the end, using the existing CTA block. Never claim "unhackable" or "100% secure".
> - Add the guide to `site/guides/index.html` and `site/sitemap.xml`, and add 2-3 links to it from older guides that cover nearby topics.
> Open a pull request titled "Guide: <query>" with the query, its impressions and position in the description. Don't publish anything else.

## Cadence
One guide a day. Review the pull request, merge, and your host deploys it. After 4-6 weeks, also have the routine rewrite the title and first paragraph of any guide that ranks 5-15 but has a low click-through rate.
