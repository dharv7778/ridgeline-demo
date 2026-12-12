'use server';

import { z } from 'zod';
import { User, Team, ActivityType } from '@/lib/db/schema';
import { store, nextId } from '@/lib/db/mock-store';
import { comparePasswords, hashPassword, setSession } from '@/lib/auth/session';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createCheckoutSession } from '@/lib/payments/stripe';
import { getUser, getUserWithTeam } from '@/lib/db/queries';
import {
  validatedAction,
  validatedActionWithUser
} from '@/lib/auth/middleware';

async function logActivity(
  teamId: number | null | undefined,
  userId: number,
  type: ActivityType,
  ipAddress?: string
) {
  if (teamId === null || teamId === undefined) {
    return;
  }
  store.activityLogs.push({
    id: nextId(),
    teamId,
    userId,
    action: type,
    timestamp: new Date(),
    ipAddress: ipAddress || ''
  });
}

const signInSchema = z.object({
  email: z.string().email().min(3).max(255),
  password: z.string().min(8).max(100)
});

export const signIn = validatedAction(signInSchema, async (data, formData) => {
  const { email, password } = data;

  const foundUser = store.users.find((u) => u.email === email);

  if (!foundUser) {
    return {
      error: 'Invalid email or password. Please try again.',
      email,
      password
    };
  }

  const membership = store.teamMembers.find((m) => m.userId === foundUser.id);
  const foundTeam =
    store.teams.find((t) => t.id === membership?.teamId) ?? null;

  const isPasswordValid = await comparePasswords(
    password,
    foundUser.passwordHash
  );

  if (!isPasswordValid) {
    return {
      error: 'Invalid email or password. Please try again.',
      email,
      password
    };
  }

  await Promise.all([
    setSession(foundUser),
    logActivity(foundTeam?.id, foundUser.id, ActivityType.SIGN_IN)
  ]);

  const redirectTo = formData.get('redirect') as string | null;
  if (redirectTo === 'checkout') {
    const priceId = formData.get('priceId') as string;
    return createCheckoutSession({ team: foundTeam, priceId });
  }

  redirect('/dashboard');
});

const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  inviteId: z.string().optional()
});

export const signUp = validatedAction(signUpSchema, async (data, formData) => {
  const { email, password, inviteId } = data;

  if (store.users.some((u) => u.email === email)) {
    return {
      error: 'Failed to create user. Please try again.',
      email,
      password
    };
  }

  const now = new Date();
  const createdUser: User = {
    id: nextId(),
    name: null,
    email,
    passwordHash: await hashPassword(password),
    role: 'owner', // Default role, will be overridden if there's an invitation
    createdAt: now,
    updatedAt: now,
    deletedAt: null
  };
  store.users.push(createdUser);

  let teamId: number;
  let userRole: string;
  let createdTeam: Team | null = null;

  if (inviteId) {
    // Check if there's a valid invitation
    const invitation = store.invitations.find(
      (i) =>
        i.id === parseInt(inviteId) &&
        i.email === email &&
        i.status === 'pending'
    );

    if (invitation) {
      teamId = invitation.teamId;
      userRole = invitation.role;
      invitation.status = 'accepted';

      await logActivity(teamId, createdUser.id, ActivityType.ACCEPT_INVITATION);

      createdTeam = store.teams.find((t) => t.id === teamId) ?? null;
    } else {
      return { error: 'Invalid or expired invitation.', email, password };
    }
  } else {
    // Create a new team if there's no invitation
    createdTeam = {
      id: nextId(),
      name: `${email}'s Team`,
      createdAt: now,
      updatedAt: now,
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      stripeProductId: null,
      planName: null,
      subscriptionStatus: null
    };
    store.teams.push(createdTeam);

    teamId = createdTeam.id;
    userRole = 'owner';

    await logActivity(teamId, createdUser.id, ActivityType.CREATE_TEAM);
  }

  store.teamMembers.push({
    id: nextId(),
    userId: createdUser.id,
    teamId,
    role: userRole,
    joinedAt: now
  });

  await Promise.all([
    logActivity(teamId, createdUser.id, ActivityType.SIGN_UP),
    setSession(createdUser)
  ]);

  const redirectTo = formData.get('redirect') as string | null;
  if (redirectTo === 'checkout') {
    const priceId = formData.get('priceId') as string;
    return createCheckoutSession({ team: createdTeam, priceId });
  }

  redirect('/dashboard');
});

export async function signOut() {
  const user = (await getUser()) as User;
  const userWithTeam = await getUserWithTeam(user.id);
  await logActivity(userWithTeam?.teamId, user.id, ActivityType.SIGN_OUT);
  (await cookies()).delete('session');
}

const updatePasswordSchema = z.object({
  currentPassword: z.string().min(8).max(100),
  newPassword: z.string().min(8).max(100),
  confirmPassword: z.string().min(8).max(100)
});

export const updatePassword = validatedActionWithUser(
  updatePasswordSchema,
  async (data, _, user) => {
    const { currentPassword, newPassword, confirmPassword } = data;

    const isPasswordValid = await comparePasswords(
      currentPassword,
      user.passwordHash
    );

    if (!isPasswordValid) {
      return {
        currentPassword,
        newPassword,
        confirmPassword,
        error: 'Current password is incorrect.'
      };
    }

    if (currentPassword === newPassword) {
      return {
        currentPassword,
        newPassword,
        confirmPassword,
        error: 'New password must be different from the current password.'
      };
    }

    if (confirmPassword !== newPassword) {
      return {
        currentPassword,
        newPassword,
        confirmPassword,
        error: 'New password and confirmation password do not match.'
      };
    }

    const newPasswordHash = await hashPassword(newPassword);
    const userWithTeam = await getUserWithTeam(user.id);

    const stored = store.users.find((u) => u.id === user.id);
    if (stored) stored.passwordHash = newPasswordHash;
    await logActivity(
      userWithTeam?.teamId,
      user.id,
      ActivityType.UPDATE_PASSWORD
    );

    return {
      success: 'Password updated successfully.'
    };
  }
);

const deleteAccountSchema = z.object({
  password: z.string().min(8).max(100)
});

export const deleteAccount = validatedActionWithUser(
  deleteAccountSchema,
  async (data, _, user) => {
    const { password } = data;

    const isPasswordValid = await comparePasswords(password, user.passwordHash);
    if (!isPasswordValid) {
      return {
        password,
        error: 'Incorrect password. Account deletion failed.'
      };
    }

    const userWithTeam = await getUserWithTeam(user.id);

    await logActivity(
      userWithTeam?.teamId,
      user.id,
      ActivityType.DELETE_ACCOUNT
    );

    // Soft delete
    const stored = store.users.find((u) => u.id === user.id);
    if (stored) {
      stored.deletedAt = new Date();
      stored.email = `${stored.email}-${stored.id}-deleted`; // Ensure email uniqueness
    }

    if (userWithTeam?.teamId) {
      store.teamMembers = store.teamMembers.filter(
        (m) => !(m.userId === user.id && m.teamId === userWithTeam.teamId)
      );
    }

    (await cookies()).delete('session');
    redirect('/sign-in');
  }
);

const updateAccountSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address')
});

export const updateAccount = validatedActionWithUser(
  updateAccountSchema,
  async (data, _, user) => {
    const { name, email } = data;
    const userWithTeam = await getUserWithTeam(user.id);

    const stored = store.users.find((u) => u.id === user.id);
    if (stored) Object.assign(stored, { name, email });
    await logActivity(
      userWithTeam?.teamId,
      user.id,
      ActivityType.UPDATE_ACCOUNT
    );

    return { name, success: 'Account updated successfully.' };
  }
);

const removeTeamMemberSchema = z.object({
  memberId: z.number()
});

export const removeTeamMember = validatedActionWithUser(
  removeTeamMemberSchema,
  async (data, _, user) => {
    const { memberId } = data;
    const userWithTeam = await getUserWithTeam(user.id);

    if (!userWithTeam?.teamId) {
      return { error: 'User is not part of a team' };
    }

    store.teamMembers = store.teamMembers.filter(
      (m) => !(m.id === memberId && m.teamId === userWithTeam.teamId)
    );

    await logActivity(
      userWithTeam.teamId,
      user.id,
      ActivityType.REMOVE_TEAM_MEMBER
    );

    return { success: 'Team member removed successfully' };
  }
);

const inviteTeamMemberSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['member', 'owner'])
});

export const inviteTeamMember = validatedActionWithUser(
  inviteTeamMemberSchema,
  async (data, _, user) => {
    const { email, role } = data;
    const userWithTeam = await getUserWithTeam(user.id);

    if (!userWithTeam?.teamId) {
      return { error: 'User is not part of a team' };
    }
    const teamId = userWithTeam.teamId;

    const existingMember = store.teamMembers.some(
      (m) =>
        m.teamId === teamId &&
        store.users.find((u) => u.id === m.userId)?.email === email
    );

    if (existingMember) {
      return { error: 'User is already a member of this team' };
    }

    // Check if there's an existing invitation
    const existingInvitation = store.invitations.some(
      (i) => i.email === email && i.teamId === teamId && i.status === 'pending'
    );

    if (existingInvitation) {
      return { error: 'An invitation has already been sent to this email' };
    }

    // Create a new invitation
    store.invitations.push({
      id: nextId(),
      teamId,
      email,
      role,
      invitedBy: user.id,
      invitedAt: new Date(),
      status: 'pending'
    });

    await logActivity(teamId, user.id, ActivityType.INVITE_TEAM_MEMBER);

    // TODO: Send invitation email and include ?inviteId={id} to sign-up URL
    // await sendInvitationEmail(email, userWithTeam.team.name, role)

    return { success: 'Invitation sent successfully', role };
  }
);
