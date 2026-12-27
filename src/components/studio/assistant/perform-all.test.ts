import { afterEach, describe, expect, it, vi } from "vitest";

import type { MessageReply } from "../../../lib/assistant/conversation.ts";
import { createSampleHome } from "../../../lib/home/home.ts";
import { newMessage } from "./chat-state.ts";
import { performAll } from "./perform-all.ts";
import { startRun } from "./run.ts";

describe("doing what the assistant wants", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stops before the next action once another home is open", async () => {
    vi.stubGlobal("document", { hidden: true });
    const take = vi.fn<() => void>();
    const view = { units: "m", sun: { on: false, settings: null } } as const;
    const open = { fable: "asked-for" };
    const hands = {
      has3d: true,
      opened: () => ({ home: createSampleHome(), view }),
      take: () => {
        take();
        open.fable = "another";
      },
      showView: vi.fn<() => void>(),
      goToRoom: vi.fn<() => void>(),
      undo: () => null,
      redo: () => null,
    };
    const run = startRun(
      { id: "one", kind: "new", fable: "asked-for" },
      vi.fn<() => Promise<MessageReply>>().mockResolvedValue({
        message: newMessage("one", ""),
        isPaused: false,
      }),
    );
    const wanted = ["flat", "hip"].map((shape) => ({ id: shape, name: "change-roof", input: { shape } }));

    const performing = performAll(
      { ...newMessage("one", ""), wanted },
      {
        run,
        ownerId: "me",
        offer: vi.fn<() => void>(),
        onStep: vi.fn<() => void>(),
        look: () => ({ hands, fableId: () => open.fable }),
      },
    );

    await expect(performing).rejects.toThrow("Another home was opened");
    expect(take).toHaveBeenCalledOnce();
    expect(run.unreported.steps).toHaveLength(1);
  });
});
