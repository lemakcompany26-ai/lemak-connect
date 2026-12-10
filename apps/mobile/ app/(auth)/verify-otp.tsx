import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { C } from "../../src/theme/colors";

export default function VerifyOTP() {
  const {email}=useLocalSearchParams<{email:string}>();
  const [code,setCode]=useState("");
  return <View style={s.page}>
    <Text style={s.title}>Verify your email</Text>
    <Text style={s.sub}>Enter the verification code sent to {email || "your email"}.</Text>
    <TextInput style={s.input} placeholder="6-digit OTP" placeholderTextColor={C.muted} keyboardType="number-pad" maxLength={6} value={code} onChangeText={setCode}/>
    <Pressable style={s.btn} onPress={()=>Alert.alert("Verification pending","Connect this screen to Supabase Auth before verifying codes.")}><Text style={s.btnText}>Verify code</Text></Pressable>
  </View>;
}
const s = StyleSheet.create({
  page:{flex:1,backgroundColor:C.bg,padding:24,justifyContent:"center"},
  title:{color:C.white,fontSize:27,fontWeight:"900"},
  sub:{color:C.muted,lineHeight:22,marginVertical:15},
  input:{backgroundColor:C.card,color:C.white,padding:18,borderRadius:12,textAlign:"center",fontSize:22,letterSpacing:8},
  btn:{backgroundColor:C.blue,padding:17,borderRadius:12,marginTop:22},
  btnText:{color:C.white,textAlign:"center",fontWeight:"800"}
});
