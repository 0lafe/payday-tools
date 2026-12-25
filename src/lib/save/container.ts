import { md5 } from "@noble/hashes/legacy.js";
import { concatBytes } from "@noble/hashes/utils.js";
import { SaveError } from "./error.ts";

// first four bytes of file always 10
const VERSION = 10;
const VERSION_BYTE_LENGTH = 4;
// how many individual sections of data are stored
const SECTION_COUNT = 7;
// length of the md5 hash
const HASH_SIZE = 16;

// unique key from the game exe
const XOR_KEY = [
  0x74, 0x3e, 0x3f, 0xa4, 0x32, 0x43, 0x26, 0x2e, 0x23, 0x36, 0x37, 0x6a, 0x6d,
  0x3a, 0x48, 0x47, 0x3d, 0x53, 0x2d, 0x63, 0x41, 0x6b, 0x29, 0x38, 0x6a, 0x68,
  0x5f, 0x4d, 0x4a, 0x68, 0x3c, 0x6e, 0x66, 0xf6,
];

// unique salt from the game exe
const HASH_SALT = [0x1a, 0x1f, 0x32, 0x2c];

// weirdo logic from the game to scramble the save file
export function scramble(input: Uint8Array) {
  const size = input.length;

  return input.map((byte, index) => {
    const keyIndex = ((size + index) * 7) % XOR_KEY.length;
    const key = XOR_KEY[keyIndex];

    return byte ^ (key * ((size - index) & 0xff));
  });
}

function fileHash(data: Uint8Array) {
  return md5(
    data.map((byte, index) => {
      const salt = HASH_SALT[index % HASH_SALT.length];

      if ((byte + salt) & 1) {
        return index % 7;
      } else {
        return byte;
      }
    }),
  );
}

function sameBytes(a: Uint8Array, b: Uint8Array) {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

function viewOf(data: Uint8Array): DataView {
  return new DataView(data.buffer, data.byteOffset, data.byteLength);
}

function uint32(value: number): Uint8Array {
  const bytes = new Uint8Array(4);
  viewOf(bytes).setUint32(0, value, true);
  return bytes;
}

type HashFunction = (body: Uint8Array) => Uint8Array;

// a section's hash skips its version, the file's hash doesn't
export const sectionHash: HashFunction = (body) =>
  md5(body.subarray(VERSION_BYTE_LENGTH));

/** Adds the version and hash around some data. */
export function wrap(data: Uint8Array, hash: HashFunction) {
  const body = concatBytes(uint32(VERSION), data);

  return concatBytes(body, hash(body));
}

/** Checks the version and hash, and returns the data between them. */
export function unwrap(wrapped: Uint8Array, hash: HashFunction) {
  const body = wrapped.subarray(0, -HASH_SIZE);

  if (
    body.length < VERSION_BYTE_LENGTH ||
    viewOf(body).getUint32(0, true) !== VERSION
  ) {
    throw new SaveError("This isn't a supported PAYDAY 2 save file.");
  }

  if (!sameBytes(hash(body), wrapped.subarray(-HASH_SIZE))) {
    throw new SaveError("This save file is damaged: a checksum is wrong.");
  }

  return body.subarray(VERSION_BYTE_LENGTH);
}

// Splits raw save file into readable sections
export function readContainer(file: Uint8Array) {
  const data = unwrap(scramble(file), fileHash);
  const view = viewOf(data);

  const sections = [];

  let position = 0;
  for (let i = 0; i < SECTION_COUNT; i++) {
    // first 4 bytes are the length of the section
    const length = view.getUint32(position, true);
    position += 4;

    const end = position + length;

    if (end > data.length) {
      throw new SaveError(`Section parse error ${i}`);
    }

    sections.push(data.subarray(position, end));
    position = end;
  }

  if (position !== data.length) {
    throw new SaveError("This save file has unexpected extra data.");
  }

  return sections;
}

// opposite of readContainer
// converts parsed sections into scrambled bits with trailing hash
export function writeContainer(sections: Uint8Array[]) {
  const withSizes = sections.flatMap((section) => [
    uint32(section.length),
    section,
  ]);

  return scramble(wrap(concatBytes(...withSizes), fileHash));
}
