export function pageMeta(title: string, description: string) {
  return { meta: [
    { title: `${title} — Company Manager` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — Company Manager` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] };
}