import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

import { ChatMessage } from "./ChatMessage.tsx";
import { ClearButton } from "./ClearButton.tsx";
import { MessageForm } from "./MessageForm.tsx";
import type { Assistant } from "./use-assistant.ts";

export function AssistantPanel({ assistant, isOpen }: { assistant: Assistant; isOpen: boolean }): ReactNode {
  const { chat, state, isNewHome } = assistant;
  const { messages, status, problem, running } = state;
  const clear = (): void => {
    void chat.clear();
  };
  const readAgain = (): void => {
    void chat.read();
  };
  return (
    <div className="assistant-panel">
      <div className="assistant-head">
        <h2>Assistant</h2>
        {messages.length > 0 && running === null && <ClearButton onClear={clear} />}
      </div>
      {messages.length === 0 && <Welcome isLoading={status === "loading"} isNewHome={isNewHome} />}
      {messages.length > 0 && <Conversation assistant={assistant} isOpen={isOpen} />}
      {problem !== null && (
        <p className="assistant-problem" role="alert">
          {problem}{" "}
          {status === "failed" && (
            <button type="button" className="link" onClick={readAgain}>
              Load the conversation again
            </button>
          )}
        </p>
      )}
      <MessageForm chat={chat} state={state} isOpen={isOpen} />
    </div>
  );
}

function Conversation({ assistant, isOpen }: { assistant: Assistant; isOpen: boolean }): ReactNode {
  const { messages } = assistant.state;
  const list = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    if (isOpen && messages.length > 0) {
      list.current?.scrollTo({ top: list.current.scrollHeight });
    }
  }, [messages, isOpen]);
  return (
    <ol ref={list} className="chat" aria-label="Conversation">
      {messages.map((message) => (
        <ChatMessage key={message.id} message={message} assistant={assistant} />
      ))}
    </ol>
  );
}

function Welcome({ isLoading, isNewHome }: { isLoading: boolean; isNewHome: boolean }): ReactNode {
  return isLoading ? (
    <p className="assistant-note">Loading the conversation…</p>
  ) : (
    <div className="assistant-note">
      <p>
        {isNewHome
          ? "Say what home you wish for, such as “A small house for four with an office”. The assistant asks a few questions, tells you its plan and then draws it. It makes a sketch, not a plan to build from."
          : "Say what you’d like changed, such as “Put a desk under the window here and paint that wall green” or “Make the kitchen bigger”."}
      </p>
      <p>
        What you write, a description of this home and pictures of its plan go to Claude, made by Anthropic.{" "}
        <a href="/privacy" target="_blank">
          Privacy
        </a>
      </p>
    </div>
  );
}
