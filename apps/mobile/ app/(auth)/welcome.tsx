import { View, Text, StyleSheet, Pressable } from "react-native";
import { router } from "expo-router";
import { C } from "../../src/theme/colors";

export default function Welcome() {
  return <View style={s.page}>
    <Text style={s.logo}>MoscoPay</Text>
    <Text style={s.icon}>💳</Text>
    <Text style={s.title}>Everything you need, in one app.</Text>
    <Text style={s.sub}>Buy airtime, data, pay bills and manage your wallet with MoscoPay.</Text>
    <Pressable style={s.btn} onPress={() => router.push("/(auth)/register")}><Text style={s.btnText}>Create account</Text></Pressable>
    <Pressable onPress={() => router.push("/(auth)/login")}><Text style={s.link}>Already registered? Sign in</Text></Pressable>
  </View>;
}
const s = StyleSheet.create({
  page:{flex:1,backgroundColor:C.bg,justifyContent:"center",padding:25},
  logo:{color:C.light,fontSize:28,fontWeight:"900",textAlign:"center"},
  icon:{fontSize:75,textAlign:"center",marginVertical:45},
  title:{color:C.white,fontSize:29,fontWeight:"900",textAlign:"center"},
  sub:{color:C.muted,textAlign:"center",lineHeight:23,marginVertical:18},
  btn:{backgroundColor:C.blue,padding:17,borderRadius:13,marginTop:25},
  btnText:{color:C.white,textAlign:"center",fontWeight:"800"},
  link:{color:C.light,textAlign:"center",marginTop:22}
});
