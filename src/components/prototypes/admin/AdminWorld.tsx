"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { Action, Question } from "./actions.ts";
import type { Change } from "./changes.ts";
import { ConfirmDialog } from "./ConfirmDialog.tsx";
import { FIRST_WORLD } from "./world.ts";
import type { Person, World } from "./world.ts";

type Admin = {
  world: World;
  me: Person;
  become: (id: string) => void;
  apply: (change: Change) => void;
  ask: (question: Question) => void;
  run: (action: Action) => void;
};

const AdminContext = createContext<Admin | null>(null);

export function AdminWorld({ children }: { children: ReactNode }): ReactNode {
  const [world, setWorld] = useState(FIRST_WORLD);
  const [myId, setMyId] = useState("dylan@example.com");
  const [question, setQuestion] = useState<Question | null>(null);
  const me = findMe(world, myId);

  const admin = useMemo<Admin>(() => {
    const apply = (change: Change): void => setWorld((before) => change(before, findMe(before, myId)));
    return {
      world,
      me,
      become: setMyId,
      apply,
      ask: setQuestion,
      run: (action) => (action.question ? setQuestion(action.question) : apply(action.change)),
    };
  }, [world, me, myId]);

  return (
    <AdminContext value={admin}>
      {children}
      {question && (
        <ConfirmDialog
          question={question}
          onClose={() => setQuestion(null)}
          onAgree={() => {
            admin.apply(question.change);
            setQuestion(null);
          }}
        />
      )}
    </AdminContext>
  );
}

export function useAdmin(): Admin {
  const admin = useContext(AdminContext);
  if (!admin) {
    throw new Error("useAdmin needs an AdminWorld around it.");
  }
  return admin;
}

function findMe({ people }: World, id: string): Person {
  const me = people.find((person) => person.id === id && person.role !== "member" && !person.isBlocked);
  const owner = me ?? people.find(({ role }) => role === "super");
  if (!owner) {
    throw new Error("The prototype always has a super admin.");
  }
  return owner;
}
