// Reading and changing values by path, e.g. ['MoneyManager', 'total'].
import { enableMapSet, produce } from "immer";
import { createDigest } from "./digest.ts";
import type { SaveFile } from "./index.ts";
import type { SaveKey, SaveTable, SaveValue } from "./lua.ts";

// Immer only supports Maps after this. It's here so that importing the save code is enough.
enableMapSet();

export type Path = readonly SaveKey[];

function find(root: SaveTable, path: Path): SaveValue | undefined {
  let current: SaveValue | undefined = root;
  for (const key of path) {
    if (!(current instanceof Map)) return undefined;
    current = current.get(key);
  }
  return current;
}

function kindOf(value: SaveValue): string {
  if (value === null) return "nil";
  if (value instanceof Map) return "table";
  return typeof value === "object" ? value.type : typeof value;
}

/** Undefined if there's nothing at that path. */
export function getValue(save: SaveFile, path: Path): SaveValue | undefined {
  return find(save.data, path);
}

/** Reads a number, whether or not the game stores it scrambled. */
export function getNumber(save: SaveFile, path: Path): number | undefined {
  const value = getValue(save, path);
  if (typeof value === "number") return value;
  return value !== null &&
    typeof value === "object" &&
    !(value instanceof Map) &&
    value.type === "digest"
    ? value.value
    : undefined;
}

/**
 * Returns a new save with one existing value replaced. The original isn't changed.
 * Numbers are rounded to what the game can store, and scrambled if they were before.
 * To add or remove entries, use Immer's `produce` on the save directly.
 */
export function setValue(
  save: SaveFile,
  path: Path,
  value: SaveValue,
): SaveFile {
  const name = path.join(".");
  const old = getValue(save, path);
  if (path.length === 0 || old === undefined)
    throw new Error(`The save has no value at "${name}"`);

  let stored = value;
  if (typeof value === "number") {
    if (Number.isNaN(value)) throw new RangeError(`"${name}" must be a number`);
    stored =
      kindOf(old) === "digest" ? createDigest(value) : Math.fround(value);
  }
  if (kindOf(stored) !== kindOf(old)) {
    throw new TypeError(
      `"${name}" is a ${kindOf(old)}, not a ${kindOf(stored)}`,
    );
  }

  return produce(save, (draft) => {
    const parent = find(draft.data, path.slice(0, -1)) as SaveTable;
    parent.set(path[path.length - 1], stored);
  });
}
