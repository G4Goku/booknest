import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROLE_LABELS } from "@/lib/roles";
import { removeMember } from "@/server/actions/team";
import type { listMembers } from "@/server/queries/team";

type Member = Awaited<ReturnType<typeof listMembers>>[number];

export function MembersTable({
  members,
  currentMemberId,
}: {
  members: Member[];
  currentMemberId: string;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((member) => (
          <TableRow key={member.id}>
            <TableCell className="whitespace-normal">
              <span className="font-medium">{member.displayName}</span>
              {member.id === currentMemberId && (
                <span className="text-muted-foreground"> (you)</span>
              )}
              <span className="block break-all text-muted-foreground">
                {member.email}
              </span>
            </TableCell>
            <TableCell>
              <Badge variant="secondary">{ROLE_LABELS[member.role]}</Badge>
            </TableCell>
            <TableCell className="text-right">
              {member.role !== "owner" && member.id !== currentMemberId && (
                <ConfirmDialog
                  trigger={
                    <>
                      Remove
                      <span className="sr-only"> {member.displayName}</span>
                    </>
                  }
                  triggerSize="sm"
                  title={`Remove ${member.displayName}?`}
                  description="They lose access right away. Bookings they already have stay in your calendar."
                  confirmLabel="Remove"
                  pendingText="Removing…"
                  action={removeMember.bind(null, member.id)}
                />
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
