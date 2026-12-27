import { mayChangeRole, mayChooseException, mayLeaveOut, mayManage } from "../../lib/access-rules.ts";
import type { ListedPerson } from "../../lib/people.ts";
import type { User } from "../../lib/user.ts";
import { deleteAccount, setAdmin, setBlocked, setException, setLeftOut } from "./admin-api.ts";
import { count } from "./describe-invite.ts";

export type Question = { title: string; text: string; toType: string | null };
export type PersonAction = {
  key: "role" | "exception" | "usage" | "access" | "account";
  about: string;
  label: string;
  isDangerous: boolean;
  question: Question | null;
  done: string;
  run: (typed: string) => Promise<void>;
};

export function actionsFor(me: User, person: ListedPerson): PersonAction[] {
  if (!mayManage(me.role, person.role)) {
    return [];
  }
  const roleActions = mayChangeRole(me.role, person.role) ? [changeRole(person)] : [];
  const exceptionActions = mayChooseException(me.role, person.role) ? [changeException(person)] : [];
  const usageActions = mayLeaveOut(me.role, person.role) ? [changeLeftOut(person)] : [];
  const settings = [...roleActions, ...exceptionActions, ...usageActions];
  return [...settings, person.isBlocked ? unblock(person) : block(person), remove(person)];
}

export function whyNoActions(me: User, person: ListedPerson): string {
  if (person.id === me.id) {
    return "This is you. You can't change your own account here.";
  }
  return person.role === "super"
    ? "Super admins are set on the server, so nobody can change them here."
    : "Only a super admin can change an admin.";
}

function changeRole({ id, email, role }: ListedPerson): PersonAction {
  const isAdmin = role === "admin";
  return {
    key: "role",
    about: email,
    label: isAdmin ? "Remove as admin" : "Make admin",
    isDangerous: false,
    question: null,
    done: isAdmin ? `${email} isn't an admin any more.` : `${email} is an admin now.`,
    run: async () => setAdmin(id, !isAdmin),
  };
}

function changeException({ id, email, isException }: ListedPerson): PersonAction {
  return {
    key: "exception",
    about: email,
    label: isException ? "Sign out in an emergency" : "Keep signed in during an emergency",
    isDangerous: false,
    question: null,
    done: isException ? `${email} isn't an emergency exception any more.` : `${email} is an emergency exception now.`,
    run: async () => setException(id, !isException),
  };
}

function changeLeftOut({ id, email, isLeftOut }: ListedPerson): PersonAction {
  return {
    key: "usage",
    about: email,
    label: isLeftOut ? "Count in Usage again" : "Leave out of Usage",
    isDangerous: false,
    question: null,
    done: isLeftOut ? `${email} is counted in Usage again.` : `${email} is left out of Usage now.`,
    run: async () => setLeftOut(id, !isLeftOut),
  };
}

function block({ id, email, role }: ListedPerson): PersonAction {
  const kept = role === "admin" ? "Fables and their role" : "Fables";
  return {
    key: "access",
    about: email,
    label: "Block",
    isDangerous: true,
    question: {
      title: `Block ${email}?`,
      text: `They're signed out everywhere right away and can't sign in until you unblock them. Their ${kept} are kept.`,
      toType: null,
    },
    done: `${email} is blocked.`,
    run: async () => setBlocked(id, true),
  };
}

function unblock({ id, email }: ListedPerson): PersonAction {
  return {
    key: "access",
    about: email,
    label: "Unblock",
    isDangerous: false,
    question: null,
    done: `${email} isn't blocked any more.`,
    run: async () => setBlocked(id, false),
  };
}

function remove({ id, email, fables }: ListedPerson): PersonAction {
  const lost = fables === 0 ? "Their account is" : `Their account and ${count(fables, "Fable")} are`;
  return {
    key: "account",
    about: email,
    label: "Delete account",
    isDangerous: true,
    question: { title: `Delete ${email}?`, text: `${lost} deleted right away. This can't be undone.`, toType: email },
    done: `The account of ${email} was deleted.`,
    run: async (typed) => deleteAccount(id, typed),
  };
}
