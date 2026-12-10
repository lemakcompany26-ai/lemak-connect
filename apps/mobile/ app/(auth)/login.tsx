import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";
import { router } from "expo-router";
import { C } from "../../src/theme/colors";

export default function Login() {
  const [email,setEmail] = useState("");
  return <View style={s.page}>
    <Text style={s.title}>Welcome back</Text>
    <Text style={s.sub}>Sign in to your MoscoPay account.</Text>
    <TextInput style={s.input} placeholder="Email address" placeholderTextColor={C.muted} keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail}/>
    <Pressable style={s.btn} onPress={() => email.includes("@") ? router.push({pathname:"/(auth)/verify-otp",params:{email}}) : Alert.alert("Check email","Enter a valid email address.")}><Text style={s.btnText}>Continue with email</Text></Pressable>
    <Pressable onPress={() => router.push("/(auth)/forgot-password")}><Text style={s.link}>Forgot password?</Text></Pressable>
    <Pressable onPress={() => router.push("/(auth)/register")}><Text style={s.link}>Create a new account</Text></Pressable>
  </View>;
}
const s = StyleSheet.create({
  page:{flex:1,backgroundColor:C.bg,padding:24,justifyContent:"center"},
  title:{color:C.white,fontSize:28,fontWeight:"900"},
  sub:{color:C.muted,marginVertical:12},
  input:{backgroundColor:C.card,color:C.white,padding:17,borderRadius:12,marginTop:18},
  btn:{backgroundColor:C.blue,padding:17,borderRadius:12,marginTop:20},
  btnText:{color:C.white,textAlign:"center",fontWeight:"800"},
  link:{color:C.light,textAlign:"center",marginTop:22}
});
