import type { ReactNode } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type InviteCardProps = {
  title: string;
  description: ReactNode;
  children?: ReactNode;
};

export function InviteCard({ title, description, children }: InviteCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="break-words">{title}</h1>
        </CardTitle>
        <CardDescription className="break-words">{description}</CardDescription>
      </CardHeader>
      {children && <CardContent>{children}</CardContent>}
    </Card>
  );
}
