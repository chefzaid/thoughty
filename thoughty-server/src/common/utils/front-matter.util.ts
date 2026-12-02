/** A Markdown file split into its YAML front matter fields and the text after it. */
export interface FrontMatterDocument {
  readonly fields: ReadonlyMap<string, unknown>;
  readonly body: string;
}

const FIELD = /^([A-Za-z_][\w-]*):(?:\s+(.*))?$/;
const LIST_ITEM = /^\s*-\s+(.*)$/;

/**
 * One value as YAML writes it on a line: JSON (which Thoughty's archive writes: quoted strings, lists, numbers, true and
 * false), a single-quoted string, a flow list of plain items (`[a, b]`), or plain text.
 */
function frontMatterValue(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    // Not JSON: read it the way YAML reads a plain value
  }
  const singleQuoted = /^'(.*)'$/.exec(raw);
  if (singleQuoted) {
    return singleQuoted[1].replaceAll("''", "'");
  }
  const flowList = /^\[(.*)\]$/.exec(raw);
  if (flowList) {
    return flowList[1].trim() ? flowList[1].split(',').map((item) => frontMatterValue(item.trim())) : [];
  }
  return raw;
}

/**
 * The front matter of a Markdown file (between a first line `---` and the next `---`) as key-value pairs, and the
 * text after it; null when the file has none. Reads the subset of YAML that Thoughty's archive writes and that
 * Markdown editors such as Obsidian write back: one `key: value` per line, and a list as `key:` followed by `- item`
 * lines. Nested maps and multi-line strings are left out. A byte order mark and CRLF line breaks are taken.
 */
export function parseFrontMatter(markdown: string): FrontMatterDocument | null {
  const lines = markdown.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n').split('\n');
  if (lines[0]?.trim() !== '---') {
    return null;
  }
  const end = lines.findIndex((line, position) => position > 0 && line.trim() === '---');
  if (end === -1) {
    return null;
  }

  const fields = new Map<string, unknown>();
  let listKey: string | null = null;
  for (const line of lines.slice(1, end)) {
    const item = listKey === null ? null : LIST_ITEM.exec(line);
    if (item && listKey !== null) {
      (fields.get(listKey) as unknown[]).push(frontMatterValue(item[1].trim()));
      continue;
    }
    listKey = null;
    const field = FIELD.exec(line.trimEnd());
    if (!field) {
      continue;
    }
    const raw = (field[2] ?? '').trim();
    if (raw) {
      fields.set(field[1], frontMatterValue(raw));
    } else {
      fields.set(field[1], []);
      listKey = field[1];
    }
  }
  return { fields, body: lines.slice(end + 1).join('\n') };
}
