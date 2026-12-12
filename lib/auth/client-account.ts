import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";

type SessionUser = {
  id?: string;
  email?: string;
  emailVerified?: boolean;
  name?: string;
  role?: string;
};

export async function getVerifiedClientAccount() {
  const { data: session } = await auth.getSession();
  const identity = session?.user as SessionUser | undefined;

  if (
    !identity?.id ||
    !identity.email ||
    identity.emailVerified !== true ||
    identity.role === "admin"
  ) {
    return null;
  }

  return prisma.user.upsert({
    where: { authUserId: identity.id },
    create: {
      authUserId: identity.id,
      email: identity.email,
      fullName: identity.name || null,
      phone: null,
      role: "CLIENT"
    },
    update: {
      email: identity.email,
      ...(identity.name ? { fullName: identity.name } : {})
    }
  });
}

export async function getSessionIdentity() {
  const { data: session } = await auth.getSession();
  return session?.user as SessionUser | undefined;
}
