"use client";

import { ChevronsUpDown } from "lucide-react";

import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { signOut } from "@/server/actions/auth";

export function UserMenu({ name, email }: { name: string; email: string }) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="lg"
            className="max-w-40 justify-between md:w-full md:max-w-none"
          />
        }
      >
        <span className="truncate">{name}</span>
        <ChevronsUpDown aria-hidden className="text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60">
        <PopoverHeader>
          <PopoverTitle className="truncate">{name}</PopoverTitle>
          <PopoverDescription className="truncate">{email}</PopoverDescription>
        </PopoverHeader>
        {/* A form, not a link: signing out changes data, so it must be a POST. */}
        <form action={signOut}>
          <SubmitButton pendingText="Signing out…">Sign out</SubmitButton>
        </form>
      </PopoverContent>
    </Popover>
  );
}
