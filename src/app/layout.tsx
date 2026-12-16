import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Fraunces, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { copy, site } from "@/config/site";
import Cursor from "@/components/Cursor";
import Loader from "@/components/Loader";
import MotionProvider from "@/components/MotionProvider";
import NavPills from "@/components/NavPills";
import Poster from "@/components/Poster";
import Reveal from "@/components/Reveal";
import RouteWipe from "@/components/RouteWipe";
import Stage from "@/components/Stage";
import Wayfinder from "@/components/Wayfinder";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  weight: ["700", "800"],
  variable: "--font-bricolage",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  style: ["italic"],
  weight: ["400", "600"],
  variable: "--font-fraunces",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600"],
  variable: "--font-instrument",
});

const isLive = Boolean(site.url) && process.env.VERCEL_ENV === "production";

export const metadata: Metadata = {
  metadataBase: new URL(site.url || "http://localhost:3000"),
  title: site.title,
  description: site.description,
  ...(site.url ? { alternates: { canonical: "/" } } : {}),
  robots: { index: isLive, follow: isLive },
  openGraph: {
    type: "profile",
    ...(site.url ? { url: site.url } : {}),
    title: site.title,
    description: site.description,
    siteName: site.name,
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: site.title,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: site.title,
    description: site.description,
    images: ["/og.png"],
  },
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FBE3D2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const inlineBoot = `(function(){var d=document.documentElement;d.classList.add("js");var rm=matchMedia("(prefers-reduced-motion: reduce)").matches&&!/motion=on/.test(location.search);var repeat=${JSON.stringify(site.loaderRepeat)};var seen=repeat==="skip"&&sessionStorage.getItem("hqSeen")==="1";if(rm)d.classList.add("motion-off");if(rm||seen||/loader=off/.test(location.search)||location.pathname!=="/")d.classList.add("loader-skip");setTimeout(function(){if(!window.__hqReady)d.classList.add("motion-failed","loader-skip")},8000);})();`;

  return (
    <html
      lang="en"
    data-theme="sunset"
    className={`${bricolage.variable} ${fraunces.variable} ${instrumentSans.variable}`}
      suppressHydrationWarning
    >
      <head>
        <noscript>
          <style>{`.wipe, .dot-cursor, .wayfinder, .loader, canvas.stage { display: none !important; }`}</style>
        </noscript>
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: inlineBoot }} />
        <Loader />
        <Poster />
        <Stage />
        <MotionProvider>
          <div id="page" className="page-shell">
            <a className="skip-link" href="#about">
              {copy.skipToContent}
            </a>
            <NavPills />
            <Reveal />
            <main>{children}</main>
          </div>
          <Wayfinder />
          <RouteWipe />
          <Cursor />
        </MotionProvider>
      </body>
    </html>
  );
}
