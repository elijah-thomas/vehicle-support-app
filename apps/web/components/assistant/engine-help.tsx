"use client";

import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { eveDecisionLink } from "@/lib/project-links";

// Why the switch exists (D28). Opens on click, like PeekButton, so it works by touch and keyboard.
export function EngineHelp() {
  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="ghost" size="icon-xs" aria-label="Why two engines?" className="text-muted-foreground" />}
      >
        <Info aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Why two engines?" className="w-80 gap-2 p-3 text-[13px] leading-5">
        <p className="font-semibold">One assistant, run two ways</p>
        <p>
          Both run on the server, with the same prompt, vehicle record, tool and models. What differs is where the chat
          is kept.
        </p>
        <p>
          <span className="font-medium">AI SDK</span> answers within one request and keeps the chat in this tab. It fits
          short questions like these, so it&apos;s the default.
        </p>
        <p>
          <span className="font-medium">Eve</span>, Vercel&apos;s agent framework, keeps the chat on the server. Reload
          mid-chat and it replays. It suits longer work, such as actions that need approval.
        </p>
        <a
          href={eveDecisionLink}
          target="_blank"
          rel="noreferrer"
          className="self-start rounded-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Read the decision
        </a>
      </PopoverContent>
    </Popover>
  );
}
