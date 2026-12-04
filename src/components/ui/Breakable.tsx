import { Fragment } from "react";

/** An email address, shown in full: when it needs a second line it breaks after "@" or a dot. Its container needs `wrap-anywhere`. */
export function Breakable({ children }: { children: string }) {
  return children.split(/(?<=[@.])/).map((part, index) => <Fragment key={index}>{index > 0 && <wbr />}{part}</Fragment>);
}
