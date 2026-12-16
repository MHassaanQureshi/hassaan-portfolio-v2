import { site, type ProjectItem } from "@/config/site";

export function HomeJsonLd() {
  if (!site.url) return null;

  const sameAs = [site.github, site.linkedin].filter(Boolean);
  const person: Record<string, unknown> = {
    "@type": "Person",
    "@id": `${site.url}/#person`,
    name: site.name,
    jobTitle: site.jobTitle,
    url: site.url,
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: site.university,
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: site.city,
    },
    knowsAbout: [...site.skills],
    ...(site.email ? { email: `mailto:${site.email}` } : {}),
    ...(site.photo ? { image: `${site.url}${site.photo}` } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      person,
      {
        "@type": "WebSite",
        name: site.name,
        url: site.url,
      },
      {
        "@type": "ProfilePage",
        mainEntity: { "@id": `${site.url}/#person` },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}

export function ProjectJsonLd({ project }: { project: ProjectItem }) {
  if (!site.url) return null;

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        name: project.title,
        sameAs: project.url,
        creator: { "@id": `${site.url}/#person` },
        ...(project.image ? { image: `${site.url}${project.image}` } : {}),
        ...(project.description ? { description: project.description } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${site.url}/` },
          { "@type": "ListItem", position: 2, name: "Projects", item: `${site.url}/#projects` },
          {
            "@type": "ListItem",
            position: 3,
            name: project.title,
            item: `${site.url}/work/${project.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}
