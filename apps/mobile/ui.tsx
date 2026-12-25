import * as Haptics from "expo-haptics";
import * as SecureStore from "expo-secure-store";
import { getLocales } from "expo-localization";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
  type GlassViewProps,
} from "expo-glass-effect";
import { useState, type ReactNode } from "react";
import {
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  type GestureResponderEvent,
  type PressableProps,
  type PressableStateCallbackType,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Svg, { Path, Polyline } from "react-native-svg";
import {
  clockFormat,
  languages,
  pickLanguage,
  translator,
  type Language,
} from "@trackio/core/i18n";
import { colors, type palettes, type } from "@trackio/core/theme";

export const chosen: Language | "auto" =
  languages.find((l) => l === SecureStore.getItem("language")) ?? "auto";

export const language = pickLanguage(
  chosen === "auto" ? getLocales().map((locale) => locale.languageTag) : [chosen],
);

export const t = translator(language);

export const hhmm = clockFormat(language);

export const haptic = (kind: "tap" | "select" | "success" = "tap") => {
  const run =
    kind === "success"
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : kind === "select"
        ? Haptics.selectionAsync()
        : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  void run.catch(() => {});
};

export const font = (name: keyof typeof type): TextStyle => ({
  fontSize: type[name][0],
  lineHeight: type[name][1],
});

export type Palette = (typeof palettes)["light"] & { accent: string; scheme: "light" | "dark" };

const liquid = Platform.OS === "ios" && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

export const Tap = ({ style, ...props }: PressableProps & { style?: StyleProp<ViewStyle> }) => (
  <Pressable {...props} style={({ pressed }) => [style, pressed && { opacity: 0.55 }]} />
);

const squeeze = ({ pressed }: PressableStateCallbackType) =>
  !liquid && pressed && { transform: [{ scale: 0.94 }] };

export function Segmented<T>({
  options,
  value,
  label,
  onPick,
  c,
  cols = Math.min(options.length, 4),
  name,
}: {
  options: readonly T[];
  value: T | undefined;
  label: (option: T) => string;
  onPick: (option: T) => void;
  c: Palette;
  cols?: number;
  name?: string;
}) {
  const rows = Array.from({ length: Math.ceil(options.length / cols) }, (_, r) =>
    Array.from({ length: cols }, (_c, j) => r * cols + j),
  );
  return (
    <View
      accessibilityLabel={name}
      style={{
        borderRadius: cols < options.length ? 24 : 999,
        backgroundColor: c.surface,
        padding: 4,
      }}
    >
      {rows.map((row) => (
        <View key={row[0]} style={{ flexDirection: "row" }}>
          {row.map((i) => {
            if (i >= options.length) return <View key={i} style={{ flex: 1 }} />;
            const option = options[i];
            const selected = value === option;
            return (
              <Tap
                key={i}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  haptic("select");
                  onPick(option);
                }}
                style={{
                  flex: 1,
                  minHeight: 44,
                  justifyContent: "center",
                  paddingHorizontal: cols === 1 ? 16 : 4,
                  paddingVertical: 8,
                  borderRadius: 999,
                  backgroundColor: selected ? c.bg : undefined,
                }}
              >
                <Text
                  style={[
                    font("body"),
                    { textAlign: cols === 1 ? "left" : "center" },
                    selected ? { color: c.ink, fontWeight: "600" } : { color: c.dim },
                  ]}
                >
                  {label(option)}
                </Text>
              </Tap>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export const fieldStyle = (c: Palette) => [
  {
    fontSize: type.body[0],
    minHeight: type.body[1] + 24,
    color: c.ink,
    borderRadius: 12,
    backgroundColor: c.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
];

export const Row = ({
  onPress,
  c,
  children,
}: {
  onPress?: (() => void) | undefined;
  c: Palette;
  children: ReactNode;
}) => (
  <Tap
    onPress={onPress}
    disabled={!onPress}
    style={{
      flexDirection: "row",
      alignItems: "baseline",
      gap: 12,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderColor: c.line,
    }}
  >
    {children}
  </Tap>
);

const buttons = {
  primary: (c: Palette) => [c.ink, c.bg],
  secondary: (c: Palette) => [undefined, c.ink],
  remove: () => [undefined, colors.danger],
  danger: () => [colors.danger, "#ffffff"],
};

export const Button = ({
  label,
  c,
  kind = "primary",
  disabled,
  style,
  onPress,
}: {
  label: string;
  c: Palette;
  kind?: keyof typeof buttons;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress: (event: GestureResponderEvent) => void;
}) => {
  const [tint, color] = buttons[kind](c);
  return (
    <Tap
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          alignSelf: "flex-start",
          borderRadius: 999,
          paddingHorizontal: 24,
          paddingVertical: 12,
          backgroundColor: tint ?? c.surface,
        },
        style,
      ]}
    >
      <Text style={[font("body"), { fontWeight: "600", color, opacity: disabled ? 0.5 : 1 }]}>
        {label}
      </Text>
    </Tap>
  );
};

export const Chip = ({
  label,
  pressed,
  disabled,
  c,
  onPress,
}: {
  label: string;
  pressed: boolean;
  disabled?: boolean;
  c: Palette;
  onPress: () => void;
}) => (
  <Tap
    accessibilityRole="switch"
    accessibilityState={{ checked: pressed, disabled }}
    disabled={disabled}
    onPress={onPress}
    style={{
      minHeight: 44,
      justifyContent: "center",
      borderRadius: 999,
      paddingHorizontal: 16,
      backgroundColor: pressed ? c.accent : c.surface,
      opacity: disabled ? 0.45 : 1,
    }}
  >
    <Text style={[font("body"), pressed ? { color: "#fff", fontWeight: "600" } : { color: c.ink }]}>
      {label}
    </Text>
  </Tap>
);

export function TextField({
  label,
  placeholder,
  time,
  value,
  parse,
  c,
  onChange,
  onBlur,
}: {
  label: string;
  placeholder?: string;
  time?: boolean;
  value: string | undefined;
  parse: (text: string) => string | undefined;
  c: Palette;
  onChange: (value: string | undefined) => void;
  onBlur?: () => void;
}) {
  const [text, setText] = useState((time ? hhmm(value) : value) ?? "");
  const invalid = !!text.trim() && !parse(text);
  return (
    <View style={{ flexBasis: "45%", flexGrow: 1, gap: 4 }}>
      <Text style={[font("caption"), { color: c.dim }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={c.dim}
        keyboardType={time ? "numbers-and-punctuation" : undefined}
        value={text}
        onChangeText={(next) => {
          setText(next);
          const parsed = next.trim() ? parse(next) : undefined;
          if (parsed || !next.trim()) onChange(parsed);
        }}
        {...(onBlur ? { onBlur } : {})}
        style={[fieldStyle(c), { color: invalid ? colors.danger : c.ink }]}
      />
    </View>
  );
}

export const GlassTap = ({
  c,
  tint,
  outer,
  style,
  children,
  ...props
}: Omit<PressableProps, "style"> & {
  c: Palette;
  tint?: string;
  outer?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) => (
  <Pressable accessibilityRole="button" {...props} style={(state) => [squeeze(state), outer]}>
    <Glass c={c} isInteractive tintColor={tint} style={style}>
      {children}
    </Glass>
  </Pressable>
);

export const Round = ({
  label,
  c,
  onPress,
  children,
}: {
  label: string;
  c: Palette;
  onPress: () => void;
  children: ReactNode;
}) => (
  <GlassTap
    accessibilityLabel={label}
    onPress={onPress}
    c={c}
    style={{
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    {children}
  </GlassTap>
);

export const Prominent = ({
  label,
  c,
  onPress,
}: {
  label: string;
  c: Palette;
  onPress: () => void;
}) => (
  <GlassTap
    onPress={onPress}
    c={c}
    tint={c.accent}
    style={{
      minHeight: 48,
      borderRadius: 24,
      paddingHorizontal: 24,
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <Text numberOfLines={1} style={[font("body"), { color: "#ffffff", fontWeight: "600" }]}>
      {label}
    </Text>
  </GlassTap>
);

export const Glass = ({
  c,
  solid = c.surface,
  style,
  ...props
}: GlassViewProps & { c: Palette; solid?: string }) =>
  liquid ? (
    <GlassView {...props} colorScheme={c.scheme} style={style} />
  ) : (
    <View {...props} style={[{ backgroundColor: props.tintColor ?? solid }, style]} />
  );

export const Line = ({ points, color }: { points: { x: number; y: number }[]; color: string }) => (
  <Svg
    viewBox="0 0 1 1"
    preserveAspectRatio="none"
    style={{ position: "absolute", width: "100%", height: "100%" }}
  >
    <Polyline
      points={points.map((p) => `${p.x},${1 - p.y}`).join(" ")}
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
    />
  </Svg>
);

export const Icon = ({ d, c, size = 20 }: { d: string; c: string; size?: number }) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={c}
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Path d={d} />
  </Svg>
);
