import { setGlobalOptions } from "firebase-functions";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

initializeApp();

const db = getFirestore();
const auth = getAuth();

const MAIN_ADMIN_EMAIL = "asifabdulbasit7@gmail.com";

setGlobalOptions({ maxInstances: 5 });

function requireMainAdmin(request: {
  auth?: {
    token: { email?: string; email_verified?: boolean };
    uid: string;
  };
}) {
  const user = request.auth;

  if (!user) {
    throw new HttpsError("unauthenticated", "Login required.");
  }

  if (
    user.token.email?.toLowerCase() !== MAIN_ADMIN_EMAIL ||
    user.token.email_verified !== true
  ) {
    throw new HttpsError(
      "permission-denied",
      "Only the verified Main Admin can manage admins."
    );
  }

  return user;
}

function validateAdminId(value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^[A-Z0-9_-]{3,32}$/i.test(value.trim())
  ) {
    throw new HttpsError(
      "invalid-argument",
      "Admin ID must be 3-32 letters, numbers, hyphens or underscores."
    );
  }

  return value.trim();
}

async function ensureUniqueAdminId(adminId: string, exceptUid?: string) {
  const snapshot = await db
    .collection("admins")
    .where("adminId", "==", adminId)
    .limit(2)
    .get();

  if (snapshot.docs.some((doc) => doc.id !== exceptUid)) {
    throw new HttpsError("already-exists", "This Admin ID is already used.");
  }
}

async function getManagedAdmin(uid: string) {
  if (!uid || typeof uid !== "string") {
    throw new HttpsError("invalid-argument", "Valid admin UID required.");
  }

  const ref = db.collection("admins").doc(uid);
  const snapshot = await ref.get();

  if (!snapshot.exists || snapshot.data()?.role !== "admin") {
    throw new HttpsError("not-found", "Managed admin not found.");
  }

  return { ref, data: snapshot.data()! };
}

export const createManagedAdmin = onCall(async (request) => {
  const mainAdmin = requireMainAdmin(request);
  const data = request.data as Record<string, unknown>;

  const fullName =
    typeof data.fullName === "string" ? data.fullName.trim() : "";
  const email =
    typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  const adminId = validateAdminId(data.adminId);

  if (!fullName || fullName.length > 80) {
    throw new HttpsError("invalid-argument", "Enter a valid admin name.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new HttpsError("invalid-argument", "Enter a valid email address.");
  }

  if (email === MAIN_ADMIN_EMAIL) {
    throw new HttpsError(
      "permission-denied",
      "The Main Admin account cannot be added as a normal admin."
    );
  }

  await ensureUniqueAdminId(adminId);

  const user = await auth.createUser({
    email,
    displayName: fullName,
    emailVerified: false,
    disabled: false,
  });

  try {
    await db.collection("admins").doc(user.uid).set({
      uid: user.uid,
      adminId,
      fullName,
      email,
      role: "admin",
      status: "active",
      createdAt: Date.now(),
      createdBy: mainAdmin.uid,
      updatedAt: Date.now(),
    });
  } catch (error) {
    await auth.deleteUser(user.uid).catch(() => undefined);
    throw new HttpsError("internal", "Could not save admin record.");
  }

  return {
    success: true,
    uid: user.uid,
    email,
    message: "Admin account created. The admin must set a password and verify their email before accessing the dashboard.",
  };
});

export const updateManagedAdmin = onCall(async (request) => {
  requireMainAdmin(request);
  const data = request.data as Record<string, unknown>;

  const uid = typeof data.uid === "string" ? data.uid : "";
  const { ref, data: existing } = await getManagedAdmin(uid);

  const updates: Record<string, unknown> = {
    updatedAt: Date.now(),
  };

  if (data.fullName !== undefined) {
    if (
      typeof data.fullName !== "string" ||
      !data.fullName.trim() ||
      data.fullName.trim().length > 80
    ) {
      throw new HttpsError("invalid-argument", "Invalid admin name.");
    }
    updates.fullName = data.fullName.trim();
  }

  if (data.adminId !== undefined) {
    const adminId = validateAdminId(data.adminId);
    await ensureUniqueAdminId(adminId, uid);
    updates.adminId = adminId;
  }

  if (data.status !== undefined) {
    if (!["active", "deactivated", "suspended"].includes(data.status as string)) {
      throw new HttpsError("invalid-argument", "Invalid admin status.");
    }

    updates.status = data.status;
    await auth.updateUser(uid, {
      disabled: data.status !== "active",
    });
  }

  if (existing.email === MAIN_ADMIN_EMAIL) {
    throw new HttpsError("permission-denied", "Main Admin is protected.");
  }

  await ref.update(updates);
  return { success: true };
});

export const removeManagedAdmin = onCall(async (request) => {
  requireMainAdmin(request);

  const data = request.data as Record<string, unknown>;
  const uid = typeof data.uid === "string" ? data.uid : "";
  const { ref, data: existing } = await getManagedAdmin(uid);

  if (existing.email === MAIN_ADMIN_EMAIL) {
    throw new HttpsError("permission-denied", "Main Admin cannot be removed.");
  }

  await auth.updateUser(uid, { disabled: true });

  await ref.update({
    status: "removed",
    removedAt: Date.now(),
    updatedAt: Date.now(),
  });

  return { success: true };
});
