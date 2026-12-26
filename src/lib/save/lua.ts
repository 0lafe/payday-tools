import { digestBytes, parseDigest } from "./digest.ts";
import type { Digest } from "./digest.ts";
import { SaveError } from "./error.ts";

export type SaveKey = string | number;
export type SaveTable = Map<SaveKey, SaveValue>;

// raw engine values
export type RawValue = {
  type: "raw";
  kind: "object" | "text";
  bytes: Uint8Array;
};

export type SaveValue =
  | string
  | number
  | boolean
  | null
  | SaveTable
  | Digest
  | RawValue;

const Tag = {
  nil: 0,
  string: 1,
  float: 2,
  zero: 3,
  int8: 4,
  int16: 5,
  bool: 6,
  table: 7,
  object: 9,
} as const;

/** The only engine object seen in saves: this type id, then an 8-byte hashed name. */
const IDSTRING_TYPE = 0xae055cea;
const IDSTRING_SIZE = 12;

// Strict, so text that wouldn't survive being decoded and encoded is kept as raw bytes.
const textDecoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const textEncoder = new TextEncoder();

export function parseLua(data: Uint8Array): SaveTable {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let position = 0;

  // advances position while returning initial position
  function take(size: number): number {
    const start = position;

    if (start + size > data.length) {
      throw new SaveError("Tried to read past section end");
    }

    position += size;

    return start;
  }

  function readTable(): SaveTable {
    const length = view.getUint32(take(4), true);
    const table: SaveTable = new Map();

    for (let i = 0; i < length; i++) {
      const key = readValue();

      if (typeof key !== "string" && typeof key !== "number") {
        throw new SaveError(`Table key error ${key} at ${position}`);
      }

      table.set(key, readValue());
    }

    return table;
  }

  function readValue(): SaveValue {
    const tagPosition = take(1);
    const tag = data[tagPosition];

    switch (tag) {
      case Tag.nil:
        return null;
      case Tag.string: {
        // strings are terminated with a 0 byte
        const end = data.indexOf(0, position);

        if (end === -1) {
          throw new SaveError(`String with missing end marker ${position}`);
        }

        const bytes = data.subarray(position, end);

        position = end + 1;
        return parseString(bytes);
      }
      case Tag.float:
        return view.getFloat32(take(4), true);
      case Tag.zero:
        return 0;
      case Tag.int8:
        return view.getInt8(take(1));
      case Tag.int16:
        return view.getInt16(take(2), true);
      case Tag.bool:
        return data[take(1)] !== 0;
      case Tag.table:
        return readTable();
      case Tag.object: {
        const start = take(IDSTRING_SIZE);

        if (view.getUint32(start, true) === IDSTRING_TYPE) {
          return {
            type: "raw",
            kind: "object",
            bytes: data.subarray(start, position),
          };
        }
      }
    }

    throw new SaveError(
      `This save contains an unknown kind of value ${tag} at ${tagPosition}`,
    );
  }

  const root = readValue();

  if (!(root instanceof Map) || position !== data.length) {
    throw new SaveError("Something is wrong with section 1");
  }

  return root;
}

export function serializeLua(root: SaveTable): Uint8Array {
  const output: number[] = [];

  // used to split numbers longer than one byte into bytes
  const scratch = new DataView(new ArrayBuffer(4));

  function pushScratch(length: number) {
    for (let i = 0; i < length; i++) {
      output.push(scratch.getUint8(i));
    }
  }

  function writeNumber(input: number) {
    const value = Math.fround(input);

    if (value === 0) {
      output.push(Tag.zero);
    } else if (Number.isInteger(value) && value >= -128 && value <= 127) {
      output.push(Tag.int8);
      scratch.setInt8(0, value);
      pushScratch(1);
    } else if (Number.isInteger(value) && value >= -32768 && value <= 32767) {
      output.push(Tag.int16);
      scratch.setInt16(0, value, true);
      pushScratch(2);
    } else {
      output.push(Tag.float);
      scratch.setFloat32(0, value, true);
      pushScratch(4);
    }
  }

  function writeString(bytes: Uint8Array) {
    output.push(Tag.string);

    for (const byte of bytes) {
      output.push(byte);
    }

    // need to push the trailing 0
    output.push(0);
  }

  function writeTable(table: SaveTable) {
    output.push(Tag.table);
    scratch.setUint32(0, table.size, true);
    pushScratch(4);

    for (const [key, value] of table) {
      writeValue(key);
      writeValue(value);
    }
  }

  function writeValue(value: SaveValue) {
    if (value === null) {
      output.push(Tag.nil);
    } else if (typeof value === "string") {
      writeString(textEncoder.encode(value));
    } else if (typeof value === "number") {
      writeNumber(value);
    } else if (typeof value === "boolean") {
      output.push(Tag.bool, value ? 1 : 0);
    } else if (value instanceof Map) {
      writeTable(value);
    } else if (value.type === "digest") {
      writeString(digestBytes(value));
    } else if (value.kind === "text") {
      writeString(value.bytes);
    } else {
      output.push(Tag.object, ...value.bytes);
    }
  }

  writeTable(root);

  return new Uint8Array(output);
}

function parseString(bytes: Uint8Array): SaveValue {
  const digest = parseDigest(bytes);

  if (digest) return digest;

  try {
    return textDecoder.decode(bytes);
  } catch {
    return { type: "raw", kind: "text", bytes };
  }
}
