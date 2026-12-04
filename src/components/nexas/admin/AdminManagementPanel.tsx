import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { AlertCircle, LockKeyhole, Search, ShieldCheck, UserPlus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useFirebase } from "@/lib/firebase";
import type { ManagedAdminStatus } from "@/lib/admin-access";

interface AdminRow {
  uid: string;
  adminId: string;
  fullName: string;
  email: string;
  status: string;
}

type StatusFilter = "all" | ManagedAdminStatus;

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "deactivated", label: "Deactivated" },
  { value: "suspended", label: "Suspended" },
  { value: "removed", label: "Removed" },
];

function statusLabel(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function AdminStatus({ status }: { status: string }) {
  return (
    <Badge variant="outline" className="whitespace-nowrap">
      {statusLabel(status || "unknown")}
    </Badge>
  );
}

function AdminActions() {
  return (
    <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
      <p className="col-span-2 text-xs text-muted-foreground sm:basis-full">
        Actions awaiting integration
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled
        title="Awaiting secure backend integration"
      >
        Activate
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled
        title="Awaiting secure backend integration"
      >
        Deactivate
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled
        title="Awaiting secure backend integration"
      >
        Suspend
      </Button>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled
        title="Awaiting secure backend integration"
      >
        Remove
      </Button>
    </div>
  );
}

export function AdminManagementPanel({ isMainAdmin }: { isMainAdmin: boolean }) {
  const { db } = useFirebase();
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  useEffect(() => {
    if (!isMainAdmin) {
      setAdmins([]);
      setLoading(false);
      return;
    }
    if (!db) {
      setLoadError("Admin records are unavailable until Firebase is connected.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    return onSnapshot(
      collection(db, "admins"),
      (snapshot) => {
        const rows = snapshot.docs.map((adminDoc) => {
          const data = adminDoc.data();
          return {
            uid: adminDoc.id,
            adminId: typeof data.adminId === "string" ? data.adminId : "",
            fullName: typeof data.fullName === "string" ? data.fullName : "",
            email: typeof data.email === "string" ? data.email : "",
            status: typeof data.status === "string" ? data.status : "unknown",
          };
        });
        setAdmins(rows);
        setLoading(false);
      },
      () => {
        setLoadError(
          "Admin records could not be loaded with the current Firebase permissions.",
        );
        setLoading(false);
      },
    );
  }, [db, isMainAdmin]);

  const filteredAdmins = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return admins.filter((admin) => {
      const matchesSearch =
        !needle ||
        admin.fullName.toLowerCase().includes(needle) ||
        admin.email.toLowerCase().includes(needle) ||
        admin.adminId.toLowerCase().includes(needle);
      const matchesStatus = statusFilter === "all" || admin.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [admins, search, statusFilter]);

  return (
    <section className="space-y-5" aria-labelledby="admin-management-title">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="admin-management-title" className="font-display text-2xl font-bold">
            Admin Management
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            View administrator records and prepare account details.
          </p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5 border-primary/40 text-primary">
          <ShieldCheck className="size-3.5" />
          Main Admin only
        </Badge>
      </header>

      <div className="flex gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
        <LockKeyhole className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <p className="font-medium">Admin account actions are awaiting integration</p>
          <p className="mt-1 text-sm text-muted-foreground">
            This screen does not create, change, suspend, or remove accounts. Those actions
            require secure backend support that is not connected here.
          </p>
        </div>
      </div>

      <form onSubmit={(event) => event.preventDefault()} className="rounded-lg border border-border bg-card/40 p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold">Add Admin</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter details for a future administrator invitation.
            </p>
          </div>
          <Badge variant="secondary">Awaiting integration</Badge>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="new-admin-name">Admin Name</Label>
            <Input id="new-admin-name" name="name" autoComplete="off" placeholder="Full name" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-admin-email">Email</Label>
            <Input id="new-admin-email" name="email" type="email" autoComplete="off" placeholder="admin@example.com" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-admin-id">Admin ID</Label>
            <Input id="new-admin-id" name="adminId" autoComplete="off" placeholder="Admin identifier" />
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Details are not saved or sent from this form.
          </p>
          <Button type="submit" variant="gold" disabled className="w-full sm:w-auto">
            <UserPlus className="size-4" />
            Create Admin · Awaiting integration
          </Button>
        </div>
      </form>

      <section className="space-y-4" aria-labelledby="admin-list-title">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 id="admin-list-title" className="font-display text-lg font-semibold">
              Existing Admins
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {loading ? "Loading records…" : `${admins.length} administrator records`}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(220px,1fr)_180px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email or ID"
                aria-label="Search administrators"
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
              <SelectTrigger aria-label="Filter by administrator status">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {loadError && (
          <div role="status" className="flex gap-3 rounded-lg border border-border bg-muted/40 p-4 text-sm">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <p className="text-muted-foreground">{loadError}</p>
          </div>
        )}

        {loading ? (
          <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
            Loading administrator records…
          </div>
        ) : !loadError && filteredAdmins.length === 0 ? (
          <div className="rounded-lg border border-border p-8 text-center">
            <p className="font-medium">No administrator records found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {admins.length === 0
                ? "No records are available to display."
                : "Try changing your search or status filter."}
            </p>
          </div>
        ) : !loadError ? (
          <>
            <div className="hidden overflow-hidden rounded-lg border border-border md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Admin Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Admin ID</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="min-w-64">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAdmins.map((admin) => (
                    <TableRow key={admin.uid}>
                      <TableCell className="font-medium">{admin.fullName || "—"}</TableCell>
                      <TableCell className="break-all">{admin.email || "—"}</TableCell>
                      <TableCell>{admin.adminId || "—"}</TableCell>
                      <TableCell><AdminStatus status={admin.status} /></TableCell>
                      <TableCell><AdminActions /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="space-y-3 md:hidden">
              {filteredAdmins.map((admin) => (
                <li key={admin.uid} className="space-y-4 rounded-lg border border-border bg-card/40 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-medium">{admin.fullName || "—"}</p>
                      <p className="mt-1 break-all text-sm text-muted-foreground">{admin.email || "—"}</p>
                    </div>
                    <AdminStatus status={admin.status} />
                  </div>
                  <p className="text-sm text-muted-foreground">Admin ID: {admin.adminId || "—"}</p>
                  <div className="border-t border-border pt-3">
                    <AdminActions />
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
    </section>
  );
}