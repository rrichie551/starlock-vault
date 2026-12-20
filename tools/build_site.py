"""Builds the static website in /site from /site-src. No dependencies. Run: python3 tools/build_site.py"""
import html, os, re, shutil, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "site-src")
OUT = os.path.join(ROOT, "site")

# Fill these in once the app pages exist and the domain is live.
CONFIG = {
    "domain": "https://starlockvault.com",
    "app_store": "https://apps.apple.com/app/idREPLACE_ME",
    "play": "https://play.google.com/store/apps/details?id=com.starlockvault.app",
    "company": "[Your company name] LLC, a Wyoming limited liability company",
    "email": "support@starlockvault.com",
}
TODAY = datetime.date.today().isoformat()

def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', t)
    return t

CTA = """<aside class="cta"><div><p class="cta-title">Keep private photos out of your camera roll</p>
<p class="cta-sub">Starlock encrypts photos, IDs and notes on your phone. No account, no cloud. Free to start.</p></div>
<div class="cta-buttons"><a class="btn" href="{app_store}" data-cta="ios">Get it on iPhone</a><a class="btn btn-alt" href="{play}" data-cta="android">Get it on Android</a></div></aside>"""

def md(text):
    out, lst = [], None
    for block in re.split(r"\n\s*\n", text.strip()):
        lines = block.strip().split("\n")
        if block.strip() == "[cta]":
            out.append(CTA.format(**CONFIG)); continue
        if lines[0].startswith("## "):
            out.append(f"<h2>{inline(lines[0][3:])}</h2>")
            lines = lines[1:]
            if not lines: continue
        if all(re.match(r"\d+\. ", l) for l in lines):
            out.append("<ol>" + "".join(f"<li>{inline(re.sub(r'^\d+\. ', '', l))}</li>" for l in lines) + "</ol>")
        elif all(l.startswith("* ") for l in lines):
            out.append("<ul>" + "".join(f"<li>{inline(l[2:])}</li>" for l in lines) + "</ul>")
        else:
            out.append(f"<p>{inline(' '.join(lines))}</p>")
    return "\n".join(out)

def page(title, desc, body, path, extra_head=""):
    url = CONFIG["domain"] + path
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)}</title><meta name="description" content="{html.escape(desc)}"><link rel="canonical" href="{url}">
<meta property="og:title" content="{html.escape(title)}"><meta property="og:description" content="{html.escape(desc)}"><meta property="og:image" content="{CONFIG['domain']}/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.png"><link rel="stylesheet" href="/styles.css">{extra_head}</head>
<body><header class="top"><a class="brand" href="/"><img src="/icon.png" alt="" width="32" height="32">Starlock</a><nav><a href="/guides/">Guides</a><a href="/tools/remove-photo-location.html">Free tool</a><a class="btn btn-small" href="/#download">Download</a></nav></header>
<main>{body}</main>
<footer><p>Starlock · <a href="/privacy.html">Privacy</a> · <a href="/terms.html">Terms</a> · <a href="mailto:{CONFIG['email']}">Contact</a></p></footer>
<div class="sticky-cta" id="sticky"><span>Starlock: private photo vault</span><a class="btn btn-small" href="/#download">Get the app</a></div>
<script>addEventListener('scroll',()=>{{document.getElementById('sticky').classList.toggle('show',scrollY>600)}},{{passive:true}})</script>
</body></html>"""

def main():
    if os.path.exists(OUT): shutil.rmtree(OUT)
    os.makedirs(os.path.join(OUT, "guides")); os.makedirs(os.path.join(OUT, "tools"))
    for f in os.listdir(os.path.join(SRC, "static")):
        shutil.copy(os.path.join(SRC, "static", f), OUT)
    guides = []
    gdir = os.path.join(SRC, "guides")
    for f in sorted(os.listdir(gdir)):
        raw = open(os.path.join(gdir, f)).read()
        head, body = raw.split("\n---\n", 1)
        meta = dict(l.split(": ", 1) for l in head.strip().split("\n"))
        slug = f[:-3]
        guides.append((slug, meta))
        ld = '<script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","headline":%s,"dateModified":"%s"}</script>' % (html.escape(repr(meta["title"]).replace("'", '"')), TODAY)
        article = f'<article class="guide"><p class="kicker"><a href="/guides/">Guides</a></p><h1>{inline(meta["title"])}</h1>{md(body)}' + CTA.format(**CONFIG) + "</article>"
        related = [g for g in guides if g[0] != slug][-3:]
        open(os.path.join(OUT, "guides", slug + ".html"), "w").write(page(meta["title"], meta["description"], article, f"/guides/{slug}.html", ld))
    # related links pass (after all guides known)
    for slug, meta in guides:
        p = os.path.join(OUT, "guides", slug + ".html")
        others = [g for g in guides if g[0] != slug][:4]
        rel = '<section class="related"><h2>Related guides</h2><ul>' + "".join(f'<li><a href="/guides/{s}.html">{html.escape(m["title"])}</a></li>' for s, m in others) + "</ul></section>"
        s = open(p).read().replace("</article>", rel + "</article>", 1)
        open(p, "w").write(s)
    items = "".join(f'<li><a href="/guides/{s}.html"><strong>{html.escape(m["title"])}</strong><span>{html.escape(m["description"])}</span></a></li>' for s, m in guides)
    open(os.path.join(OUT, "guides", "index.html"), "w").write(page("Phone privacy guides | Starlock", "Plain-language guides to hiding photos, storing IDs and keeping private things private on iPhone and Android.", f'<section class="wrap"><h1>Phone privacy guides</h1><ul class="guide-list">{items}</ul></section>', "/guides/"))
    for name in ("index", "privacy", "terms"):
        raw = open(os.path.join(SRC, name + ".html")).read().format(**CONFIG, today=TODAY)
        head, body = raw.split("\n---\n", 1)
        title, desc = head.strip().split("\n", 1)
        open(os.path.join(OUT, name + ".html"), "w").write(page(title, desc, body, "/" if name == "index" else f"/{name}.html"))
    raw = open(os.path.join(SRC, "tool.html")).read()
    head, body = raw.split("\n---\n", 1)
    title, desc = head.strip().split("\n", 1)
    open(os.path.join(OUT, "tools", "remove-photo-location.html"), "w").write(page(title, desc, body + CTA.format(**CONFIG), "/tools/remove-photo-location.html"))
    urls = ["/", "/guides/", "/tools/remove-photo-location.html", "/privacy.html", "/terms.html"] + [f"/guides/{s}.html" for s, _ in guides]
    open(os.path.join(OUT, "sitemap.xml"), "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{CONFIG['domain']}{u}</loc><lastmod>{TODAY}</lastmod></url>" for u in urls) + "</urlset>\n")
    open(os.path.join(OUT, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\nSitemap: {CONFIG['domain']}/sitemap.xml\n")
    print(f"built {len(guides)} guides into site/")

main()
