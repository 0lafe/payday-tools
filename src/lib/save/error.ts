/** Thrown when a file is not a readable PAYDAY 2 save. The message is safe to show to the user. */
export class SaveError extends Error {
  override name = 'SaveError'
}
