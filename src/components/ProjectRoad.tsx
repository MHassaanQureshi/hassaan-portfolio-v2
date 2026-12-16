"use client";

import { useEffect, useState } from "react";
import { copy, site } from "@/config/site";
import { TransitionLink } from "./RouteWipe";

export default function ProjectRoad() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeProject =
    activeIndex === null ? null : (site.projects[activeIndex] ?? null);

  useEffect(() => {
    const onActiveProject = (event: Event) => {
      const { index } = (event as CustomEvent<{ index: number | null }>).detail;
      setActiveIndex(index);
    };
    window.addEventListener("hq:project-active", onActiveProject);
    return () => window.removeEventListener("hq:project-active", onActiveProject);
  }, []);

  return (
    <section
      id="projects"
      data-section="projects"
      aria-labelledby="projects-heading"
      className="project-road"
    >
      <div className="project-road__intro" data-beat="projects">
        <p className="project-road__eyebrow">The Banner Road</p>
        <h2 id="projects-heading" className="h2">
          Projects
        </h2>
        <p className="project-road__hint">Scroll to see each project on its own banner.</p>
      </div>

      <div className="project-road__stops" aria-hidden="true">
        {site.projects.map((project, index) => (
          <div
            key={project.slug}
            className="project-stop"
            data-beat={`plate-${index + 1}`}
          />
        ))}
      </div>

      {activeProject && (
        <aside
          key={activeProject.slug}
          className="project-info-card"
          aria-live="polite"
          aria-labelledby="active-project-title"
        >
          <div className="project-info-card__meta">
            <span>PROJECT {activeProject.number} / {site.projects.length}</span>
            {activeProject.experiment && <span className="experiment-badge">Experiment</span>}
          </div>
          <h3 id="active-project-title">{activeProject.title}</h3>
          {activeProject.description && <p>{activeProject.description}</p>}
          <div className="project-info-card__actions">
            <TransitionLink href={`/work/${activeProject.slug}`} className="pill-btn pill-btn--accent">
              <span>{copy.viewProject}</span>
            </TransitionLink>
            <a
              href={activeProject.url}
              target="_blank"
              rel="noopener noreferrer"
              className="pill-btn"
            >
              <span>{copy.visit} ↗</span>
            </a>
          </div>
        </aside>
      )}

      {activeProject?.url && (
        <a
          className="project-visit-mobile pill-btn pill-btn--accent"
          href={activeProject.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${copy.visit} ${activeProject.title}`}
        >
          <span>{copy.visit} ↗</span>
        </a>
      )}

      <nav className="visually-hidden" aria-label="Project pages">
        {site.projects.map((project) => (
          <a key={project.slug} href={`/work/${project.slug}`}>
            {project.title}
          </a>
        ))}
      </nav>
    </section>
  );
}
