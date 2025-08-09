import {
  defaultValueCtx,
  Editor,
  editorViewCtx,
  editorViewOptionsCtx,
  parserCtx,
  rootCtx,
  schemaCtx,
  serializerCtx,
} from "@milkdown/core";
import type { Ctx } from "@milkdown/ctx";
import { listener, listenerCtx } from "@milkdown/plugin-listener";
import { commonmark } from "@milkdown/preset-commonmark";
import { Slice } from "@milkdown/prose/model";
import { Milkdown, useEditor } from "@milkdown/react";
import { nord } from "@milkdown/theme-nord";

type MarkdownEditorProps = {
  value: string;
  onChange: (markdown: string) => void;
  className?: string;
  onPlainTextChange?: (text: string) => void;
};

export function MarkdownEditor({
  value,
  onChange,
  className,
  onPlainTextChange,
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
        l.markdownUpdated((ctxFromListener: Ctx, markdown: string) => {
          try {
            const view = ctxFromListener.get(editorViewCtx);
            const doc = view.state.doc;
            const plain = doc.textBetween(0, doc.content.size, " ", " ");
            onPlainTextChange?.(plain);
          } catch {
            // ignore
          }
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
          clipboardTextParser: (text) => {
            try {
              const parseMarkdown = ctx.get(parserCtx);
              const node = parseMarkdown(text);
              return new Slice(node.content, 0, 0);
            } catch {
              // Fallback to an empty slice
              return Slice.empty;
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
        height: "100%",
        minHeight: "100%",
        boxSizing: "border-box",
      }}
    >
      <Milkdown />
    </div>
  );
}
