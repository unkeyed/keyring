import { docsIndex, guidePage, home, origin, repo, sections, type Page } from "./site";

const publisher = { "@type": "Organization", name: "Unkey", url: "https://www.unkey.com/" };
const site = {
  "@type": "WebSite",
  "@id": `${origin}/#website`,
  name: "Keyring",
  url: `${origin}/`,
  publisher,
};
const software = {
  "@type": "SoftwareApplication",
  "@id": `${origin}/#keyring`,
  name: "Keyring",
  url: site.url,
  description: home.description,
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "Customer relationship management",
  operatingSystem: "Linux",
  softwareRequirements: "PostgreSQL",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: 0, url: repo },
  license: `${repo}/blob/main/LICENSE`,
  sameAs: repo,
  provider: publisher,
};

export function structuredData(page: Page, image: string) {
  const url = origin + page.path;
  const base = {
    "@context": "https://schema.org",
    name: page.title,
    description: page.description,
    inLanguage: "en",
    url,
    image,
    isPartOf: site,
  };
  if (page.path === home.path) {
    return { ...base, "@type": "WebPage", mainEntity: { ...software, image } };
  }

  const directory = page.path === docsIndex.path;
  const trail = [
    { name: site.name, item: site.url },
    { name: docsIndex.headline, item: origin + docsIndex.path },
  ];
  if (!directory) trail.push({ name: page.headline, item: url });
  const breadcrumb = {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((entry, i) => ({ "@type": "ListItem", position: i + 1, ...entry })),
  };
  const about = { "@id": software["@id"], name: software.name };
  if (directory) {
    const guides = sections.flatMap((s) => s.pages.map(guidePage));
    return {
      ...base, "@type": "CollectionPage", about, breadcrumb,
      mainEntity: {
        "@type": "ItemList",
        itemListElement: guides.map((guide, i) => ({
          "@type": "ListItem", position: i + 1, name: guide.headline, url: origin + guide.path,
        })),
      },
    };
  }
  return {
    ...base, "@type": "WebPage", about, breadcrumb,
    mainEntity: {
      "@type": "TechArticle",
      headline: page.headline,
      description: page.description,
      articleSection: page.section,
      mainEntityOfPage: url,
      image,
      author: publisher,
    },
  };
}
