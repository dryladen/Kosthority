import type { Dispatch, SetStateAction } from "react";

// A list page opens an editor for the row you click. The page passes the editor component itself (a client
// component reference, which a server page may hand to <DataTable>) and the table owns when it is open.
export type EditorProps<T> = {
  data: T;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** The forms take a React state setter; adapt the editor's plain callback to that shape. */
export function asSetter(
  open: boolean,
  onOpenChange: (open: boolean) => void
): Dispatch<SetStateAction<boolean>> {
  return (value) => onOpenChange(typeof value === "function" ? value(open) : value);
}
