import { cn } from "cn";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDuration } from "@/lib/duration";
import { formatPaise } from "@/lib/money";
import type { listServices } from "@/server/queries/services";

type Service = Awaited<ReturnType<typeof listServices>>[number];

export function ServicesTable({
  services,
  canManage,
}: {
  services: Service[];
  canManage: boolean;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Duration</TableHead>
          <TableHead>Gap after</TableHead>
          <TableHead className="text-right">Price</TableHead>
          <TableHead>Status</TableHead>
          {canManage && (
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {services.map((service) => (
          <TableRow key={service.id}>
            <TableCell className="font-medium">{service.name}</TableCell>
            <TableCell>{formatDuration(service.durationMinutes)}</TableCell>
            <TableCell>
              {service.bufferMinutes > 0
                ? formatDuration(service.bufferMinutes)
                : "None"}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatPaise(service.pricePaise)}
            </TableCell>
            <TableCell>
              <Badge variant={service.isActive ? "secondary" : "outline"}>
                {service.isActive ? "Active" : "Inactive"}
              </Badge>
            </TableCell>
            {canManage && (
              <TableCell className="text-right">
                <Link
                  href={`/services/${service.id}/edit`}
                  // cn drops the base border-transparent, which would hide the border.
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                  )}
                >
                  Edit<span className="sr-only"> {service.name}</span>
                </Link>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
