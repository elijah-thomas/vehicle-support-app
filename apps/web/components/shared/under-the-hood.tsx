import { Layers } from "lucide-react";
import { PeekButton } from "@/components/shared/peek-button";
import { projectLinks } from "@/lib/project-links";

const rows = [
  { part: "Page shell", how: "Prerendered, served from the nearest Vercel location" },
  { part: "Customer search", how: "Live from Cloud Run, never cached" },
  { part: "Vehicle, specs, recalls", how: "Runtime Cache, kept for hours" },
  { part: "Cases and notes", how: "Runtime Cache, cleared on every save" },
  { part: "Telematics", how: "Latest events live from Cloud Run; older history from Runtime Cache" },
  { part: "Google Cloud access", how: "Short-lived OIDC token, no stored keys" },
  { part: "Assistant", how: "AI Gateway: Claude first, Gemini if it fails" },
];

// Decision (D29): the app tells reviewers what it runs on. Why: some open only the URL. Trade-off:
// a panel advisors don't need. The rows restate D3, D7 and D15, so change them together.
// See docs/decisions.md#visible-stack
export function UnderTheHood() {
  return (
    <PeekButton
      label={
        <>
          <Layers data-icon="inline-start" aria-hidden />
          <span className="max-md:sr-only">Under the hood</span>
        </>
      }
      title="What this app runs on"
      className="shrink-0"
    >
      <dl className="space-y-2 px-2 pb-1">
        {rows.map(({ part, how }) => (
          <div key={part}>
            <dt className="text-[13px] font-medium">{part}</dt>
            <dd className="text-xs text-muted-foreground">{how}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-1 flex gap-4 border-t px-2 pt-2 pb-1 lg:hidden">
        <ProjectLinks />
      </div>
    </PeekButton>
  );
}

export function ProjectLinks() {
  return projectLinks.map(({ label, href }) => (
    <a
      key={label}
      href={href}
      target="_blank"
      rel="noreferrer"
      className="rounded-sm text-xs font-medium whitespace-nowrap text-muted-foreground hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {label}
    </a>
  ));
}
