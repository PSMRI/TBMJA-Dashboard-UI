/**
 * Reads a JSON response without losing digits from long IDs.
 * A JSON number above 2^53 is rounded when parsed (105100000000031582 becomes 105100000000031580), which would
 * open the wrong record. Long "id" values are quoted first so they stay exact text. The API should send such
 * IDs as strings; until it does, this keeps them correct.
 */
export async function jsonWithExactIds(response: Response): Promise<unknown> {
  const text = await response.text();
  return text ? JSON.parse(text.replace(/("id"\s*:\s*)(\d{16,})(?=\s*[,}\]])/g, '$1"$2"')) : null;
}
