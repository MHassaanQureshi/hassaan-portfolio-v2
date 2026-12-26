import Image from "next/image";
import { copy, site } from "@/config/site";
import BackToTop from "@/components/BackToTop";
import ContactForm from "@/components/ContactForm";
import ContactEnding from "@/components/ContactEnding";
import { HomeJsonLd } from "@/components/JsonLd";
import ScrollLink from "@/components/ScrollLink";
import ProjectRoad from "@/components/ProjectRoad";
import SkillsPin from "@/components/SkillsPin";

export default function HomePage() {
  const hasProfileLink = Boolean(site.github || site.linkedin || site.cv);

  return (
    <>
      <HomeJsonLd />

      {/* 4.0 Landing */}
      <section
        id="home"
        data-section="home"
        data-beat="home"
        className="hero"
        aria-labelledby="home-h1"
      >
        <span id="Home" className="visually-hidden" aria-hidden="true" />
        <div className="hero__grid">
          <div className="hero__intro">
            <p className="hero__eyebrow rise" style={{ "--i": 0 } as React.CSSProperties}>
              <span>{copy.eyebrow}</span>
            </p>

            <h1 id="home-h1" className="hero__h1" aria-label="M. HASSAAN QURESHI">
              <span className="hero__h1-desktop" aria-hidden="true">
                <span className="rise" style={{ "--i": 1 } as React.CSSProperties}>
                  <span>M. HASSAAN QURESHI</span>
                </span>
              </span>
              <span className="hero__h1-mobile" aria-hidden="true">
                {copy.h1Lines.map((line, i) => (
                  <span
                    key={line}
                    className="rise"
                    style={{ "--i": 1 + i } as React.CSSProperties}
                  >
                    <span>{line}</span>
                  </span>
                ))}
              </span>
            </h1>

            <p className="hero__role rise" style={{ "--i": 3 } as React.CSSProperties}>
              <span>{site.role}</span>
            </p>

            <div className="hero__actions" data-intro style={{ "--i": 4 } as React.CSSProperties}>
              <ScrollLink target="projects" className="pill-btn pill-btn--accent">
                <span>{copy.viewProjects}</span>
              </ScrollLink>
              <ScrollLink target="contact" className="pill-btn">
                <span>{copy.contactBtn}</span>
              </ScrollLink>
              {site.cv && (
                <a href={site.cv} download className="pill-btn">
                  <span>{copy.downloadCv}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="hero__bottom">
          <ul
            className="hero__skills"
            aria-label="Core technologies"
            data-intro
            style={{ "--i": 1 } as React.CSSProperties}
          >
            {copy.heroSkills.map((skill) => (
              <li key={skill} className="hero__skill-pill">
                {skill}
              </li>
            ))}
          </ul>

          <div
            className="hero__scroll"
            aria-hidden="true"
            data-intro
            style={{ "--i": 2 } as React.CSSProperties}
          >
            <span className="hero__scroll-line" />
            <span>{copy.scrollCue}</span>
          </div>
        </div>
      </section>

      {/* 4.1 Runway & Stop 1: Walk through the first A */}
      <div className="approach" aria-hidden="true">
        <div data-beat="approach" />
        <div data-beat="approach" />
        <div data-beat="a-hole" />
        <div data-beat="a-hole" />
        <div data-beat="hello" />
      </div>

      {/* 4.2 Stop 2: About Me */}
      <section
        id="about"
        data-section="about"
        data-beat="about"
        className="stop"
        aria-labelledby="about-heading"
      >
        <span id="About" className="visually-hidden" aria-hidden="true" />
        <div className="stop__row stop__row--right">
          <div
            className="glass stop__card stop__card--statement board-text"
          >
            <h2 id="about-heading" className="h2">
              {copy.about.headingFirst}{" "}
              <span className="dim">{copy.about.headingMuted}</span>
            </h2>

            {site.photo && (
              <div className="mb-5 overflow-hidden rounded-2xl border border-[var(--line)] w-28 h-28">
                <Image
                  src={site.photo}
                  alt={site.name}
                  width={112}
                  height={112}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <p>
              {copy.about.introBeforeName}
              <strong>{copy.about.introName}</strong>
              {copy.about.introAfterName}
            </p>

            <p className="mt-4">{copy.about.goal}</p>
            <p className="mt-3 dim">{copy.about.closing}</p>
          </div>
        </div>
      </section>

      {/* 4.3 Stop 3: Current Role, Professional Experience & Continuous Learning */}
      <section
        id="experience"
        data-section="experience"
        className="stop"
        aria-label="Current Role, Professional Experience and Continuous Learning"
      >
        <div className="stop__row stop__row--left" data-beat="exp-1">
          <div className="glass stop__card board-text">
            <p className="mono dim mb-3">{copy.experience.currentLabel}</p>
            <h3 className="h3 mb-2">
              {copy.experience.currentTitle}{" "}
              <span className="dim">— {copy.experience.currentCompany}</span>
            </h3>
            <p>{copy.experience.currentText}</p>
          </div>
        </div>

        <div className="stop__row stop__row--right" data-beat="exp-2">
          <div className="glass stop__card board-text">
            <p className="mono dim mb-3">{copy.experience.expLabel}</p>
            <p>
              {copy.experience.expTextBefore}
              <strong>{copy.experience.expCompany}</strong>
              {copy.experience.expTextAfter}
            </p>
          </div>
        </div>

        <div className="stop__row stop__row--left" data-beat="exp-3">
          <div className="glass stop__card board-text">
            <p className="mono dim mb-3">{copy.experience.learnLabel}</p>
            <p>{copy.experience.learnText}</p>
          </div>
        </div>
      </section>

      {/* 4.4 The Banner Road */}
      <ProjectRoad />

      {/* 4.5 Stop 5: Skills Hall */}
      <SkillsPin />

      {/* 4.6 Stop 6: Education & Credentials */}
      <section
        id="education"
        data-section="education"
        className="stop"
        aria-labelledby="education-heading"
      >
        <span id="Education" className="visually-hidden" aria-hidden="true" />
        <h2 id="education-heading" className="visually-hidden">
          {copy.educationSection.headingFirst} {copy.educationSection.headingMuted}
        </h2>

        <div className="stop__row stop__row--left" data-beat="edu-1">
          <div className="glass stop__card board-text">
            <p className="mono dim mb-2">{copy.educationSection.items[0].tag}</p>
            <h3 className="h3">{copy.educationSection.items[0].title}</h3>
            <p className="mono dim mb-4">{copy.educationSection.items[0].dates}</p>
            <p>{copy.educationSection.items[0].body}</p>
          </div>
        </div>

        <div className="stop__row stop__row--right" data-beat="edu-2">
          <div className="glass stop__card board-text">
            <p className="mono dim mb-2">{copy.educationSection.items[1].tag}</p>
            <h3 className="h3">{copy.educationSection.items[1].title}</h3>
            <p className="mono dim mb-4">{copy.educationSection.items[1].dates}</p>
            <p>{copy.educationSection.items[1].body}</p>
          </div>
        </div>
      </section>

      {/* 4.7 Stop 7: Get In Touch (Terrace) */}
      <section
        id="contact"
        data-section="contact"
        data-beat="contact"
        className="stop"
        aria-labelledby="contact-heading"
      >
        <ContactEnding />
        <span id="Contact" className="visually-hidden" aria-hidden="true" />
        <span className="contact-ending-marker" data-beat="contact" aria-hidden="true" />
        <div className="stop__row stop__row--center">
          <div className="glass stop__card--terrace contact-card">
            <h2 id="contact-heading" className="h2">
              {copy.contactSection.headingFirst}{" "}
              <span className="dim">{copy.contactSection.headingMuted}</span>
            </h2>
            <p className="contact__lead">{copy.contactSection.lead}</p>

            {site.mailTo && <ContactForm />}

            {site.email && (
              <p className="contact__direct">
                {copy.contactSection.or}{" "}
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </p>
            )}

            {hasProfileLink && (
              <div className="contact__links">
                {site.github && (
                  <a
                    href={site.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pill-btn"
                  >
                    <span>
                      GitHub<span className="visually-hidden"> (opens in a new tab)</span>
                    </span>
                  </a>
                )}
                {site.linkedin && (
                  <a
                    href={site.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pill-btn"
                  >
                    <span>
                      LinkedIn<span className="visually-hidden"> (opens in a new tab)</span>
                    </span>
                  </a>
                )}
                {site.cv && (
                  <a href={site.cv} download className="pill-btn">
                    <span>{copy.downloadCv}</span>
                  </a>
                )}
              </div>
            )}

            <footer className="terrace-footer">
              <span className="mono dim">{copy.footer.copyright}</span>
              <BackToTop />
            </footer>
          </div>
        </div>
      </section>
    </>
  );
}
