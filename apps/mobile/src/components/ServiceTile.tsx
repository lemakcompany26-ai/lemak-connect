import { Pressable, Text, StyleSheet } from "react-native";
import { C } from "../theme/colors";

type Props = { icon: string; title: string; onPress?: () => void };

export default function ServiceTile({ icon, title, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={s.box}>
      <Text style={s.icon}>{icon}</Text>
      <Text style={s.title}>{title}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  box: { width: "31%", backgroundColor: C.card, borderRadius: 16, padding: 14, alignItems: "center", marginBottom: 12 },
  icon: { fontSize: 27, marginBottom: 9 },
  title: { color: C.white, fontSize: 12, fontWeight: "600", textAlign: "center" }
});
