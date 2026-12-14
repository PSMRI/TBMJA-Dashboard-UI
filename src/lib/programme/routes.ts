/**
 * The beneficiary profile is one static page that takes the person's id from the address. A static export
 * cannot list every id in advance, so the id is a query value rather than a path segment.
 */
export const profileHref = (id: string) => `/beneficiaries/profile?id=${encodeURIComponent(id)}`;
