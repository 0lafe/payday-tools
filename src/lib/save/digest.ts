// Money, XP, level and similar numbers are stored as scrambled text.
// Every second byte is a character of the number; the ones between are filler.

const DIGITS = 6;
const NUMBER_TEXT = /^-?\d+(\.\d+)?(e[+-]\d+)?$/;

/** A scrambled number. `bytes` is how it was stored, so unedited ones stay identical. */
export type Digest = { type: "digest"; value: number; bytes: Uint8Array };

function filler(index: number): number {
  return (732 * index + 731) % 254;
}

/** Formats like C's "%g": 6 significant digits, e.g. 1234567 -> "1.23457e+06". */
function formatNumber(value: number): string {
  if (value === 0) return "0";
  const [mantissa, exponentText] = value.toExponential(DIGITS - 1).split("e");
  const exponent = Number(exponentText);
  if (exponent >= -4 && exponent < DIGITS) {
    return String(Number(value.toFixed(DIGITS - 1 - exponent)));
  }
  const sign = exponent < 0 ? "-" : "+";
  return `${Number(mantissa)}e${sign}${String(Math.abs(exponent)).padStart(2, "0")}`;
}

/** Reads a scrambled number, or returns undefined if the bytes aren't one. */
export function parseDigest(bytes: Uint8Array): Digest | undefined {
  if (bytes.length % 2 !== 0) return undefined;
  let text = "";
  for (let i = 0; i < bytes.length; i += 2) {
    if (bytes[i + 1] !== filler(i / 2)) return undefined;
    text += String.fromCharCode(254 - bytes[i]);
  }
  return NUMBER_TEXT.test(text)
    ? { type: "digest", value: Number(text), bytes }
    : undefined;
}

/** Scrambles a number. Only 6 significant digits are kept, so `value` may be rounded. */
export function createDigest(value: number): Digest {
  if (!Number.isFinite(value))
    throw new RangeError(`Cannot store ${value} in a save`);
  const text = formatNumber(value);
  const bytes = new Uint8Array(text.length * 2);
  for (let i = 0; i < text.length; i++) {
    bytes[i * 2] = 254 - text.charCodeAt(i);
    bytes[i * 2 + 1] = filler(i);
  }
  return { type: "digest", value: Number(text), bytes };
}

/** The bytes to store: the original ones, unless the value was changed. */
export function digestBytes({ value, bytes }: Digest): Uint8Array {
  return parseDigest(bytes)?.value === value
    ? bytes
    : createDigest(value).bytes;
}
