"""Check the production build without network access."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
from xml.etree import ElementTree

root = Path("_site")
origin = "https://lv-jy.github.io"
anchors = {}
references = []
articles = set()
public_pages = set()


def check_url(base, link):
    url = urlsplit(urljoin(base, link))
    if url.hostname != urlsplit(origin).hostname:
        return
    file = root / unquote(url.path).lstrip("/")
    if file.is_dir():
        file /= "index.html"
    if url.fragment and file.suffix == ".html":
        references.append((base, file, unquote(url.fragment)))
    assert file.is_file(), f"{base} links to missing {file}"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = anchors[path] = set()
        self.base = f"{origin}/{path.relative_to(root)}"
        if path.name == "index.html":
            self.base = self.base[:-len("index.html")]
        self.canonical = None
        self.article = False
        self.noindex = False
        self.feed(path.read_text(encoding="utf8"))
        self.close()
        assert self.canonical == self.base, f"Bad canonical URL on {path}"
        if self.article:
            articles.add(self.base)
        if not self.noindex:
            public_pages.add(self.base)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            key = attrs["id"]
            assert key not in self.ids, f"Duplicate id {key} in {self.base}"
            self.ids.add(key)
        for name in ("href", "src", "data-index", "data-worker"):
            if name in attrs:
                check_url(self.base, attrs[name])
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical = attrs["href"]
        if tag == "meta":
            if attrs.get("property") == "og:image":
                check_url(self.base, attrs["content"])
            if attrs.get("property") == "og:type":
                self.article = attrs["content"] == "article"
            if attrs.get("name") == "robots":
                self.noindex = "noindex" in attrs["content"]


for page in root.rglob("*.html"):
    Page(page)

for css in (root / "assets").rglob("*.css"):
    for link in re.findall(r"""url\(\s*['"]?([^'")\s]+)""", css.read_text(encoding="utf8")):
        check_url(f"{origin}/{css.relative_to(root)}", link)

for base, file, anchor in references:
    assert anchor in anchors[file], f"{base} links to missing {file}#{anchor}"

index = []
for post in json.loads((root / "search.json").read_text(encoding="utf8")):
    assert post["title"] and post["text"] and isinstance(post["tags"], list), post["url"]
    check_url(origin, post["url"])
    index.append(urljoin(origin, post["url"]))
assert index and len(index) == len(set(index)), "Missing or duplicate search entries"
assert set(index) == articles, f"Search index mismatch: {set(index) ^ articles}"

manifest = json.loads((root / "pwa/manifest.json").read_text(encoding="utf8"))
for icon in manifest["icons"]:
    check_url(origin + "/pwa/manifest.json", icon["src"])

feed = [i.text for i in ElementTree.parse(root / "feed.xml").findall("channel/item/link")]
assert feed == index[:10], "The RSS feed must contain the latest ten posts in order"
sitemap = [i.text for i in ElementTree.parse(root / "sitemap.xml").findall(".//{*}loc")]
assert len(sitemap) == len(set(sitemap)), "Duplicate URLs in sitemap"
assert set(sitemap) == public_pages, f"Sitemap mismatch: {set(sitemap) ^ public_pages}"

print(f"Site checks passed for {len(anchors)} pages, including {len(index)} posts.")
