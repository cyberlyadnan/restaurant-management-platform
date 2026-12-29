"use client";

import { toast } from "sonner";
import { AddStaffDialog } from "@/components/settings/add-staff-dialog";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { DataTable } from "@/components/kit/table";
import { useStaff, useUpdateStaff } from "@/hooks/use-staff";
import { ApiError } from "@/lib/api";
import { humanize } from "@/lib/format";

export default function StaffPage() {
  const { data: staff, isLoading } = useStaff();
  const updateStaff = useUpdateStaff();

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-base font-semibold">Staff accounts</h2>
          <AddStaffDialog />
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : staff && staff.length > 0 ? (
          <div className="-mx-6 -mb-6">
            <DataTable
              rows={staff}
              rowKey={(member) => member.id}
              columns={[
                { key: "name", header: "Name", cell: (member) => <span className="font-medium">{member.name}</span> },
                {
                  key: "contact",
                  header: "Contact",
                  cell: (member) => <span className="text-muted-foreground">{member.email || member.phone || "—"}</span>,
                },
                {
                  key: "role",
                  header: "Role",
                  cell: (member) => (
                    <Badge variant="secondary" className="font-normal">
                      {humanize(member.role.label)}
                    </Badge>
                  ),
                },
                {
                  key: "branches",
                  header: "Branches",
                  cell: (member) => (
                    <span className="text-muted-foreground">{member.branches.map((b) => b.branch.name).join(", ") || "—"}</span>
                  ),
                },
                {
                  key: "active",
                  header: "Active",
                  align: "right",
                  cell: (member) => (
                    <>
                      <Switch
                        checked={member.isActive}
                        onCheckedChange={(checked) =>
                          updateStaff.mutate(
                            { id: member.id, dto: { isActive: checked } },
                            {
                              onSuccess: () => toast.success(`${member.name} ${checked ? "enabled" : "disabled"}`),
                              onError: (err) => toast.error(err instanceof ApiError ? err.message : "Could not update"),
                            },
                          )
                        }
                      />
                    </>
                  ),
                },
              ]}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-sm font-medium text-foreground">No staff accounts yet</p>
            <p className="text-sm text-muted-foreground">Add your first staff account above.</p>
          </div>
        )}
      </Card>
    </div>
  );
}
