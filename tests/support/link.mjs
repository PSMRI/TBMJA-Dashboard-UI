// Deterministic stand-in for next/link in server-rendered UI tests: a plain anchor.
import { createElement } from "react";

export default function Link({ href, children, ...rest }) {
  return createElement("a", { href, ...rest }, children);
}
