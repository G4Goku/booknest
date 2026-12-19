"use client";

import { useEffect } from "react";

import { StatusMessage } from "@/components/status-message";
import { Button } from "@/components/ui/button";

export type ErrorPageProps = { error: unknown; retry: () => void };

export function ErrorMessage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // In production Next.js hides the real message from the browser and sends this
  // code instead. The same code is in the server log, next to the full error.
  const code =
    error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <StatusMessage
      title="Something went wrong"
      description="It's a problem on our side. Try again in a moment."
    >
      <Button size="lg" onClick={retry}>
        Try again
      </Button>
      {code && (
        <p className="text-xs text-muted-foreground">Error code: {code}</p>
      )}
    </StatusMessage>
  );
}
