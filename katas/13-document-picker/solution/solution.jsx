// Kata 13 · Solution

import { useId, useState } from 'react';

export function DocumentPicker({ documents, onSelect }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const listId = useId();

  const search = text.trim().toLowerCase();
  const options = documents.filter((doc) => doc.title.toLowerCase().includes(search));
  const expanded = open && options.length > 0;
  const active = expanded ? options[activeIndex] : undefined;
  const optionId = (doc) => `${listId}-${doc.id}`;

  function choose(doc) {
    onSelect(doc);
    setText(doc.title);
    setOpen(false);
    setActiveIndex(-1);
  }

  function move(step) {
    const count = options.length;
    if (count === 0) return;
    setOpen(true);
    setActiveIndex((index) => (index === -1 ? (step === 1 ? 0 : count - 1) : (index + step + count) % count));
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Enter' && active) {
      event.preventDefault();
      choose(active);
    } else if (event.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div className="picker">
      <input
        role="combobox"
        aria-label="Document"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={active ? optionId(active) : undefined}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
      />
      {expanded && (
        <ul role="listbox" id={listId}>
          {options.map((doc, index) => (
            <li key={doc.id} id={optionId(doc)} role="option" aria-selected={index === activeIndex} onClick={() => choose(doc)}>
              {doc.title}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
