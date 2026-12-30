// Refresh the checked-in pages for GitHub Pages. No dependencies or server.
const fs = require("node:fs");
const path = require("node:path");
const { POSTS, postList, escapeText } = require("../posts.js");
const root = path.resolve(__dirname, "..");
const origin = "https://quovadim.github.io/";
const read = name => fs.readFileSync(path.join(root, name), "utf8");

const urls = ["", "blog.html"];
for (const post of POSTS) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)) throw Error("Invalid slug " + post.slug);
  const file = "blog/" + post.slug + ".html";
  if (urls.includes(file)) throw Error("Duplicate post " + file);
  const html = read(file);
  if (!html.includes('datetime="' + post.date + '"')) throw Error("Check the date in " + file);
  if (!html.includes('rel="canonical" href="' + origin + file + '"')) throw Error("Check the canonical URL in " + file);
  urls.push(file);
}

const output = new Map();
for (const file of ["index.html", "blog.html"]) {
  const html = read(file);
  const block = /(<ul [^>]*id="post-list"[^>]*>)[\s\S]*?<\/ul>/;
  if (!block.test(html)) throw Error("Missing post list in " + file);
  output.set(file, html.replace(block, (_, tag) => {
    const limit = Number(tag.match(/data-limit="(\d+)"/)?.[1]) || POSTS.length;
    return tag + "\n" + postList(limit) + "\n          </ul>";
  }));
}

output.set("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(name => "  <url><loc>" + origin + name + "</loc></url>").join("\n")}
</urlset>
`);

output.set("feed.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Quo Vadim? — Vadim Kirilin</title>
    <link>${origin}blog.html</link>
    <atom:link href="${origin}feed.xml" rel="self" type="application/rss+xml" />
    <description>Vadim Kirilin’s notes on machine learning and training language models.</description>
    <language>en</language>
${POSTS.map(({ date, title, slug, summary }) => {
  const url = origin + "blog/" + slug + ".html";
  return `    <item>
      <title>${escapeText(title)}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${new Date(date).toUTCString()}</pubDate>
      <description>${escapeText(summary || title)}</description>
    </item>`;
}).join("\n")}
  </channel>
</rss>
`);

for (const [name, text] of output) {
  const target = path.join(root, name);
  if (fs.existsSync(target) && read(name) === text) continue;
  if (process.argv.includes("--check")) throw Error("Out of date: " + name);
  fs.writeFileSync(target, text);
  console.log("Updated " + name);
}
