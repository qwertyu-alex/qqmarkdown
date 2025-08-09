import { MilkdownProvider } from "@milkdown/react";
import { dialog, invoke } from "@tauri-apps/api";
import { open } from "@tauri-apps/api/dialog";
import { listen } from "@tauri-apps/api/event";
import { writeTextFile } from "@tauri-apps/api/fs";
import { downloadDir } from "@tauri-apps/api/path";
import { useEffect, useState } from "preact/compat";
import "./App.css";
import { MarkdownEditor } from "./components/MarkdownEditor";
import { NoteCard } from "./components/notecard";
import { useDebounce, useKeyPress } from "./hooks";

type Note = {
  id: number;
  title: string;
  created_at: string;
  body: string;
};

function getSubstring(str: string, length: number): string {
  // Return a substring from the start of the string to the specified length
  return str.substring(0, length);
}

function App() {
  const [id, setId] = useState<number>();
  const [text, setText] = useState("");
  const [plainText, setPlainText] = useState("");
  const { debouncedValue, setDebouncedValue } = useDebounce(text, 300);
  const [notes, setNotes] = useState<Note[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // No textarea ref needed with Milkdown

  useKeyPress(["b"], () => {
    setShowHistory((prev) => !prev);
  });

  useKeyPress(["s"], () => {
    setDebouncedValue(text);
    void dialog.save();
  });

  useKeyPress(["t"], async () => {
    setId(undefined);
    setText("");
  });

  async function save() {
    if (text.length === 0 && !id) {
      return;
    }

    const newId = await invoke("create_note", {
      title: getSubstring(plainText, 70),
      body: text,
      id,
    });

    setId(newId as number);
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    save();
  }, [debouncedValue]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    invoke("get_notes").then((res) => {
      console.log(res);
      setNotes(res as Note[]);
    });
  }, [debouncedValue]);

  function handleMilkdownChange(markdown: string) {
    setText(markdown ?? "");
  }

  // Keydown behavior for textarea is no longer needed with Milkdown.

  async function handleNoteChange(id: number | undefined) {
    setId(id);

    if (id === undefined) {
      setText("");
    } else {
      const newText: string = await invoke("get_note_text", { id });
      setText(newText);
    }

    const notes: Note[] = await invoke("get_notes");
    setNotes(notes);
  }

  async function handleExport() {
    try {
      console.log("Starting export process...");
      console.log("Calling export_notes command...");
      const notes = await invoke("export_notes");
      console.log("Received notes:", notes);

      const jsonString = JSON.stringify(notes, null, 2);
      console.log("Generated JSON string");

      console.log("Getting downloads directory...");
      const downloadsPath = await downloadDir();
      console.log("Downloads path:", downloadsPath);

      const filePath = `${downloadsPath}/notes.json`;
      console.log("Attempting to write file to:", filePath);

      await writeTextFile(filePath, jsonString);
      console.log("File written successfully!");
    } catch (error) {
      console.error("Error in export process:", error);
    }
  }

  async function handleImport() {
    try {
      console.log("Starting import process...");
      const selected = await open({
        filters: [
          {
            name: "JSON",
            extensions: ["json"],
          },
        ],
      });

      if (!selected) {
        console.log("No file selected");
        return;
      }

      console.log("Selected file:", selected);
      const importedNotes = await invoke("import_notes", {
        jsonPath: selected,
      });
      console.log("Notes imported successfully:", importedNotes);

      // Refresh notes list
      const notes = await invoke("get_notes");
      setNotes(notes as Note[]);
    } catch (error) {
      console.error("Error in import process:", error);
    }
  }

  // Add menu event listeners
  useEffect(() => {
    console.log("Setting up menu event listeners...");
    const unlistenExport = listen("export", (event) => {
      console.log("Export event received:", event);
      handleExport();
    });

    const unlistenImport = listen("import", (event) => {
      console.log("Import event received:", event);
      handleImport();
    });

    return () => {
      unlistenExport.then((fn) => fn());
      unlistenImport.then((fn) => fn());
    };
  }, []);

  return (
    <div
      style={{
        width: "100%",
        border: "none",
        outline: "none",
        display: "flex",
        overflowX: "hidden",
        flex: 1,
        height: "100dvh",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "0px",
          zIndex: 9999,
          borderTopLeftRadius: "var(--border-radius)",
          borderTopRightRadius: "var(--border-radius)",
        }}
      />
      <div
        style={{
          flex: 1,
          height: "100%",
          overflow: "auto",
          display: "relative",
          boxSizing: "border-box",
          padding: "20px",
        }}
      >
        <MilkdownProvider>
          <MarkdownEditor
            key={id ?? "new"}
            value={text}
            onChange={handleMilkdownChange}
            onPlainTextChange={setPlainText}
            className="milkdown-container"
          />
        </MilkdownProvider>
        {/* <StatusBar text={text} /> */}
      </div>
      {showHistory && (
        <div id="history-container">
          <div id="history-content-container">
            <div class="air-element" />
            <div class="air-element" />
            {notes.map((n) => (
              <NoteCard
                key={n.id}
                id={n.id}
                title={n.title}
                created_at={n.created_at}
                handleNoteChange={handleNoteChange}
                selected={id === n.id}
              />
            ))}
            <div class="air-element" />
            <div class="air-element" />
            <div class="air-element" />
            <div class="air-element" />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
