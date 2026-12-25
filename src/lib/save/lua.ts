// The game data itself: one Lua table, stored as a tag byte followed by a value.
import { digestBytes, parseDigest } from './digest.ts'
import type { Digest } from './digest.ts'
import { SaveError } from './error.ts'

/** In Lua, 1 and "1" are different keys. A Map keeps them apart, a plain object wouldn't. */
export type SaveKey = string | number
export type SaveTable = Map<SaveKey, SaveValue>

/** Something we can't edit, written back unchanged: an engine object or unreadable text. */
export type RawValue = { type: 'raw'; kind: 'object' | 'text'; bytes: Uint8Array }

export type SaveValue = string | number | boolean | null | SaveTable | Digest | RawValue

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
} as const

/** The only engine object seen in saves: this type id, then an 8-byte hashed name. */
const IDSTRING_TYPE = 0xae055cea
const IDSTRING_SIZE = 12

// Strict, so text that wouldn't survive being decoded and encoded is kept as raw bytes.
const textDecoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
const textEncoder = new TextEncoder()

function parseString(bytes: Uint8Array): SaveValue {
  const digest = parseDigest(bytes)
  if (digest) return digest
  try {
    return textDecoder.decode(bytes)
  } catch {
    return { type: 'raw', kind: 'text', bytes }
  }
}

export function parseLua(data: Uint8Array): SaveTable {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  let position = 0

  /** Moves past `size` bytes and returns where they started. */
  function take(size: number): number {
    const start = position
    if (start + size > data.length) {
      throw new SaveError('The game data in this save ends unexpectedly.')
    }
    position += size
    return start
  }

  function readTable(): SaveTable {
    const count = view.getUint32(take(4), true)
    const table: SaveTable = new Map()
    for (let i = 0; i < count; i++) {
      const key = readValue()
      if ((typeof key !== 'string' && typeof key !== 'number') || table.has(key)) {
        throw new SaveError('This save contains a table with an unsupported key.')
      }
      table.set(key, readValue())
    }
    return table
  }

  function readValue(): SaveValue {
    const tagPosition = take(1)
    const tag = data[tagPosition]
    switch (tag) {
      case Tag.nil:
        return null
      case Tag.string: {
        const end = data.indexOf(0, position)
        if (end === -1) throw new SaveError('The game data in this save ends unexpectedly.')
        const bytes = data.subarray(position, end)
        position = end + 1
        return parseString(bytes)
      }
      case Tag.float:
        return view.getFloat32(take(4), true)
      case Tag.zero:
        return 0
      case Tag.int8:
        return view.getInt8(take(1))
      case Tag.int16:
        return view.getInt16(take(2), true)
      case Tag.bool:
        return data[take(1)] !== 0
      case Tag.table:
        return readTable()
      case Tag.object: {
        const start = take(IDSTRING_SIZE)
        if (view.getUint32(start, true) === IDSTRING_TYPE) {
          return { type: 'raw', kind: 'object', bytes: data.subarray(start, position) }
        }
      }
    }
    // Unknown values don't say how long they are, so we can't skip over them.
    throw new SaveError(
      `This save contains an unknown kind of value (tag ${tag} at byte ${tagPosition}).`,
    )
  }

  const root = readValue()
  if (!(root instanceof Map) || position !== data.length) {
    throw new SaveError('The game data in this save has an unexpected layout.')
  }
  return root
}

export function serializeLua(root: SaveTable): Uint8Array {
  let output = new Uint8Array(1 << 16)
  let view = new DataView(output.buffer)
  let position = 0

  /** Writes a tag, makes room for `size` bytes after it, and returns where they start. */
  function tagged(tag: number, size: number): number {
    const start = position
    position += 1 + size
    if (position > output.length) {
      const bigger = new Uint8Array(Math.max(position, output.length * 2))
      bigger.set(output)
      output = bigger
      view = new DataView(output.buffer)
    }
    output[start] = tag
    return start + 1
  }

  function writeNumber(input: number) {
    const value = Math.fround(input) // the game stores 32-bit floats at most
    if (value === 0) {
      tagged(Tag.zero, 0)
    } else if (Number.isInteger(value) && value >= -128 && value <= 127) {
      const at = tagged(Tag.int8, 1)
      view.setInt8(at, value)
    } else if (Number.isInteger(value) && value >= -32768 && value <= 32767) {
      const at = tagged(Tag.int16, 2)
      view.setInt16(at, value, true)
    } else {
      const at = tagged(Tag.float, 4)
      view.setFloat32(at, value, true)
    }
  }

  function writeString(bytes: Uint8Array) {
    // A zero byte marks the end of a string, so one inside would corrupt the file.
    if (bytes.includes(0)) throw new Error('Save text cannot contain a zero byte')
    const at = tagged(Tag.string, bytes.length + 1)
    output.set(bytes, at)
    output[position - 1] = 0
  }

  function writeTable(table: SaveTable) {
    const at = tagged(Tag.table, 4)
    view.setUint32(at, table.size, true)
    for (const [key, value] of table) {
      writeValue(key)
      writeValue(value)
    }
  }

  function writeValue(value: SaveValue) {
    if (value === null) {
      tagged(Tag.nil, 0)
    } else if (typeof value === 'string') {
      writeString(textEncoder.encode(value))
    } else if (typeof value === 'number') {
      writeNumber(value)
    } else if (typeof value === 'boolean') {
      const at = tagged(Tag.bool, 1)
      output[at] = value ? 1 : 0
    } else if (value instanceof Map) {
      writeTable(value)
    } else if (value.type === 'digest') {
      writeString(digestBytes(value))
    } else if (value.kind === 'text') {
      writeString(value.bytes)
    } else {
      const at = tagged(Tag.object, value.bytes.length)
      output.set(value.bytes, at)
    }
  }

  writeTable(root)
  return output.slice(0, position)
}
