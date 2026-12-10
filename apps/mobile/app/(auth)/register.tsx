import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";
import { router } from "expo-router";
import { C } from "../../src/theme/colors";

export default function Register() {
  const [name,setName]=useState("");
  const [email,setEmail]=useState("");
  const [phone,setPhone]=useState("");
  return <View style={s.page}>
    <Text style={s.title}>Create account</Text>
    <Text style={s.sub}>Join MoscoPay today.</Text>
    {[
      {v:name,set:setName,p:"Full name"},
      {v:email,set:setEmail,p:"Email address"},
      {v:phone,set:setPhone,p:"Phone number"}
    ].map((x,i)=><TextInput key={i} style={s.input} placeholder={x.p} placeholderTextColor={C.muted} value={x.v} onChangeText={x.set} keyboardType={i===2?"phone-pad":i===1?"email-address":"default"} autoCapitalize="none"/>)}
    <Pressable style={s.btn} onPress={()=>name.trim()&&email.includes("@")&&phone.trim()?router.push({pathname:"/(auth)/verify-otp",params:{email}}):Alert.alert("Missing details","Enter your name, valid email and phone number.")}><Text style={s.btnText}>Continue</Text></Pressable>
    <Text style={s.note}>Email verification and account creation will be connected to Supabase Auth.</Text>
  </View>;
}
const s = StyleSheet.create({
  page:{flex:1,backgroundColor:C.bg,padding:24,justifyContent:"center"},
  title:{color:C.white,fontSize:28,fontWeight:"900"},
  sub:{color:C.muted,marginVertical:12},
  input:{backgroundColor:C.card,color:C.white,padding:16,borderRadius:12,marginTop:13},
  btn:{backgroundColor:C.blue,padding:17,borderRadius:12,marginTop:22},
  btnText:{color:C.white,textAlign:"center",fontWeight:"800"},
  note:{color:C.muted,fontSize:12,marginTop:18,lineHeight:19}
});
