"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

/** The public link, with a button that copies it. */
export function BookingLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="break-all underline underline-offset-4"
      >
        {url.replace(/^https?:\/\//, "")}
      </a>
      <Button
        variant="outline"
        size="sm"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        }}
      >
        Copy link
      </Button>
      <span role="status" className="text-sm text-muted-foreground">
        {copied && "Copied"}
      </span>
    </div>
  );
}
