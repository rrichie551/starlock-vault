import React, { useCallback, useRef, useState } from 'react';
import { Platform, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { addDot, GRID } from '../core';
import { colors } from '../ui/theme';

type Tone = 'normal' | 'error' | 'success';

export function dotCenter(dot: number, size: number, grid = GRID) {
  const cell = size / grid;
  return { x: (dot % grid) * cell + cell / 2, y: Math.floor(dot / grid) * cell + cell / 2 };
}

/** Which dot (if any) is under a point, using a generous touch radius. */
export function hitDot(x: number, y: number, size: number, grid = GRID): number | null {
  const cell = size / grid;
  const c = Math.floor(x / cell);
  const r = Math.floor(y / cell);
  if (c < 0 || r < 0 || c >= grid || r >= grid) return null;
  const dot = r * grid + c;
  const p = dotCenter(dot, size, grid);
  return Math.hypot(p.x - x, p.y - y) <= cell * 0.4 ? dot : null;
}

function tick() {
  if (Platform.OS === 'web') return;
  Haptics.selectionAsync().catch(() => undefined);
}

export function PatternPad({
  size, onComplete, disabled, tone = 'normal', testID,
}: { size: number; onComplete: (path: number[]) => void; disabled?: boolean; tone?: Tone; testID?: string }) {
  const [path, setPath] = useState<number[]>([]);
  const [finger, setFinger] = useState<{ x: number; y: number } | null>(null);
  const pathRef = useRef<number[]>([]);
  const layout = useRef(size);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onLayout = (e: LayoutChangeEvent) => {
    layout.current = e.nativeEvent.layout.width || size;
  };

  const track = useCallback((e: GestureResponderEvent) => {
    const { locationX: x, locationY: y } = e.nativeEvent;
    const s = layout.current;
    const dot = hitDot(x, y, s);
    if (dot !== null) {
      const next = addDot(pathRef.current, dot);
      if (next !== pathRef.current && next.length !== pathRef.current.length) {
        pathRef.current = next;
        setPath(next);
        tick();
      }
    }
    setFinger({ x, y });
  }, []);

  const end = useCallback(() => {
    const p = pathRef.current;
    setFinger(null);
    if (p.length) onComplete(p);
    if (clearTimer.current) clearTimeout(clearTimer.current);
    clearTimer.current = setTimeout(() => {
      clearTimer.current = null;
      pathRef.current = [];
      setPath([]);
    }, 250);
  }, [onComplete]);

  const lineColor = tone === 'error' ? colors.danger : tone === 'success' ? colors.success : colors.accent;
  const last = path.length ? dotCenter(path[path.length - 1], size) : null;

  return (
    <View
      testID={testID}
      accessibilityHint="Pattern grid. Draw a line through at least four dots."
      onLayout={onLayout}
      pointerEvents={disabled ? 'none' : 'box-only'}
      style={{ width: size, height: size, alignSelf: 'center' }}
      onStartShouldSetResponder={() => !disabled}
      onMoveShouldSetResponder={() => !disabled}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        if (clearTimer.current) clearTimeout(clearTimer.current);
        clearTimer.current = null;
        pathRef.current = [];
        setPath([]);
        track(e);
      }}
      onResponderMove={track}
      onResponderRelease={end}
      onResponderTerminate={end}
    >
      <Svg width={size} height={size}>
        {path.slice(1).map((d, i) => {
          const a = dotCenter(path[i], size);
          const b = dotCenter(d, size);
          return <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={lineColor} strokeWidth={Math.max(2, size / 140)} strokeLinecap="round" opacity={0.85} />;
        })}
        {last && finger ? (
          <Line x1={last.x} y1={last.y} x2={finger.x} y2={finger.y} stroke={lineColor} strokeWidth={Math.max(1.5, size / 180)} strokeLinecap="round" opacity={0.35} />
        ) : null}
        {Array.from({ length: GRID * GRID }, (_, d) => {
          const c = dotCenter(d, size);
          const on = path.includes(d);
          return (
            <React.Fragment key={d}>
              {on ? <Circle cx={c.x} cy={c.y} r={size / 20} fill={lineColor} opacity={0.1} /> : null}
              <Circle cx={c.x} cy={c.y} r={on ? size / 52 : size / 90} fill={on ? lineColor : colors.muted} opacity={on ? 1 : 0.55} />
            </React.Fragment>
          );
        })}
      </Svg>
      {/* Invisible markers at each dot so UI tests can find and drag between dots. */}
      {Array.from({ length: GRID * GRID }, (_, d) => {
        const c = dotCenter(d, size);
        return <View key={`m${d}`} testID={`dot-${d}`} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: c.x - 6, top: c.y - 6, width: 12, height: 12 }} />;
      })}
    </View>
  );
}
