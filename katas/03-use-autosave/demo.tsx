import { useState } from 'react';
import { useAutosave } from './starter';

const LABELS = { idle: 'Up to date', pending: 'Unsaved changes…', saving: 'Saving…', saved: 'Saved ✓', error: 'Save failed ✕' };

// Fake server: 300-1200 ms, fails when the text contains "!".
function saveDraft(text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    setTimeout(() => (text.includes('!') ? reject(new Error('500')) : resolve()), 300 + Math.random() * 900);
  });
}

function Editor() {
  const [text, setText] = useState('Le présent bail est conclu entre');
  const status = useAutosave(text, saveDraft, 800);
  return (
    <>
      <p className="stats">status: <strong>{LABELS[status]}</strong></p>
      <textarea rows={8} style={{ width: '100%' }} value={text} onChange={(event) => setText(event.target.value)} />
    </>
  );
}

export function Demo() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button onClick={() => setOpen(!open)}>{open ? 'Close document' : 'Open document'}</button>
      {open && <Editor />}
    </>
  );
}
