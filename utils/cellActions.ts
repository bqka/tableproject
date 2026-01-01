export type CellKey = `${number}:${number}`;
export type Values = Record<CellKey, string>;

export const SOURCE_KEY: CellKey = "2:3";
export const TARGET_COL = 1;
export const START_ROW = 3;
export const MAX_ROW = 16;

export function handleCellSubmit(
  key: CellKey,
  values: Values
): Partial<Values> | null {
  if (key !== SOURCE_KEY) return null;

  const value = values[key];
  if (!value) return null;

  const patch: Partial<Values> = {};

  for (let r = MAX_ROW - 1; r >= START_ROW; r--) {
    const fromKey: CellKey = `${r - 1}:${TARGET_COL}`;
    const toKey: CellKey = `${r}:${TARGET_COL}`;

    if (values[fromKey]) {
      patch[toKey] = values[fromKey];
    }
  }

  const topKey: CellKey = `${START_ROW}:${TARGET_COL}`;
  patch[topKey] = value;

  return patch;
}