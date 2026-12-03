export type Source = { title: string; url: string };

const isSafeUrl = (url: string) => /^https?:\/\//i.test(url);

/** "[2]" → 2. Anything else → null. */
function citationNumber(part: string): number | null {
  const match = part.match(/^\[(\d+)\]$/);
  if (!match) return null;
  return Number(match[1]);
}

export function Answer({ text, sources }: { text: string; sources: Source[] }) {
  const cited: number[] = [];

  const content = text.split(/(\[\d+\])/).map((part, index) => {
    const number = citationNumber(part);
    if (number === null) return part;
    const source = sources[number - 1];
    if (!source || !isSafeUrl(source.url)) return part;
    if (!cited.includes(number)) cited.push(number);
    return (
      <a key={index} href={source.url} title={source.title}>
        {part}
      </a>
    );
  });

  return (
    <div>
      <p>{content}</p>
      {cited.length > 0 && (
        <ol aria-label="Sources">
          {cited.map((number) => (
            <li key={number}>
              <a href={sources[number - 1].url}>{sources[number - 1].title}</a>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
