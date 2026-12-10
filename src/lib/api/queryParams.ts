/** Transport-level query identity; programme rules belong in lib/programme. */
export type ApiQueryParams = Record<string, string>;
export interface ApiQueryContext {
  params: ApiQueryParams;
  /** Local cache partition, never an authorization claim sent to Java. */
  sessionKey: string;
}

