import { View, Text, StyleSheet } from "react-native";
import { C } from "../../src/theme/colors";

export default function Activity() {
  return <View style={s.page}>
    <Text style={s.title}>Transactions</Text>
    <View style={s.empty}>
      <Text style={s.icon}>📄</Text>
      <Text style={s.text}>No transactions yet</Text>
      <Text style={s.sub}>Your completed transactions will appear here.</Text>
    </View>
  </View>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg, padding: 20 },
  title: { color: C.white, fontSize: 25, fontWeight: "800" },
  empty: { alignItems: "center", marginTop: 100 },
  icon: { fontSize: 40, marginBottom: 15 },
  text: { color: C.white, fontSize: 17, fontWeight: "700" },
  sub: { color: C.muted, marginTop: 8, textAlign: "center" }
});
