import {
  readContainer,
  sectionHash,
  unwrap,
  wrap,
  writeContainer,
} from "./container.ts";
import { parseLua, serializeLua } from "./lua.ts";
import type { SaveTable } from "./lua.ts";

export { getNumber, getValue, setValue } from "./access.ts";
export type { Path } from "./access.ts";
export type { Digest } from "./digest.ts";
export { SaveError } from "./error.ts";
export type { RawValue, SaveKey, SaveTable, SaveValue } from "./lua.ts";

export type SaveFile = {
  parsedSave: Uint8Array[];
  data: SaveTable;
};

// The index of actual save data in save file
const DATA_SECTION = 1;

export function decodeSave(file: Uint8Array): SaveFile {
  const parsedSave = readContainer(file);
  const data = parseLua(unwrap(parsedSave[DATA_SECTION], sectionHash));

  return {
    parsedSave,
    data,
  };
}

export function encodeSave({ parsedSave, data }: SaveFile) {
  const rawData = wrap(serializeLua(data), sectionHash);

  return writeContainer(parsedSave.with(DATA_SECTION, rawData));
}
