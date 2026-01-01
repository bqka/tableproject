import React, { useState } from "react";
import { View, Text, TextInput, Pressable } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";

import { init } from "@/utils/cellgrid";
import { CellKey, handleCellSubmit } from "@/utils/cellActions";
import { initialCalculations } from "react-native-reanimated/lib/typescript/animation/spring";

const CELL_WIDTH = 80;
const CELL_HEIGHT = 40;
const OFFSET_X = 0;
const OFFSET_Y = 0;

const CANVAS_WIDTH = 1000;
const CANVAS_HEIGHT = 1000;

export default function PlainCanvasScreen() {
  /* ===== VALUES ===== */

  const [blackCells, setBlackCells] = useState<Set<CellKey>>(() => new Set());
  const [redCells, setRedCells] = useState<Set<CellKey>>(() => new Set());
  const [blueCells, setBlueCells] = useState<Set<CellKey>>(() => new Set());

  const [blackValues, setBlackValues] = useState<Set<string>>(() => new Set());

  const buildInitialValues = () => {
    setBlackCells(new Set());
    setRedCells(new Set());
    setBlueCells(new Set());
    return Object.fromEntries(
      init.map((c) => [`${c.r}:${c.c}`, c.value ?? ""])
    );
  };

  const [values, setValues] =
    useState<Record<string, string>>(buildInitialValues);

  const map = Object.fromEntries(
    init
      .filter((c) => c.value != "")
      .map((c) => [String(c.value), `${c.r}:${c.c}`])
  );

  const redRow = new Set<CellKey>(
    init.filter((c) => c.r === 19).map((c) => `${c.r}:${c.c}` as CellKey)
  );

  const blueRow = new Set<CellKey>(
    init.filter((c) => c.r === 21).map((c) => `${c.r}:${c.c}` as CellKey)
  );

  const ENTRY: CellKey = "2:3";
  const sourceToTarget = React.useRef<Record<CellKey, CellKey>>({});

  const handleValueChange = (key: CellKey, nextValue: string) => {
    setValues((v) => {
      const nextValues = { ...v, [key]: nextValue };

      const prevTarget = sourceToTarget.current[key];
      const nextTarget =
        nextValue === "" ? undefined : (map[nextValue] as CellKey | undefined);

      /* ─────────────────────────────
       1️⃣ REMOVE OLD TARGET IF VALUE CHANGED
    ───────────────────────────── */
      if (prevTarget && prevTarget !== nextTarget) {
        setRedCells((prev) => {
          if (!prev.has(prevTarget)) return prev;
          const next = new Set(prev);
          next.delete(prevTarget);
          return next;
        });

        setBlueCells((prev) => {
          if (!prev.has(prevTarget)) return prev;
          const next = new Set(prev);
          next.delete(prevTarget);
          return next;
        });

        delete sourceToTarget.current[key];
      }

      if (nextValue === "") {
        return nextValues;
      }

      if (!nextTarget) {
        return nextValues;
      }

      if (redRow.has(key)) {
        if (!blueCells.has(nextTarget) && !blackCells.has(nextTarget)) {
          sourceToTarget.current[key] = nextTarget;
          setRedCells((prev) => {
            const next = new Set(prev);
            next.add(nextTarget);
            return next;
          });
        }
      } else if (blueRow.has(key)) {
        if (!redCells.has(nextTarget) && !blackCells.has(nextTarget)) {
          sourceToTarget.current[key] = nextTarget;
          setBlueCells((prev) => {
            const next = new Set(prev);
            next.add(nextTarget);
            return next;
          });
        }
      }

      return nextValues;
    });
  };

  const handleSubmitEditing = (key: CellKey) => {
    setValues((v) => {
      const value = v[key];
      if (value === "") return v;

      const targetKey = map[value] as CellKey | undefined;
      if (!targetKey) return v;

      if (redCells.has(targetKey) || blueCells.has(targetKey)) {
        return v;
      }

      if (key === ENTRY) {
        sourceToTarget.current[key] = targetKey;

        setBlackCells((prev) => {
          if (prev.size >= 9) return prev;
          if (prev.has(targetKey)) return prev;
          const next = new Set(prev);
          next.add(targetKey);
          return next;
        });
      }

      const patch = handleCellSubmit(key, v);
      return patch ? { ...v, ...patch } : v;
    });
  };

  /* ===== TRANSFORMS ===== */
  const focalX = useSharedValue(0);
  const focalY = useSharedValue(0);

  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const scale = useSharedValue(1);

  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const startScale = useSharedValue(1);

  const isPinching = useSharedValue(false);

  /* ===== PAN ===== */
  const pan = Gesture.Pan()
    .enabled(!isPinching.value)
    .onBegin(() => {
      startX.value = tx.value;
      startY.value = ty.value;
    })
    .onUpdate((e) => {
      tx.value = startX.value + e.translationX;
      ty.value = startY.value + e.translationY;
    });

  /* ===== PINCH ===== */

  const pinch = Gesture.Pinch()
    .onBegin(() => {
      isPinching.value = true;
      startScale.value = scale.value;
    })
    .onUpdate((e) => {
      const nextScale = Math.min(3, Math.max(0.5, startScale.value * e.scale));

      const dx = e.focalX - tx.value;
      const dy = e.focalY - ty.value;

      const scaleFactor = nextScale / scale.value;

      tx.value = e.focalX - dx * scaleFactor;
      ty.value = e.focalY - dy * scaleFactor;

      scale.value = nextScale;
    })
    .onEnd(() => {
      isPinching.value = false;
    });
  const gesture = Gesture.Simultaneous(pan, pinch);

  /* ===== STYLE ===== */
  const canvasStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: scale.value },
    ],
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    borderWidth: 2,
    borderColor: "red",
  }));

  /* ===== RENDER ===== */
  return (
    <View style={{ flex: 1, backgroundColor: "#f0f0f0" }}>
      <GestureDetector gesture={gesture}>
        <View style={{ flex: 1, overflow: "hidden" }}>
          <Animated.View style={[canvasStyle]}>
            {init.map((cell) => {
              if (cell.hidden) return null;

              const key = `${cell.r}:${cell.c}` as CellKey;

              const x = OFFSET_X + cell.c * CELL_WIDTH;
              const y = OFFSET_Y + cell.r * CELL_HEIGHT;

              const width = (cell.colSpan ?? 1) * CELL_WIDTH;
              const height = (cell.rowSpan ?? 1) * CELL_HEIGHT;
              const isEditable = cell.editable === true;

              let backgroundColor = "#fff";

              if (blackCells.has(key)) backgroundColor = "#000";
              else if (redCells.has(key)) backgroundColor = "red";
              else if (blueCells.has(key)) backgroundColor = "blue";

              const boxStyle = {
                position: "absolute" as const,
                left: x,
                top: y,
                width,
                height,
                borderWidth: 1,
                borderColor: "#000",
                backgroundColor: backgroundColor,
                justifyContent: "center",
                alignItems: "center",
              };
              const commonStyle = [boxStyle, { textAlign: "center" as const }];

              if (!isEditable) {
                return (
                  <View key={key} style={boxStyle} pointerEvents="none">
                    <Text>{values[key]}</Text>
                  </View>
                );
              }

              return (
                <TextInput
                  key={key}
                  value={values[key]}
                  onChangeText={(t) => {
                    if (t !== "") {
                      if (!/^\d+$/.test(t)) return;
                      const n = Number(t);
                      if (n < 0 || n > 36) return;
                    }

                    handleValueChange(key, t);
                  }}
                  onSubmitEditing={() => handleSubmitEditing(key)}
                  returnKeyType="done"
                  blurOnSubmit={false}
                  style={commonStyle}
                />
              );
            })}
          </Animated.View>
        </View>
      </GestureDetector>
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
      >
        <Pressable
          onPress={() => setValues(buildInitialValues())}
          style={{
            position: "absolute",
            top: 24,
            right: 24,
            height: 48,
            width: 120,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#000",
            borderRadius: 10,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>
            Clear
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
