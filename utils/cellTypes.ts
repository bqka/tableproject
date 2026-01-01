// utils/cellTypes.ts

export type CellRole =
  | "grid"
  | "entry"
  | "list"
  | "red"
  | "blue";

export type CellLayout = {
  w?: number;      // width in cells
  h?: number;      // height in cells
  vr?: number;     // visual row offset (float)
  vc?: number;     // visual col offset (float)
};

export type CellDef = {
  id: string;      // stable identity (NOT r:c)
  r: number;       // logical row (int)
  c: number;       // logical col (int)
  role: CellRole;

  editable?: boolean;
  value?: string;
  hidden?: boolean;

  layout?: CellLayout;

  borders?: {
    top?: number;
    left?: number;
    right?: number;
    bottom?: number;
    color?: string;
  };
};