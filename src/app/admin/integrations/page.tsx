import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtDateTime } from "@/lib/format";
import { STATE_TONE, getIntegrations } from "../_lib/integrations";

export const dynamic = "force-dynamic";

export default async function ConnectionsPage() {
  const items = await getIntegrations();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Connections</h1>
      <div className="card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Service</TableHead>
              <TableHead>Used for</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last activity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((i) => (
              <TableRow key={i.name}>
                <TableCell className="whitespace-nowrap font-medium text-foreground">
                  {i.href ? (
                    <Link href={i.href} className="text-brand-700 hover:underline">
                      {i.name}
                    </Link>
                  ) : (
                    i.name
                  )}
                </TableCell>
                <TableCell>{i.purpose}</TableCell>
                <TableCell>
                  <Badge tone={STATE_TONE[i.state]} dot>
                    {i.stateLabel}
                  </Badge>
                </TableCell>
                <TableCell className="whitespace-nowrap">{i.lastAt ? fmtDateTime(i.lastAt) : "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
