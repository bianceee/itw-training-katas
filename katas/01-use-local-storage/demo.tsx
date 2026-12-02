import { useState } from "react";
import { useLocalStorage } from "./starter";

type Todo = { text: string; done: boolean };

export function Demo() {
  const [sync, setSync] = useState(true);
  const [text, setText] = useState("");
  const [todos, setTodos] = useLocalStorage<Todo[]>("kata01-todos", [], {
    sync,
  });
  console.log(todos);

  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={sync}
          onChange={(event) => setSync(event.target.checked)}
        />{" "}
        Sync with other tabs
      </label>
      <ul>
        {todos.map((todo, index) => (
          <li key={index}>
            <input
              type="checkbox"
              checked={todo.done}
              onChange={() =>
                setTodos((prev) =>
                  prev.map((t, i) =>
                    i === index ? { ...t, done: !t.done } : t,
                  ),
                )
              }
            />{" "}
            {todo.text}{" "}
            <button
              onClick={() =>
                setTodos((prev) => prev.filter((_, i) => i !== index))
              }
            >
              x
            </button>
          </li>
        ))}
      </ul>
      <input
        placeholder="Type, then Enter"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || !text) return;
          setTodos((prev) => [...prev, { text, done: false }]);
          setText("");
        }}
      />
    </>
  );
}
