import { StatusBar } from "expo-status-bar";
import { useState, useSyncExternalStore } from "react";
import { Pressable, StyleSheet, Text, View, useColorScheme } from "react-native";
import { getLocales } from "expo-localization";
import { dayOf, onDay, waterMl } from "@trackio/core/diary";
import { pickLanguage, translator } from "@trackio/core/i18n";
import { store } from "./store";

const t = translator(pickLanguage(getLocales().map((locale) => locale.languageTag)));

export default function App() {
  const docs = useSyncExternalStore(store.subscribe, store.docs);
  const dark = useColorScheme() === "dark";
  const color = dark ? "#f5f5f7" : "#1d1d1f";
  const [day] = useState(() => dayOf(new Date()));
  const today = onDay(docs, day);
  const last = today.at(-1);
  return (
    <View style={[styles.container, { backgroundColor: dark ? "#000000" : "#ffffff" }]}>
      <Text style={styles.dim}>{t("water.title")}</Text>
      <Text style={[styles.total, { color }]}>{waterMl(today)} ml</Text>
      <Text style={styles.dim}>{t("water.entries", { count: today.length })}</Text>
      <View style={styles.row}>
        <Pressable
          style={[styles.button, { backgroundColor: color }]}
          onPress={() => void store.put({ day, kind: "water", ml: 250 })}
        >
          <Text style={[styles.label, { color: dark ? "#000000" : "#ffffff" }]}>
            {t("water.add", { ml: 250 })}
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.button,
            { backgroundColor: dark ? "#232326" : "#f5f5f7", opacity: last ? 1 : 0.4 },
          ]}
          disabled={!last}
          onPress={() => last && void store.remove(last)}
        >
          <Text style={[styles.label, { color }]}>{t("water.undo")}</Text>
        </Pressable>
      </View>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  dim: { color: "#8c8c90", fontSize: 15 },
  total: { fontSize: 64, fontWeight: "600", fontVariant: ["tabular-nums"] },
  row: { flexDirection: "row", gap: 12, marginTop: 8 },
  button: { borderRadius: 999, paddingHorizontal: 24, paddingVertical: 12 },
  label: { fontSize: 17, fontWeight: "600" },
});
