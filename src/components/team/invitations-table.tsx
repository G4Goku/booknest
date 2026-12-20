import { InvitationActions } from "@/components/team/invitation-actions";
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
import { formatDate } from "@/lib/time";
import {
  cancelInvitation,
  resendInvitation,
} from "@/server/actions/invitations";
import type { listPendingInvitations } from "@/server/queries/team";

type Invitation = Awaited<ReturnType<typeof listPendingInvitations>>[number];

export function InvitationsTable({
  invitations,
  timeZone,
}: {
  invitations: Invitation[];
  timeZone: string;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invitations.map((invitation) => (
          <TableRow key={invitation.id}>
            <TableCell className="whitespace-normal">
              <span className="font-medium break-all">{invitation.email}</span>
              <span className="block text-muted-foreground">
                {invitation.isExpired ? "Expired" : "Expires"} on{" "}
                {formatDate(invitation.expiresAt, timeZone)}
              </span>
            </TableCell>
            <TableCell>
              <Badge variant="secondary">{ROLE_LABELS[invitation.role]}</Badge>
            </TableCell>
            <TableCell>
              <InvitationActions
                email={invitation.email}
                resend={resendInvitation.bind(null, invitation.id)}
                cancel={cancelInvitation.bind(null, invitation.id)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
