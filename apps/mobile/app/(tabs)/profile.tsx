import { View, Text, StyleSheet } from "react-native";
import { C } from "../../src/theme/colors";

export default function Profile() {
  return <View style={s.page}>
    <Text style={s.title}>My Profile</Text>
    <View style={s.avatar}><Text style={s.letter}>M</Text></View>
    <Text style={s.name}>MoscoPay User</Text>
    <Text style={s.sub}>Sign in to manage your account.</Text>
    {["Personal information","Security and PIN","Referrals","Notifications","Help and support","Settings"].map(x =>
      <View key={x} style={s.item}><Text style={s.itemText}>{x}</Text><Text style={s.arrow}>›</Text></View>
    )}
  </View>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg, padding: 20 },
  title: { color: C.white, fontSize: 25, fontWeight: "800", marginBottom: 25 },
  avatar: { alignSelf: "center", backgroundColor: C.blue, borderRadius: 40, padding: 20 },
  letter: { color: C.white, fontSize: 25, fontWeight: "800" },
  name: { color: C.white, fontSize: 19, fontWeight: "700", textAlign: "center", marginTop: 12 },
  sub: { color: C.muted, textAlign: "center", marginVertical: 8, marginBottom: 20 },
  item: { backgroundColor: C.card, padding: 17, borderRadius: 12, marginBottom: 9, flexDirection: "row", justifyContent: "space-between" },
  itemText: { color: C.white, fontWeight: "600" },
  arrow: { color: C.light, fontSize: 20 }
});
