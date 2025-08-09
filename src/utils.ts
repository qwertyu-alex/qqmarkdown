export function getRelativeDate(ddate: Date, cutOffDays: number): string {
  const now = new Date();

  // Get time differences
  const timeDiffMs = now.getTime() - ddate.getTime(); // difference in milliseconds
  const timeDiffSecs = Math.floor(timeDiffMs / 1000); // difference in seconds
  const timeDiffMins = Math.floor(timeDiffSecs / 60); // difference in minutes
  const timeDiffHours = Math.floor(timeDiffMins / 60); // difference in hours
  const daysDiff = Math.floor(timeDiffHours / 24); // difference in days

  // If today, handle relative time
  if (daysDiff === 0) {
    if (timeDiffMins < 1) {
      // If less than one minute ago, return seconds
      return `${timeDiffSecs} second${timeDiffSecs !== 1 ? "s" : ""} ago`;
    } else if (timeDiffMins < 59) {
      // If within the last 10 minutes, return in minutes and seconds
      const seconds = timeDiffSecs % 60;
      return `${timeDiffMins} min${
        timeDiffMins !== 1 ? "s" : ""
      } and ${seconds} sec${seconds !== 1 ? "s" : ""} ago`;
    } else {
      // If today but not in the last 2 hours, return time in 24-hour format
      const hours = String(ddate.getHours()).padStart(2, "0");
      const minutes = String(ddate.getMinutes()).padStart(2, "0");
      return `Today at ${hours}:${minutes}`;
    }
  }

  // Include time for "Yesterday"
  if (daysDiff === 1) {
    const hours = String(ddate.getHours()).padStart(2, "0");
    const minutes = String(ddate.getMinutes()).padStart(2, "0");
    return `Yesterday at ${hours}:${minutes}`;
  }

  // Include time for dates within the cutoff days
  if (daysDiff > 0 && daysDiff <= cutOffDays) {
    const hours = String(ddate.getHours()).padStart(2, "0");
    const minutes = String(ddate.getMinutes()).padStart(2, "0");
    return `${daysDiff} day${
      daysDiff !== 1 ? "s" : ""
    } ago at ${hours}:${minutes}`;
  }

  // For dates outside the cutoff range, return in YYYY-MM-DD format
  const year = ddate.getFullYear();
  const month = String(ddate.getMonth() + 1).padStart(2, "0");
  const day = String(ddate.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Convert Markdown/HTML-ish input into plain text suitable for previews/titles.
 * Keeps readable content (e.g., link text, image alt) and strips formatting.
 */
export function stripMarkdownToPlainText(input: string): string {
  if (!input) return "";

  let output = input;

  // Normalize line endings
  output = output.replace(/\r\n?|\n/g, "\n");

  // Remove fenced code blocks entirely (keep their textual content minimal)
  output = output.replace(/```[\s\S]*?```/g, " ");

  // Images: keep alt text
  output = output.replace(/!\[([^\]]*)\]\([^\)]*\)/g, "$1");

  // Links: keep link text
  output = output.replace(/\[([^\]]+)\]\([^\)]*\)/g, "$1");

  // Inline code: remove backticks, keep content
  output = output.replace(/`([^`]*)`/g, "$1");

  // Emphasis and strong: keep inner text
  output = output.replace(/(\*\*|__)(.*?)\1/g, "$2");
  output = output.replace(/(\*|_)(.*?)\1/g, "$2");

  // Strikethrough: keep inner text
  output = output.replace(/~~(.*?)~~/g, "$1");

  // ATX headings: remove leading hashes
  output = output.replace(/^#{1,6}\s*/gm, "");

  // Setext headings (underlines): drop underline lines
  output = output.replace(/^\s*=+\s*$/gm, "");
  output = output.replace(/^\s*-+\s*$/gm, "");

  // Blockquotes: remove leading >
  output = output.replace(/^>\s?/gm, "");

  // Lists: bullets and ordered prefixes
  output = output.replace(/^[\t ]*([*+-]|\d+\.)\s+/gm, "");

  // Horizontal rules: remove
  output = output.replace(/^(-{3,}|\*{3,}|_{3,})\s*$/gm, "");

  // Tables: remove alignment rows
  output = output.replace(/^\|?(?:\s*:?-+:?\s*\|)+\s*$/gm, "");

  // HTML tags (including <br/>)
  output = output.replace(/<[^>]+>/g, " ");

  // Unescape common HTML entities
  output = output
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");

  // Remove backslash escapes
  output = output.replace(/\\([\\`*_{}\[\]()#+\-.!])/g, "$1");

  // Collapse whitespace and trim
  output = output.replace(/\s+/g, " ").trim();

  return output;
}
