import { copy, site } from "@/config/site";

export default function SkillsPin() {
  return (
    <section
      id="skills"
      data-section="skills"
      data-beat="skills"
      className="skills-section"
      aria-labelledby="skills-heading"
    >
      <span id="Skills" className="visually-hidden" aria-hidden="true" />
      <div className="stop__row stop__row--left">
        <div className="glass stop__card board-text">
          <h2 id="skills-heading" className="h2">
            {copy.skillsSection.skillsFirst}{" "}
            <span className="dim">{copy.skillsSection.skillsMuted}</span>
          </h2>
          <ul className="skills-pills" aria-label="Skills and technologies">
            {site.skills.map((name) => (
              <li key={name} className="skill-pill">
                {name}
              </li>
            ))}
          </ul>

          <h3 className="h3 mt-5">
            {copy.skillsSection.toolsFirst}{" "}
            <span className="dim">{copy.skillsSection.toolsMuted}</span>
          </h3>
          <ul className="skills-pills" aria-label="Tools I use">
            {site.tools.map((tool) => (
              <li key={tool} className="skill-pill">
                {tool}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
