import { useEffect, useRef } from "react";
import type { KeyboardEvent, ReactNode, SubmitEvent } from "react";

import { MOST_TYPED } from "../../../lib/assistant/conversation.ts";
import { useIsTouch } from "../../use-is-touch.ts";
import type { ChatState } from "./chat-state.ts";
import type { Chat } from "./chat.ts";

type MessageFormProps = { chat: Chat; state: ChatState; isOpen: boolean };

export function MessageForm({ chat, state: { draft, running }, isOpen }: MessageFormProps): ReactNode {
  const field = useRef<HTMLTextAreaElement>(null);
  const isTouch = useIsTouch();
  const isOff = running !== null || draft.trim() === "";

  useEffect(() => {
    if (isOpen && !isTouch) {
      field.current?.focus({ preventScroll: true });
    }
  }, [isOpen, isTouch]);

  function send(): void {
    if (!isOff) {
      chat.type("");
      chat.send(draft.trim());
    }
  }

  function sendOnEnter(event: KeyboardEvent): void {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && !isTouch) {
      event.preventDefault();
      send();
    }
  }

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    send();
  }

  return (
    <form className="assistant-form" onSubmit={submit}>
      <label className="sr-only" htmlFor="assistant-message">
        Message to the assistant
      </label>
      <textarea
        ref={field}
        id="assistant-message"
        rows={2}
        maxLength={MOST_TYPED}
        placeholder="What would you like to change?"
        value={draft}
        onChange={(event) => chat.type(event.target.value)}
        onKeyDown={sendOnEnter}
      />
      <button type="submit" className="quiet" aria-disabled={isOff}>
        Send
      </button>
    </form>
  );
}
