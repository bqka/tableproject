import React, { useState } from "react";
import { View, Text, TextInput, Pressable, Dimensions, ViewStyle, TextStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useSharedValue, useAnimatedStyle } from "react-native-reanimated";

import { init } from "@/utils/cellgrid2";
import { CellKey, handleCellSubmit, MAX_ROW, START_ROW, TARGET_COL, Values } from "@/utils/cellActions";

const CELL_WIDTH = 80;
const CELL_HEIGHT = 40;
const OFFSET_X = 0;
const OFFSET_Y = 0;

const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 1500;

export default function PlainCanvasScreen() {
  /* ===== VALUES ===== */

  const [blackCells, setBlackCells] = useState<Set<CellKey>>(() => new Set());
  const [redCells, setRedCells] = useState<Set<CellKey>>(() => new Set());
  const [blueCells, setBlueCells] = useState<Set<CellKey>>(() => new Set());

  const buildInitialValues = () => {
    setBlackCells(new Set());
    setRedCells(new Set());
    setBlueCells(new Set());
    return Object.fromEntries(init.map((c) => [`${c.r}:${c.c}`, c.value ?? ""]));
  };

  const [values, setValues] = useState<Record<string, string>>(buildInitialValues);

  const map = Object.fromEntries(init.filter((c) => c.value != "").map((c) => [String(c.value), `${c.r}:${c.c}`]));

  const redRow = new Set<CellKey>(init.filter((c) => c.r === 19).map((c) => `${c.r}:${c.c}` as CellKey));

  const blueRow = new Set<CellKey>(init.filter((c) => c.r === 21).map((c) => `${c.r}:${c.c}` as CellKey));

  const sourceToTarget = React.useRef<Record<CellKey, CellKey>>({});

  const handleValueChange = (key: CellKey, nextValue: string) => {
    setValues((v) => ({
      ...v,
      [key]: nextValue,
    }));
  };

  function computeBlackCells(values: Values): Set<CellKey> {
    const blacks = new Set<CellKey>();

    let count = 0;

    for (let r = START_ROW; r < MAX_ROW; r++) {
      const sourceKey: CellKey = `${r}:${TARGET_COL}`;
      const value = values[sourceKey];

      if (!value) continue;

      const targetKey = map[value] as CellKey | undefined;
      if (!targetKey) continue;

      blacks.add(targetKey);
      count++;

      if (count >= 9) break;
    }

    return blacks;
  }

  const ENTRY: CellKey = "2:3";

  const handleSubmitEditing = (key: CellKey) => {
    setValues((v) => {
      const value = v[key];
      if (!value) return v;

      const targetKey = map[value] as CellKey | undefined;
      if (!targetKey) return v;

      const isEntry = key === ENTRY;

      // ✅ ENTRY: if already colored → do nothing
      if (redCells.has(targetKey) || blueCells.has(targetKey) || blackCells.has(targetKey)) {
        return v;
      }

      // ✅ red / blue logic ONLY for those rows
      if (!isEntry) {
        if (redRow.has(key)) {
          setRedCells((prev) => {
            if (prev.has(targetKey)) return prev;
            const next = new Set(prev);
            next.add(targetKey);
            return next;
          });
        } else if (blueRow.has(key)) {
          setBlueCells((prev) => {
            if (prev.has(targetKey)) return prev;
            const next = new Set(prev);
            next.add(targetKey);
            return next;
          });
        }
      }

      sourceToTarget.current[key] = targetKey;

      // ✅ ENTRY-only shifting
      const patch = isEntry ? handleCellSubmit(key, v) : null;

      const nextValues = {
        ...v,
        ...(patch ?? {}),
        ...(isEntry ? { [key]: "" } : {}),
      };

      if (isEntry) {
        setBlackCells(computeBlackCells(nextValues));
      }

      return nextValues;
    });
  };

  /* ===== TRANSFORMS ===== */
  const viewportW = useSharedValue(0);
  const viewportH = useSharedValue(0);
  const minScale = useSharedValue(1);

  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const scale = useSharedValue(1);

  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const startScale = useSharedValue(1);

  const containerX = useSharedValue(0);
  const containerY = useSharedValue(0);

  const clampTranslate = (x: number, y: number, scale: number) => {
    "worklet";

    const scaledW = CANVAS_WIDTH * scale;
    const scaledH = CANVAS_HEIGHT * scale;

    const minX = Math.min(0, viewportW.value - scaledW);
    const minY = Math.min(0, viewportH.value - scaledH);

    const clampedX = Math.min(0, Math.max(minX, x));
    const clampedY = Math.min(0, Math.max(minY, y));

    return { x: clampedX, y: clampedY };
  };
  /* ===== PAN ===== */
  const canPan = (scale: number) => {
    "worklet";
    return CANVAS_WIDTH * scale > viewportW.value || CANVAS_HEIGHT * scale > viewportH.value;
  };

  const pan = Gesture.Pan()
    .onBegin(() => {
      startX.value = tx.value;
      startY.value = ty.value;
    })
    .onUpdate((e) => {
      if (!canPan(scale.value)) return;

      const nextX = startX.value + e.translationX;
      const nextY = startY.value + e.translationY;

      const clamped = clampTranslate(nextX, nextY, scale.value);

      tx.value = clamped.x;
      ty.value = clamped.y;
    });

  /* ===== PINCH ===== */
  const pinch = Gesture.Pinch()
    .onBegin(() => {
      startScale.value = scale.value;
    })
    .onUpdate((e) => {
      const nextScale = Math.min(3, Math.max(minScale.value, startScale.value * e.scale));

      const focalX = e.focalX - containerX.value;
      const focalY = e.focalY - containerY.value;

      const dx = focalX - tx.value;
      const dy = focalY - ty.value;

      const factor = nextScale / scale.value;

      const nextX = focalX - dx * factor;
      const nextY = focalY - dy * factor;

      const clamped = clampTranslate(nextX, nextY, nextScale);

      scale.value = nextScale;
      tx.value = clamped.x;
      ty.value = clamped.y;
    })
    .onEnd(() => {
      startX.value = tx.value;
      startY.value = ty.value;
    });

  const gesture = Gesture.Simultaneous(pinch, pan);

  /* ===== STYLE ===== */
  const canvasStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    // borderWidth: 2, borderColor: "red",
  }));

  const containerRef = React.useRef<View>(null);
  const didInit = useSharedValue(false);

  /* ===== RENDER ===== */
  return (
    <View style={{ flex: 1, backgroundColor: "#f0f0f0" }}>
      <GestureDetector gesture={gesture}>
        <View
          ref={containerRef}
          style={{ flex: 1, overflow: "hidden" }}
          onLayout={() => {
            containerRef.current?.measureInWindow((x, y, width, height) => {
              containerX.value = x;
              containerY.value = y;

              viewportW.value = width;
              viewportH.value = height;

              minScale.value = Math.max(width / CANVAS_WIDTH, height / CANVAS_HEIGHT);

              if (!didInit.value) {
                didInit.value = true;
                scale.value = minScale.value;
                tx.value = (width - CANVAS_WIDTH * scale.value) / 2;
                ty.value = (height - CANVAS_HEIGHT * scale.value) / 2;
              }
            });
          }}
        >
          <Animated.View style={[canvasStyle]}>
            {init.map((cell) => {
              if (cell.hidden) return null;

              const key = `${cell.r}:${cell.c}` as CellKey;

              const visualC = cell.c + (cell.vc ?? 0);
              const visualR = cell.r + (cell.vr ?? 0);

              const x = OFFSET_X + visualC * CELL_WIDTH;
              const y = OFFSET_Y + visualR * CELL_HEIGHT;

              const width = (cell.w ?? 1) * CELL_WIDTH;
              const height = (cell.h ?? 1) * CELL_HEIGHT;
              const isEditable = cell.editable === true;

              let backgroundColor = "#fff";

              if (blackCells.has(key)) backgroundColor = "#000";
              else if (redCells.has(key)) backgroundColor = "red";
              else if (blueCells.has(key)) backgroundColor = "blue";

              const boxStyle: ViewStyle = {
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

              const inputTextStyle: TextStyle = {
                textAlign: "center",
                width: "100%",
                height: "100%",
              };

              if (!isEditable) {
                return (
                  <View key={key} style={boxStyle} pointerEvents="none">
                    <Text>{values[key]}</Text>
                  </View>
                );
              }

              return (
                <View key={key} style={boxStyle}>
                  <TextInput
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
                    style={inputTextStyle}
                  />
                </View>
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
          <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>Clear</Text>
        </Pressable>
      </View>
    </View>
  );
}
