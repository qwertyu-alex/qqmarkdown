import {
  defaultValueCtx,
  Editor,
  editorViewOptionsCtx,
  rootCtx,
  schemaCtx,
  serializerCtx,
} from "@milkdown/core";
import type { Ctx } from "@milkdown/ctx";
import { listener, listenerCtx } from "@milkdown/plugin-listener";
import { commonmark } from "@milkdown/preset-commonmark";
import { Milkdown, useEditor } from "@milkdown/react";
import { nord } from "@milkdown/theme-nord";

type MarkdownEditorProps = {
  value: string;
  onChange: (markdown: string) => void;
  className?: string;
};

export function MarkdownEditor({
  value,
  onChange,
  className,
}: MarkdownEditorProps) {
  // Initialize Milkdown editor once per mount. External content updates are handled
  // by remounting the component (e.g., via a changing key from the parent).
  useEditor((root) => {
    return Editor.make()
      .config((ctx: Ctx) => {
        // Apply theme
        nord(ctx);
        ctx.set(rootCtx, root);
        ctx.set(defaultValueCtx, value);

        const l = ctx.get(listenerCtx);
        l.markdownUpdated((_: unknown, markdown: string) => {
          onChange(markdown);
        });

        // Ensure copying from the editor places Markdown on the clipboard
        ctx.update(editorViewOptionsCtx, (prev) => ({
          ...prev,
          clipboardTextSerializer: (slice) => {
            try {
              const schema = ctx.get(schemaCtx);
              const serialize = ctx.get(serializerCtx);
              const doc = schema.topNodeType.createAndFill(null, slice.content);
              if (!doc) return "";
              return serialize(doc);
            } catch {
              return "";
            }
          },
        }));
      })
      .use(commonmark)
      .use(listener);
  }, []);

  return (
    <div
      className={className}
      style={{
        width: "100%",
        minHeight: "100vh",
        boxSizing: "border-box",
        padding: "1em",
      }}
    >
      <Milkdown />
    </div>
  );
}
