import { View, Text, StyleSheet } from "react-native";
import { C } from "../../src/theme/colors";

export default function Wallet() {
  return <View style={s.page}>
    <Text style={s.title}>My Wallet</Text>
    <View style={s.card}>
      <Text style={s.muted}>Available balance</Text>
      <Text style={s.amount}>₦0.00</Text>
      <Text style={s.muted}>Wallet connection will be activated with Supabase.</Text>
    </View>
    <Text style={s.info}>Funding and withdrawals will be connected after the wallet backend is verified.</Text>
  </View>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg, padding: 20 },
  title: { color: C.white, fontSize: 25, fontWeight: "800", marginBottom: 25 },
  card: { backgroundColor: C.card2, padding: 22, borderRadius: 18 },
  muted: { color: C.muted, fontSize: 13 },
  amount: { color: C.white, fontSize: 34, fontWeight: "800", marginVertical: 15 },
  info: { color: C.muted, marginTop: 20, lineHeight: 22 }
});
