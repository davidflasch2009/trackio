import * as Haptics from "expo-haptics";
import { beats, frontAt, motionOf, reachOf, swing, type Box, type Size } from "@trackio/core/wave";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  Modal,
  StyleSheet,
  type GestureResponderEvent,
  type ViewInstance,
  type ViewProps,
} from "react-native";
import Svg, { Circle, Defs, Line, Path, RadialGradient, Rect, Stop } from "react-native-svg";

export const pressedBox = (event: GestureResponderEvent): Box => {
  const { pageX, pageY } = event.nativeEvent;
  return { x: pageX - 44, y: pageY - 22, w: 88, h: 44 };
};

export function useMotionFull() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => sub.remove();
  }, []);
  return !reduced;
}

const clock = new Animated.Value(0);

function transformOf({ at, pull, push }: ReturnType<typeof motionOf>) {
  const out = clock.interpolate({
    inputRange: [
      0,
      beats.hit,
      ...swing.steps.map((_, i) => at + (swing.lasts * i) / (swing.steps.length - 1)),
    ],
    outputRange: [0, pull, ...swing.steps],
    extrapolate: "clamp",
  });
  const from = (rest: number, to: number) =>
    out.interpolate({ inputRange: [0, 1], outputRange: [rest, to] });
  const turned = (to: number) =>
    out.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${to}deg`] });
  return [
    { perspective: 800 },
    { translateX: from(0, push.x) },
    { translateY: from(0, push.y) },
    { rotateX: turned(push.turnX) },
    { rotateY: turned(push.turnY) },
    { rotate: turned(push.turn) },
    { scale: from(1, push.scale) },
  ];
}

type Listener = (button: Box | null, screen: Size) => void;
const listeners = new Set<Listener>();

export function Loose({ inside = false, style, ...props }: ViewProps & { inside?: boolean }) {
  const ref = useRef<ViewInstance>(null);
  const [transform, setTransform] = useState<ReturnType<typeof transformOf> | null>(null);
  useEffect(() => {
    const give: Listener = (button, screen) => {
      if (!button || !ref.current) {
        setTransform(null);
        return;
      }
      ref.current.measureInWindow((x, y, w, h) => {
        const seen = w > 0 && y < screen.h && y + h > 0;
        setTransform(seen ? transformOf(motionOf({ x, y, w, h }, button, screen, inside)) : null);
      });
    };
    listeners.add(give);
    return () => {
      listeners.delete(give);
    };
  }, [inside]);
  return <Animated.View ref={ref} style={[style, transform && { transform }]} {...props} />;
}

const rays = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2 + ((i * 37) % 11) * 0.015;
  const start = 36 + ((i * 53) % 70);
  const width = 1.4 + ((i * 29) % 5) * 0.65;
  return { angle, start, width };
});

const sparks = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + 0.17;
  const speed = 0.62 + ((i * 41) % 10) * 0.045;
  const len = 14 + ((i * 19) % 18);
  return { angle, speed, len };
});

function boltPath(bx: number, by: number, screen: Size) {
  const sx = bx + screen.w * (bx < screen.w * 0.6 ? 0.2 : -0.2);
  const sy = by > screen.h * 0.3 ? -30 : screen.h + 30;
  const steps = 8;
  const pts: string[] = [`M ${sx.toFixed(1)} ${sy.toFixed(1)}`];
  for (let i = 1; i < steps; i++) {
    const f = i / steps;
    const jitter = (i % 2 === 0 ? 1 : -1) * (18 - Math.abs(f - 0.5) * 20);
    const px = sx + (bx - sx) * f + jitter;
    const py = sy + (by - sy) * f;
    pts.push(`L ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  pts.push(`L ${bx.toFixed(1)} ${by.toFixed(1)}`);
  return pts.join(" ");
}

export function WaveModal({ from, onCalm }: { from: Box | null; onCalm: () => void }) {
  const [t, setT] = useState(0);
  const calm = useEffectEvent(onCalm);
  const screen = Dimensions.get("window");

  useEffect(() => {
    if (!from) return undefined;
    const size = { w: screen.width, h: screen.height };
    for (const notify of listeners) notify(from, size);

    clock.setValue(0);
    const anim = Animated.timing(clock, {
      toValue: beats.end,
      duration: beats.end * 1000,
      useNativeDriver: true,
    });
    anim.start();

    const hitTimer = setTimeout(() => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    }, beats.hit * 1000);

    const calmTimer = setTimeout(() => {
      calm();
    }, beats.calm * 1000);

    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const elapsed = (Date.now() - start) / 1000;
      setT(Math.min(beats.end, elapsed));
      if (elapsed < beats.end) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      clearTimeout(hitTimer);
      clearTimeout(calmTimer);
      cancelAnimationFrame(frame);
      anim.stop();
      clock.setValue(0);
      for (const notify of listeners) notify(null, size);
    };
  }, [from, screen.height, screen.width]);

  if (!from) return null;

  const size = { w: screen.width, h: screen.height };
  const bx = from.x + from.w / 2;
  const by = from.y + from.h / 2;
  const reach = reachOf(from, size);
  const since = t - beats.hit;
  const drawn = since > 0 && since < 0.045;
  const boltAlpha = since > 0 ? Math.max(0, 1 - (since - 0.1) / 0.14) : 0;
  const waveAlpha = since > 0 ? Math.max(0, 1 - (since - 0.37) / 0.15) : 0;
  const ringR = since > 0 ? frontAt(t, reach) : 0;
  const chargeAlpha = since <= 0 ? Math.min(1, t / beats.hit) : 0;
  const bolt = boltPath(bx, by, size);

  return (
    <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="none">
      <Svg pointerEvents="none" width={size.w} height={size.h} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient
            id="waveGlow"
            cx={bx}
            cy={by}
            r={Math.max(40, ringR * 0.55)}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0%" stopColor="#e8f6ff" stopOpacity={0.95} />
            <Stop offset="35%" stopColor="#38bdf8" stopOpacity={0.45} />
            <Stop offset="100%" stopColor="#1d4ed8" stopOpacity={0} />
          </RadialGradient>
        </Defs>

        {chargeAlpha > 0 && (
          <Circle
            cx={bx}
            cy={by}
            r={16 + (1 - chargeAlpha) * 32}
            fill="none"
            stroke="#60a5fa"
            strokeWidth={2.5}
            opacity={chargeAlpha * 0.7}
          />
        )}

        {drawn && (
          <>
            <Rect x={0} y={0} width={size.w} height={size.h} fill="#ffffff" opacity={0.9} />
            {rays.map((ray) => (
              <Line
                key={ray.angle}
                x1={bx + Math.cos(ray.angle) * ray.start}
                y1={by + Math.sin(ray.angle) * ray.start}
                x2={bx + Math.cos(ray.angle) * reach * 1.1}
                y2={by + Math.sin(ray.angle) * reach * 1.1}
                stroke="#030d4d"
                strokeWidth={ray.width}
                opacity={0.85}
              />
            ))}
          </>
        )}

        {since > 0 && waveAlpha > 0 && (
          <>
            <Circle
              cx={bx}
              cy={by}
              r={Math.max(20, ringR * 0.55)}
              fill="url(#waveGlow)"
              opacity={waveAlpha * 0.7}
            />
            <Circle
              cx={bx}
              cy={by}
              r={ringR}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={14 * waveAlpha}
              opacity={waveAlpha * 0.55}
            />
            <Circle
              cx={bx}
              cy={by}
              r={ringR}
              fill="none"
              stroke="#ffffff"
              strokeWidth={4 * waveAlpha}
              opacity={waveAlpha * 0.95}
            />
            {sparks.map((s) => {
              const dist = ringR * s.speed;
              const x1 = bx + Math.cos(s.angle) * Math.max(0, dist - s.len);
              const y1 = by + Math.sin(s.angle) * Math.max(0, dist - s.len);
              const x2 = bx + Math.cos(s.angle) * dist;
              const y2 = by + Math.sin(s.angle) * dist;
              return (
                <Line
                  key={s.angle}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#e0f2fe"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  opacity={waveAlpha * 0.9}
                />
              );
            })}
          </>
        )}

        {boltAlpha > 0 && (
          <>
            <Path
              d={bolt}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={14}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={boltAlpha * 0.55}
            />
            <Path
              d={bolt}
              fill="none"
              stroke="#ffffff"
              strokeWidth={4}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={boltAlpha}
            />
          </>
        )}
      </Svg>
    </Modal>
  );
}
