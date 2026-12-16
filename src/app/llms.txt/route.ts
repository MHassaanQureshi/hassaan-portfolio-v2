import { NextResponse } from "next/server";
import { copy, site } from "@/config/site";

export function GET() {
  if (!site.url) {
    return new NextResponse("Not found", { status: 404 });
  }

  const lines = [
    `# ${site.name}`,
    `> ${site.role}. ${copy.about.introBeforeName}${copy.about.introName}${copy.about.introAfterName}`,
    "",
    "## Skills",
    site.skills.join(", "),
    "",
    "## Projects",
    ...site.projects.map((p) =>
      p.description
        ? `- ${p.title}: ${p.url} (${p.description})`
        : `- ${p.title}: ${p.url}`,
    ),
    "",
    "## Education",
    ...copy.educationSection.items.map((e) => `- ${e.title} (${e.dates})`),
    "",
    "## Contact",
    `${site.url}/#contact`,
    "",
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
