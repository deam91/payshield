// Renders a JSON-LD structured data block into the server-rendered HTML.
//
// Per the Next.js 16 App Router docs (node_modules/next/dist/docs/01-app/02-guides/json-ld.md):
// "a native <script> tag is the right choice here" - next/script is for executable
// JavaScript and does NOT serialize application/ld+json children into SSR output,
// which is why the Rich Results Test reports "no items detected" when using it.
//
// Security: `data` must never contain user input. It is always a static schema object
// defined in server code. We still scrub "<" → "\u003c" per the Next.js docs to prevent
// any stray HTML-tag-looking substring from closing the script block. The hook warning
// about dangerouslySetInnerHTML is acknowledged - the input is trusted and escaped.
export function JsonLd({ id, data }: { id: string; data: object }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      id={id}
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
