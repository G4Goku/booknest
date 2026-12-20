"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

type MoveButtonsProps = {
  serviceName: string;
  moveUp: () => Promise<void>;
  moveDown: () => Promise<void>;
  isFirst: boolean;
  isLast: boolean;
};

/** Goes inside a <form>. Each button sends that form to its own action. */
export function MoveButtons({
  serviceName,
  moveUp,
  moveDown,
  isFirst,
  isLast,
}: MoveButtonsProps) {
  const { pending } = useFormStatus();

  // A disabled button loses keyboard focus, which would send a keyboard user back
  // to the top of the page after every move. focusableWhenDisabled keeps it.
  const shared = {
    type: "submit",
    variant: "ghost",
    size: "icon-sm",
    focusableWhenDisabled: true,
    className: "aria-disabled:opacity-50",
  } as const;

  return (
    <>
      <Button
        {...shared}
        formAction={moveUp}
        disabled={pending || isFirst}
        aria-label={`Move ${serviceName} up`}
      >
        <ArrowUp />
      </Button>
      <Button
        {...shared}
        formAction={moveDown}
        disabled={pending || isLast}
        aria-label={`Move ${serviceName} down`}
      >
        <ArrowDown />
      </Button>
    </>
  );
}
