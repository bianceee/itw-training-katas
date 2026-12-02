import { describe, test } from "vitest";
import { must } from "../_shared/must.js";
import { chunkDocument } from "./starter.js";

const show = (value: unknown) => JSON.stringify(value);
const words = (text: string) => text.split(/\s+/).filter(Boolean).join(" ");
const para = (letter: string, length: number) =>
  `${letter.repeat(length - 1)}.`;

describe("chunkDocument", () => {
  test("blank text → [], short text → one trimmed chunk", () => {
    must(
      show(chunkDocument("  \n\n ", 100)) === "[]",
      `Blank text gave ${show(chunkDocument("  \n\n ", 100))}. Expected [].`,
    );
    const result = chunkDocument("  Step 1. Install the app.  ", 100);
    must(
      show(result) === show(["Step 1. Install the app."]),
      `Short text gave ${show(result)}. Expected ["Step 1. Install the app."].`,
    );
  });

  test("paragraphs are packed while they fit, joined with \\n\\n", () => {
    const [a, b, c] = [para("a", 40), para("b", 40), para("c", 40)];
    const result = chunkDocument(`${a}\n\n${b}\n\n${c}`, 90);
    must(
      show(result) === show([`${a}\n\n${b}`, c]),
      `3 paragraphs of 40 chars, max 90, gave ${show(result.map((chunk) => chunk.length))} char chunks. Expected [82, 40]: a and b together (40 + 2 + 40), c alone.`,
    );
  });

  test("the separator counts toward the limit", () => {
    const [a, b] = [para("a", 40), para("b", 40)];
    const result = chunkDocument(`${a}\n\n${b}`, 81);
    must(
      result.length === 2,
      `Two paragraphs of 40 chars with max 81 gave ${result.length} chunk(s). Joined they are 82 chars (with \\n\\n): they must be 2 chunks.`,
    );
  });

  test("a long paragraph is cut at sentence ends", () => {
    const sentences = [
      "The user opens the editor.",
      "She writes a short draft.",
      "The app saves it fast.",
      "It syncs every hour.",
    ];
    const result = chunkDocument(sentences.join(" "), 55);
    must(
      result.length >= 2,
      `A 95-char paragraph with max 55 gave ${result.length} chunk(s).`,
    );
    must(
      result.every((chunk) => chunk.length <= 55),
      `A chunk is longer than 55: ${show(result.map((chunk) => chunk.length))}.`,
    );
    must(
      result.every((chunk) => /[.!?]$/.test(chunk)),
      `A chunk doesn't end at a sentence end: ${show(result)}. Split after . ! ? and keep the punctuation.`,
    );
  });

  test("a huge sentence is hard-cut, every chunk ≤ max", () => {
    const huge = "x".repeat(250);
    const result = chunkDocument(`Intro.\n\n${huge}`, 100);
    must(
      result.every((chunk) => chunk.length <= 100),
      `Chunk lengths ${show(result.map((chunk) => chunk.length))}: one is over 100. Cut a too-long sentence every max chars.`,
    );
    must(
      result.length > 0 && result.every(Boolean),
      `Got an empty chunk or nothing: ${show(result.map((chunk) => chunk.length))}.`,
    );
  });

  test("nothing lost, nothing reordered", () => {
    const text =
      "Titre.\n\nPremier paragraphe assez court.\n\n" +
      "Une phrase longue qui continue. ".repeat(8) +
      "\n\nFin.";
    const result = chunkDocument(text, 70);
    must(
      words(result.join(" ")) === words(text),
      `The chunks put back together don't match the text. Got ${show(result)}.`,
    );
  });
});
