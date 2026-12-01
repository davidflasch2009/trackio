import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View, useColorScheme } from "react-native";
import { step } from "@trackio/core/count";

export default function App() {
  const [count, setCount] = useState(0);
  const color = useColorScheme() === "dark" ? "#f5f5f5" : "#171717";
  const background = useColorScheme() === "dark" ? "#0a0a0a" : "#ffffff";
  return (
    <View style={[styles.container, { backgroundColor: background }]}>
      <Text style={[styles.count, { color }]}>{count}</Text>
      <View style={styles.row}>
        {[-1, 1].map((by) => (
          <Pressable
            key={by}
            style={[styles.button, { borderColor: color }]}
            onPress={() => setCount((c) => step(c, by))}
          >
            <Text style={[styles.label, { color }]}>{by < 0 ? "−" : "+"}</Text>
          </Pressable>
        ))}
      </View>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 24 },
  count: { fontSize: 72, fontWeight: "600", fontVariant: ["tabular-nums"] },
  row: { flexDirection: "row", gap: 12 },
  button: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: 24 },
});
