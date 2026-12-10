import { ScrollView, View, Text, StyleSheet } from "react-native";
import ServiceTile from "../../src/components/ServiceTile";
import { C } from "../../src/theme/colors";

const services = [["📱","Airtime"],["🌐","Data"],["💡","Electricity"],["📺","Cable TV"],["🎓","Education"],["🎮","Betting"],["☎️","Virtual Numbers"],["📡","Broadband"],["🚀","SMM"]];

export default function Home() {
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <View style={s.header}>
        <View><Text style={s.welcome}>Welcome to</Text><Text style={s.brand}>MoscoPay</Text></View>
        <Text style={s.avatar}>M</Text>
      </View>
      <View style={s.balance}>
        <Text style={s.muted}>Available wallet balance</Text>
        <Text style={s.amount}>₦0.00</Text>
        <Text style={s.note}>Your wallet balance</Text>
        <View style={s.actions}>
          <Text style={s.action}>＋  Fund wallet</Text>
          <Text style={s.action}>↗  Withdraw</Text>
        </View>
      </View>
      <Text style={s.heading}>Quick services</Text>
      <View style={s.grid}>
        {services.map(([icon,title]) => <ServiceTile key={title} icon={icon} title={title} />)}
      </View>
      <View style={s.promo}>
        <Text style={s.promoTitle}>Welcome to MoscoPay</Text>
        <Text style={s.muted}>Your everyday digital services, all in one place.</Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingBottom: 35 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  welcome: { color: C.muted, fontSize: 13 },
  brand: { color: C.white, fontSize: 25, fontWeight: "800" },
  avatar: { color: C.white, backgroundColor: C.blue, padding: 13, borderRadius: 30, fontWeight: "800" },
  balance: { backgroundColor: C.card2, borderRadius: 20, padding: 20, marginBottom: 26 },
  muted: { color: C.muted, fontSize: 13 },
  amount: { color: C.white, fontSize: 32, fontWeight: "800", marginVertical: 9 },
  note: { color: C.light, fontSize: 12 },
  actions: { flexDirection: "row", gap: 12, marginTop: 20 },
  action: { color: C.white, backgroundColor: C.blue, padding: 12, borderRadius: 10, overflow: "hidden", fontWeight: "700" },
  heading: { color: C.white, fontSize: 18, fontWeight: "800", marginBottom: 15 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  promo: { backgroundColor: C.card, padding: 18, borderRadius: 16, marginTop: 10 },
  promoTitle: { color: C.white, fontSize: 16, fontWeight: "700", marginBottom: 7 }
});
