"use client";

import { useState, type FormEvent, type JSX } from "react";
import {
  answerStudentSceneFollowUp,
  isStudentSceneFollowUpCurrent,
  type StudentSceneFollowUpContext,
  type StudentSceneFollowUpResult,
} from "@/lib/studentSceneFollowUp";

export interface StudentSceneFollowUpProps {
  readonly context: StudentSceneFollowUpContext;
}

const SUGGESTIONS = [
  "What is this object?",
  "Where is it?",
  "What should I notice?",
] as const;

/**
 * Minimal local follow-up for the current selected DOT object. No provider
 * fetches, particle actions or copied scene state: context is supplied live
 * by the existing Explore inspector.
 */
export default function StudentSceneFollowUp({
  context,
}: StudentSceneFollowUpProps): JSX.Element {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<StudentSceneFollowUpResult | null>(null);
  const [feedback, setFeedback] = useState("");

  const ask = (text: string) => {
    try {
      const response = answerStudentSceneFollowUp(context, text);
      setQuestion(response.question);
      setResult(response);
      setFeedback("");
    } catch {
      setResult(null);
      setFeedback("Enter a short, plain-text question (up to 200 characters).");
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ask(question);
  };

  // A response always belongs to exactly one canonical scene, selection,
  // and set of published properties. Never show it under a newer scene.
  const resultIsCurrent = result !== null &&
    isStudentSceneFollowUpCurrent(result, context);
  const visibleResult = resultIsCurrent ? result : null;
  const wasInvalidated = result !== null && !resultIsCurrent;

  return (
    <section aria-label="Ask about selected object"
      className="mt-5 min-w-0 rounded-2xl border border-blue-300/15 bg-[#071426]/75 p-3 sm:p-4">
      <h2 className="text-sm font-semibold text-blue-100">
        Ask about {context.selected?.label ?? "a DOT object"}
      </h2>
      <p className="mt-1 text-xs leading-5 text-slate-400">
        Local offline answers to supported questions about the selected scene.
        No AI API or automatic edits.
      </p>
      <div role="group" aria-label="Suggested object questions"
        className="mt-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button key={suggestion} type="button"
            onClick={() => ask(suggestion)}
            className="rounded-lg border border-sky-300/20 bg-sky-300/[0.06] px-2.5 py-2 text-left text-xs leading-4 text-sky-100 hover:bg-sky-400/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
            {suggestion}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-3 flex min-w-0 flex-col gap-2">
        <label htmlFor="student-object-question" className="text-xs font-medium text-slate-300">
          Your question
        </label>
        <input id="student-object-question"
          aria-label="Question about the selected object"
          type="text" maxLength={200}
          autoComplete="off" value={question}
          onChange={(event) => {
            setQuestion(event.currentTarget.value);
            setResult(null);
            setFeedback("");
          }}
          placeholder="Ask about the selected object"
          className="min-w-0 w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300" />
        <button type="submit"
          className="self-start rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
          Ask
        </button>
      </form>
      <p role="status" aria-live="polite" aria-atomic="true"
        className="mt-3 min-h-7 break-words text-sm leading-6 text-slate-200">
        {visibleResult?.answer || feedback || (wasInvalidated
          ? "The scene or selection changed. Ask again for an up-to-date answer."
          : context.selected
            ? "Choose a suggested question or type your own supported question."
            : "Select a DOT object, then ask one of the three supported questions.")}
      </p>
    </section>
  );
}
