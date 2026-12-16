import type { Metadata } from "next";
import { copy } from "@/config/site";
import { TransitionLink } from "@/components/RouteWipe";

export const metadata: Metadata = {
  title: copy.notFound.title,
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="not-found-page">
      <div className="glass stop__card">
        <h1 className="h1-page">{copy.notFound.heading}</h1>
        <p className="mt-4 dim">{copy.notFound.line}</p>
        <div className="mt-6">
          <TransitionLink href="/" className="pill-btn">
            <span>{copy.notFound.link}</span>
          </TransitionLink>
        </div>
      </div>
    </div>
  );
}
