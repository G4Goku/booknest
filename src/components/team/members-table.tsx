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
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
