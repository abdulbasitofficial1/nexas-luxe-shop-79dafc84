import { useEffect, useState } from "react";
import {
  doc,
  getDoc,
  onSnapshot,
  type Firestore,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { useFirebase } from "./firebase";

/** Existing order-notification account; Firestore Rules use the same verified email. */
export const MAIN_ADMIN_EMAIL = "asifabdulbasit7@gmail.com";

export type AdminRole = "main" | "admin" | "none";
export type ManagedAdminStatus = "active" | "deactivated" | "suspended" | "removed";

export interface AdminAccess {
  role: AdminRole;
  adminId: string | null;
  fullName: string | null;
  status: ManagedAdminStatus | null;
  reason?: "email-unverified" | "not-active" | "not-admin" | "access-check-failed";
}

export interface ManagedAdminRecord {
  uid: string;
  adminId: string;
  fullName: string;
  email: string;
  role: "admin";
  status: ManagedAdminStatus;
  createdAt: number;
  createdBy: string;
  updatedAt?: number;
  removedAt?: number;
}

const noAccess = (reason?: AdminAccess["reason"]): AdminAccess => ({
  role: "none",
  adminId: null,
  fullName: null,
  status: null,
  ...(reason ? { reason } : {}),
});

function identityFromRecord(user: User, value: unknown): AdminAccess {
  if (!value || typeof value !== "object") return noAccess();
  const record = value as Partial<ManagedAdminRecord>;
  const userEmail = user.email?.trim().toLowerCase();

  if (
    record.role !== "admin" ||
    !userEmail ||
    record.email?.trim().toLowerCase() !== userEmail
  ) {
    return noAccess("not-admin");
  }

  if (!user.emailVerified) return noAccess("email-unverified");
  if (record.status !== "active") return noAccess("not-active");

  return {
    role: "admin",
    adminId: typeof record.adminId === "string" ? record.adminId : null,
    fullName: typeof record.fullName === "string" ? record.fullName : null,
    status: record.status,
  };
}

export function resolveAdminAccess(db: Firestore, user: User): Promise<AdminAccess> {
  const email = user.email?.trim().toLowerCase();
  if (email === MAIN_ADMIN_EMAIL) {
    return Promise.resolve(
      user.emailVerified
        ? {
            role: "main",
            adminId: null,
            fullName: user.displayName || "Main Admin",
            status: "active",
          }
        : noAccess("email-unverified"),
    );
  }

  return getDoc(doc(db, "admins", user.uid)).then((snapshot) =>
    snapshot.exists() ? identityFromRecord(user, snapshot.data()) : noAccess(),
  );
}

export function useAdminAccess() {
  const { db, user, ready } = useFirebase();
  const [access, setAccess] = useState<AdminAccess>(noAccess());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) {
      setLoading(true);
      return;
    }
    if (!db || !user) {
      setAccess(noAccess());
      setLoading(false);
      return;
    }

    setLoading(true);
    const email = user.email?.trim().toLowerCase();
    if (email === MAIN_ADMIN_EMAIL) {
      setAccess(
        user.emailVerified
          ? {
              role: "main",
              adminId: null,
              fullName: user.displayName || "Main Admin",
              status: "active",
            }
          : noAccess("email-unverified"),
      );
      setLoading(false);
      return;
    }

    return onSnapshot(
      doc(db, "admins", user.uid),
      (snapshot) => {
        setAccess(
          snapshot.exists()
            ? identityFromRecord(user, snapshot.data())
            : noAccess(),
        );
        setLoading(false);
      },
      () => {
        setAccess(noAccess("access-check-failed"));
        setLoading(false);
      },
    );
  }, [db, ready, user]);

  return { ...access, loading };
}