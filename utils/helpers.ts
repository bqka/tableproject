type Borders = {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  color?: string;
};

export type Cell = {
  value: string;
  hidden?: boolean;
  colSpan?: number;
  rowSpan?: number;
  borders?: Borders;
  editable?: boolean;
  vr?: number;
  vc?: number;
};

export type CellDef = {
  r: number;
  c: number;

  value?: string;
  editable?: boolean;
  hidden?: boolean;

  // layout
  w?: number;   // cell width (in columns)
  h?: number;   // optional, future-proof
  vr?: number;
  vc?: number;

  borders?: {
    top?: number;
    left?: number;
    right?: number;
    bottom?: number;
    color?: string;
  };
};

// export function createCellsFromDefs(defs: CellDef[]): Record<string, Cell> {
//   const map: Record<string, Cell> = {};
//   for (const d of defs) {
//     map[`${d.r}:${d.c}`] = {
//       value: d.value,
//       hidden: d.hidden,
//       colSpan: d.colSpan,
//       rowSpan: d.rowSpan,
//       borders: d.borders,
//     };
//   }
//   return map;
// }