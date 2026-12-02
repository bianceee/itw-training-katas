import { describe, test } from "vitest";
import { render } from "../_shared/react.js";
import { must } from "../_shared/must.js";
import { Answer, type Source } from "./starter.js";

const SOURCES: Source[] = [
  {
    title: "Code de commerce, art. L145-9",
    url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032040975",
  },
  {
    title: "Cass. civ. 3e, 2019",
    url: "https://www.courdecassation.fr/decision/1",
  },
  { title: "Piège", url: "javascript:alert(1)" },
];

const links = (container: HTMLElement) => [
  ...container.querySelectorAll("p a"),
];
const show = (value: unknown) => JSON.stringify(value);

describe("Answer", () => {
  test("plain text is rendered as it is", () => {
    const { container } = render(
      <Answer text="Le préavis est de six mois." sources={SOURCES} />,
    );
    must(
      container.textContent?.includes("Le préavis est de six mois."),
      `The text is missing. Got ${show(container.textContent)}.`,
    );
  });

  test("[n] becomes a link to source n", () => {
    const { container } = render(
      <Answer text="Six mois [1], sauf clause [2]." sources={SOURCES} />,
    );
    const found = links(container);
    must(
      found.length === 2,
      `Two citations should make 2 links in the answer, got ${found.length}.`,
    );
    must(
      found[0].getAttribute("href") === SOURCES[0].url,
      `[1] links to ${show(found[0].getAttribute("href"))}. Expected sources[0].url (citations start at 1).`,
    );
    must(
      found[0].getAttribute("title") === SOURCES[0].title,
      `[1] has title ${show(found[0].getAttribute("title"))}. Expected the source title.`,
    );
    must(
      found[1].textContent === "[2]",
      `The second link reads ${show(found[1].textContent)}. Expected "[2]".`,
    );
  });

  test("a citation with no source stays text", () => {
    const { container } = render(<Answer text="Voir [9]." sources={SOURCES} />);
    must(links(container).length === 0, "[9] has no source but became a link.");
    must(
      container.textContent?.includes("Voir [9]."),
      `"Voir [9]." is missing from ${show(container.textContent)}.`,
    );
  });

  test("HTML in the text is shown as text, never run", () => {
    const { container } = render(
      <Answer
        text={'Attention <img src=x onerror="alert(1)"> [1]'}
        sources={SOURCES}
      />,
    );
    must(
      container.querySelector("img") === null,
      "The text contained <img ...> and an <img> element was created. Never use dangerouslySetInnerHTML: return strings and let React escape them.",
    );
    must(
      container.textContent?.includes("<img src=x"),
      "The <img ...> text should be visible as text.",
    );
  });

  test("a javascript: URL never becomes a link", () => {
    const { container } = render(
      <Answer text="Cliquez [3]." sources={SOURCES} />,
    );
    const bad = [...container.querySelectorAll("a")].filter((link) =>
      link.getAttribute("href")?.startsWith("javascript:"),
    );
    must(
      bad.length === 0,
      "A source with a javascript: URL became a link. Only link http:// and https:// URLs.",
    );
  });

  test("sources list: cited only, first-citation order, no duplicates", () => {
    const { container, unmount } = render(
      <Answer text="Clause [2]. Préavis [1]. Encore [2]." sources={SOURCES} />,
    );
    const list = container.querySelector('ol[aria-label="Sources"]');
    must(list !== null, 'No <ol aria-label="Sources"> under the answer.');
    const titles = [...list!.querySelectorAll("li")].map(
      (item) => item.textContent,
    );
    must(
      show(titles) === show([SOURCES[1].title, SOURCES[0].title]),
      `The sources list is ${show(titles)}. Expected [source 2, source 1]: first-citation order, no duplicates.`,
    );
    unmount();
    const none = render(<Answer text="Pas de source." sources={SOURCES} />);
    must(
      none.container.querySelector("ol") === null,
      "Nothing was cited, but a sources list is shown.",
    );
  });
});
