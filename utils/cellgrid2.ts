import { CellDef } from "./helpers";

const border4 = { top: 2, left: 2, right: 2, color: "#000" };
const borderBox = { top: 2, left: 2, right: 2, bottom: 2, color: "#000" };

/* ───────────────── ENTRY ───────────────── */

const ENTRY: CellDef[] = [{ r: 2, c: 3, value: "", editable: true, vc: 0.5 }];

/* ─────────────── NUMBER GRID ────────────── */

const NUMBER_GRID: CellDef[] = (() => {
  const cells: CellDef[] = [];
  let n = 0;

  for (let r = 3; r <= 15; r++) {
    for (let c = 5; c <= 7; c++) {
      if (r === 3 && c !== 5) continue;

      cells.push({
        r,
        c,
        value: String(n++),
        borders: border4,
        ...(r === 3 && c === 5 ? { w: 3 } : {}),
      });
    }
  }

  return cells;
})();

/* ─────────────── SHIFTING LIST ───────────── */

const LIST_COLUMN: CellDef[] = Array.from({ length: 13 }, (_, i) => ({
  r: 3 + i,
  c: 1,
  value: "",
  w: 1.2,
  borders: border4,
  vc: 1,
}));

/* ─────────────── HIDDEN FILLERS ──────────── */

const HIDDEN_FILLERS: CellDef[] = Array.from({ length: 13 }, (_, i) => ({
  r: 3 + i,
  c: 2,
  hidden: true,
}));

/* ───────────── RED / BLUE ROWS ───────────── */

const RED_ROW: CellDef[] = [1, 3, 5, 7].map((c, i) => ({
  r: 19,
  c,
  value: "",
  editable: true,
  borders: borderBox,
  vr: -1.5,
  vc: 1.2 + -i * 0.5, // 👈 pull cells closer together
}));

const BLUE_ROW: CellDef[] = [1, 3, 5, 7].map((c, i) => ({
  r: 21,
  c,
  value: "",
  editable: true,
  borders: borderBox,
  vc: 1.2 + -i * 0.5,
  vr: -1.5
}));

/* ───────────────── EXPORT ───────────────── */

export const init: CellDef[] = [...ENTRY, ...NUMBER_GRID, ...LIST_COLUMN, ...HIDDEN_FILLERS, ...RED_ROW, ...BLUE_ROW];
