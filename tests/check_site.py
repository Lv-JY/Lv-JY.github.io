"""Check the production build without network access."""
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
from xml.etree import ElementTree

root = Path("_site")
origin = "https://lv-jy.github.io"
anchors = {}
references = []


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
        self.feed(path.read_text(encoding="utf8"))

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name == "id":
                assert value not in self.ids, f"Duplicate id {value} in {self.base}"
                self.ids.add(value)
            if name in ("href", "src"):
                check_url(self.base, value)


for page in root.rglob("*.html"):
    Page(page)

for base, file, anchor in references:
    assert anchor in anchors[file], f"{base} links to missing {file}#{anchor}"

for post in json.loads((root / "search.json").read_text(encoding="utf8")):
    assert post["title"] and isinstance(post["tags"], list)
    check_url(origin, post["url"])

manifest = json.loads((root / "pwa/manifest.json").read_text(encoding="utf8"))
for icon in manifest["icons"]:
    check_url(origin + "/pwa/manifest.json", icon["src"])

for item in ElementTree.parse(root / "feed.xml").findall("channel/item/link"):
    check_url(origin, item.text)
for loc in ElementTree.parse(root / "sitemap.xml").findall(".//{*}loc"):
    check_url(origin, loc.text)

print("Site checks passed.")
