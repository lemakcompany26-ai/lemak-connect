import { Pressable, Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { C } from "../theme/colors";

export default function SupportLauncher() {
  return (
    <Pressable style={s.button} onPress={() => router.push("/support/ai")}>
      <Text style={s.text}>✦ AI Help</Text>
    </Pressable>
  );
}
const s = StyleSheet.create({
  button: { position:"absolute",right:18,bottom:22,backgroundColor:C.blue,paddingHorizontal:18,paddingVertical:14,borderRadius:30,elevation:8 },
  text: { color:C.white,fontWeight:"800" }
});
