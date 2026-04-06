/**
 * Lightweight markdown-to-HTML converter for contract documents.
 * Handles headings, bold, horizontal rules, list items, and paragraphs.
 * Remaining {{placeholder}} variables are highlighted so users can spot them.
 */
export function mdToHtml(md: string): string {
  const html = md
    .split("\n")
    .map((line) => {
      if (line.startsWith("# ")) return `<h1>${inline(line.slice(2))}</h1>`;
      if (line.startsWith("### ")) return `<h3>${inline(line.slice(4))}</h3>`;
      if (line.startsWith("## ")) return `<h2>${inline(line.slice(3))}</h2>`;
      if (line.trim() === "---") return "<hr>";
      if (line.trim() === "") return "";
      if (line.startsWith("- ")) return `<li>${inline(line.slice(2))}</li>`;
      return `<p>${inline(line)}</p>`;
    })
    .join("\n")
    // Wrap consecutive <li> runs in <ul>
    .replace(/((?:<li>.*<\/li>\n?)+)/g, "<ul>$1</ul>");

  return html;
}

/** Process inline formatting: bold and {{placeholder}} highlights. */
function inline(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\{\{(\w+)\}\}/g, "<code>$1</code>");
}
