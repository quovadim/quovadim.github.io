// Newest first. After adding a post run "node _tools/refresh-posts.cjs"
// to refresh the links in the HTML, sitemap and RSS feed for crawlers.
const POSTS = [
  {
    date: "2026-12-30",
    title: "Do I need 315 learning rates?",
    slug: "gradients-vs-weights",
    summary: "I gave a small Transformer 315 learning rates. Then I replaced them with their average and got a better model."
  },
];

const escapeText = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function postList(limit = POSTS.length) {
  return POSTS.slice(0, limit).map(({ date, title, slug, summary }) => {
    const excerpt = summary ? '\n              <p class="small excerpt">' + escapeText(summary) + '</p>' : "";
    return `            <li>
              <time class="small" datetime="${date}">${date}</time><br/>
              <a href="blog/${slug}.html">${escapeText(title)}</a>${excerpt}
            </li>`;
  }).join("\n");
}

if (typeof document === "undefined") {
  module.exports = { POSTS, postList, escapeText };
} else {
  // Keep the existing instant preview when editing just this file.
  const list = document.getElementById("post-list");
  const markup = postList(Number(list.dataset.limit) || POSTS.length);
  const template = document.createElement("template");
  template.innerHTML = "\n" + markup + "\n          ";
  if (template.innerHTML !== list.innerHTML) list.replaceChildren(template.content);
}
