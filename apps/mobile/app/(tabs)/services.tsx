import { ScrollView, Text, View, StyleSheet } from "react-native";
import ServiceTile from "../../src/components/ServiceTile";
import { C } from "../../src/theme/colors";

const items = [["📱","Airtime"],["🌐","Data"],["💡","Electricity"],["📺","Cable TV"],["🎓","Education"],["🎮","Betting"],["☎️","Virtual Numbers"],["📡","Broadband"],["🚀","SMM"]];

export default function Services() {
  return <ScrollView style={s.page} contentContainerStyle={s.body}>
    <Text style={s.title}>All Services</Text>
    <Text style={s.sub}>Choose a service to continue.</Text>
    <View style={s.grid}>{items.map(([icon,title]) => <ServiceTile key={title} icon={icon} title={title} />)}</View>
  </ScrollView>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  body: { padding: 20 },
  title: { color: C.white, fontSize: 25, fontWeight: "800" },
  sub: { color: C.muted, marginVertical: 10, marginBottom: 22 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }
});
