import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { copy, site } from "@/config/site";
import { ProjectJsonLd } from "@/components/JsonLd";
import { TransitionLink } from "@/components/RouteWipe";
import WorkEscapeHandler from "@/components/WorkEscapeHandler";

export function generateStaticParams() {
  return site.projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const proj = site.projects.find((p) => p.slug === slug);
  if (!proj) {
    return {
      title: copy.notFound.title,
      robots: { index: false, follow: false },
    };
  }

  const isLive = Boolean(site.url) && process.env.VERCEL_ENV === "production";
  const title = `${proj.title} | ${site.name}`;

  return {
    title,
    ...(proj.description ? { description: proj.description } : {}),
    ...(site.url ? { alternates: { canonical: `/work/${proj.slug}` } } : {}),
    robots: {
      index: isLive && Boolean(proj.description),
      follow: isLive,
    },
    openGraph: {
      type: "website",
      ...(site.url ? { url: `${site.url}/work/${proj.slug}` } : {}),
      title,
      ...(proj.description ? { description: proj.description } : {}),
      images: [{ url: "/og.png", width: 1200, height: 630, alt: proj.title }],
    },
  };
}

export default async function WorkProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const idx = site.projects.findIndex((p) => p.slug === slug);
  if (idx < 0) notFound();

  const proj = site.projects[idx];
  const nextProj = site.projects[(idx + 1) % site.projects.length];

  return (
    <div className="work-page">
      <ProjectJsonLd project={proj} />
      <WorkEscapeHandler />

      <article className="glass work-card">
        <div className="project-card__meta">
          <span className="mono">Project {proj.number} / 11</span>
          {proj.experiment && (
            <span className="experiment-badge">{copy.experimentLabel}</span>
          )}
        </div>

        <h1 className="h1-page">{proj.title}</h1>

        {proj.image && (
          <div className="work-shot">
            <Image
              src={proj.image}
              alt={proj.title}
              width={proj.width}
              height={proj.height}
              sizes="(max-width: 960px) 92vw, 880px"
              priority
            />
          </div>
        )}

        {proj.description && <p className="mb-4">{proj.description}</p>}

        <div className="work-actions">
          <div className="flex flex-wrap gap-3">
            <a
              href={proj.url}
              target="_blank"
              rel="noopener noreferrer"
              className="pill-btn pill-btn--accent"
            >
              <span>
                {copy.visit} ↗
                <span className="visually-hidden">
                  {" "}
                  {proj.title} (opens in a new tab)
                </span>
              </span>
            </a>

            <TransitionLink href="/#projects" className="pill-btn">
              <span>{copy.backToProjects}</span>
            </TransitionLink>
          </div>

          <TransitionLink href={`/work/${nextProj.slug}`} className="inline-link">
            {copy.nextProject} →
            <span className="visually-hidden"> {nextProj.title}</span>
          </TransitionLink>
        </div>
      </article>
    </div>
  );
}
