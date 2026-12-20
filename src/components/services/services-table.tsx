import { cn } from "cn";
import Link from "next/link";

import { MoveButtons } from "@/components/services/move-buttons";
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
import { moveService } from "@/server/actions/services";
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
          <TableHead className="max-lg:hidden">Duration</TableHead>
          <TableHead className="max-lg:hidden">Gap after</TableHead>
          <TableHead className="text-right max-lg:hidden">Price</TableHead>
          <TableHead>Status</TableHead>
          {canManage && (
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {services.map((service, index) => (
          <TableRow key={service.id}>
            <TableCell className="font-medium whitespace-normal">
              {service.name}
              {/* Small screens have no room for these columns. */}
              <span className="block font-normal text-muted-foreground lg:hidden">
                {formatDuration(service.durationMinutes)},{" "}
                {formatPaise(service.pricePaise)}
              </span>
            </TableCell>
            <TableCell className="max-lg:hidden">
              {formatDuration(service.durationMinutes)}
            </TableCell>
            <TableCell className="max-lg:hidden">
              {service.bufferMinutes > 0
                ? formatDuration(service.bufferMinutes)
                : "None"}
            </TableCell>
            <TableCell className="text-right tabular-nums max-lg:hidden">
              {formatPaise(service.pricePaise)}
            </TableCell>
            <TableCell>
              <Badge variant={service.isActive ? "secondary" : "outline"}>
                {service.isActive ? "Active" : "Inactive"}
              </Badge>
            </TableCell>
            {canManage && (
              <TableCell>
                <div className="flex items-center justify-end gap-2">
                  {services.length > 1 && (
                    <form>
                      <MoveButtons
                        serviceName={service.name}
                        moveUp={moveService.bind(null, service.id, "up")}
                        moveDown={moveService.bind(null, service.id, "down")}
                        isFirst={index === 0}
                        isLast={index === services.length - 1}
                      />
                    </form>
                  )}
                  <Link
                    href={`/services/${service.id}/edit`}
                    // cn drops the base border-transparent, which would hide the border.
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                    )}
                  >
                    Edit<span className="sr-only"> {service.name}</span>
                  </Link>
                </div>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
