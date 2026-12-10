import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";
import { C } from "../../src/theme/colors";

export default function ForgotPassword() {
  const [email,setEmail]=useState("");
  return <View style={s.page}>
    <Text style={s.title}>Reset password</Text>
    <Text style={s.sub}>Enter your registered email address to request a password reset.</Text>
    <TextInput style={s.input} placeholder="Email address" placeholderTextColor={C.muted} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"/>
    <Pressable style={s.btn} onPress={()=>email.includes("@")?Alert.alert("Not connected yet","Supabase password reset will be enabled in the integration stage."):Alert.alert("Invalid email","Enter a valid email address.")}><Text style={s.btnText}>Send reset link</Text></Pressable>
  </View>;
}
const s = StyleSheet.create({
  page:{flex:1,backgroundColor:C.bg,padding:24,justifyContent:"center"},
  title:{color:C.white,fontSize:27,fontWeight:"900"},
  sub:{color:C.muted,lineHeight:22,marginVertical:15},
  input:{backgroundColor:C.card,color:C.white,padding:17,borderRadius:12},
  btn:{backgroundColor:C.blue,padding:17,borderRadius:12,marginTop:20},
  btnText:{color:C.white,textAlign:"center",fontWeight:"800"}
});
