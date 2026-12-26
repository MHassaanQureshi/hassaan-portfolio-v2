"use client";

import { scrollToTarget } from "@/lib/motion";

export default function ScrollLink({
  target,
  className,
  children,
}: {
  target: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={`#${target}`}
      className={className}
      onClick={(event) => {
        event.preventDefault();
        scrollToTarget(`#${target}`);
      }}
    >
      {children}
    </a>
  );
}
