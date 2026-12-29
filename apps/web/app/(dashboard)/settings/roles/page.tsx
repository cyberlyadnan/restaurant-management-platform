"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CreateRoleDialog } from "@/components/settings/create-role-dialog";
import { EditRoleDialog } from "@/components/settings/edit-role-dialog";
import { Badge } from "@/components/ui/badge";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/kit/table";
import { useDeleteRole, useRoles, type RoleWithPermissions } from "@/hooks/use-roles";
import { ApiError } from "@/lib/api";
import { humanize } from "@/lib/format";

export default function RolesPage() {
  return (
    <FeatureGate feature="custom_roles">
      <RolesPageContent />
    </FeatureGate>
  );
}

function RolesPageContent() {
  const { data: roles, isLoading } = useRoles();
  const deleteRole = useDeleteRole();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleWithPermissions | null>(null);

  const onDelete = (role: RoleWithPermissions) => {
    if (!confirm(`Delete the "${role.label}" role? This cannot be undone.`)) return;
    deleteRole.mutate(role.id, {
      onSuccess: () => toast.success(`${role.label} deleted`),
      onError: (err) => toast.error(err instanceof ApiError ? err.message : "Could not delete role"),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-heading text-base font-semibold">Roles &amp; permissions</h2>
            <p className="text-sm text-muted-foreground">
              Ready-made roles cover most teams. Add your own for a valet, a host or a display screen.
            </p>
          </div>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            Create role
          </Button>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : roles && roles.length > 0 ? (
          <div className="-mx-6 -mb-6">
            <DataTable
              rows={roles}
              rowKey={(role) => role.id}
              columns={[
                {
                  key: "role",
                  header: "Role",
                  cell: (role) => (
                    <div className="font-medium">
                      {humanize(role.label)}
                    </div>
                  ),
                },
                {
                  key: "type",
                  header: "Type",
                  cell: (role) => (
                    <Badge variant={role.isSystem ? "secondary" : "outline"} className="font-normal">
                      {role.isSystem ? "Ready-made" : "Yours"}
                    </Badge>
                  ),
                },
                {
                  key: "permissions",
                  header: "Permissions",
                  cell: (role) => <span className="text-muted-foreground">{role.permissions.length} granted</span>,
                },
                {
                  key: "actions",
                  header: "",
                  align: "right",
                  cell: (role) => (
                    <>
                      {role.isSystem ? (
                        null
                      ) : (
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => setEditingRole(role)}>
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => onDelete(role)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </>
                  ),
                },
              ]}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-sm font-medium text-foreground">No roles yet</p>
            <p className="text-sm text-muted-foreground">Create your first custom role above.</p>
          </div>
        )}
      </Card>

      {createOpen ? <CreateRoleDialog onClose={() => setCreateOpen(false)} /> : null}
      {editingRole ? <EditRoleDialog key={editingRole.id} role={editingRole} onClose={() => setEditingRole(null)} /> : null}
    </div>
  );
}
