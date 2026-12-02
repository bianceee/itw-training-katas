import { useState } from 'react';
import { Answer, type Source } from './starter';

const SOURCES: Source[] = [
  { title: 'MDN: AbortController', url: 'https://developer.mozilla.org/docs/Web/API/AbortController' },
  { title: 'React docs: useEffect', url: 'https://react.dev/reference/react/useEffect' },
  { title: 'Unsafe source', url: 'javascript:alert("xss")' },
];

export function Demo() {
  const [text, setText] = useState('Cancel the fetch with an AbortController [1]. Do it in the effect cleanup [2], see also [1]. Trap link [3]. <b>pas du HTML</b> [7]');
  return (
    <>
      <textarea rows={4} style={{ width: '100%' }} value={text} onChange={(event) => setText(event.target.value)} />
      <Answer text={text} sources={SOURCES} />
    </>
  );
}
