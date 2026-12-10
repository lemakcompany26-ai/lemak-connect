import { useState } from "react";
import { View,Text,TextInput,Pressable,StyleSheet,Alert } from "react-native";
import { C } from "../../src/theme/colors";

export default function Electricity() {
  const [meter,setMeter]=useState("");
  const [type,setType]=useState("Prepaid");
  return <View style={s.page}>
    <Text style={s.title}>Electricity Bills</Text>
    <Text style={s.label}>Meter type</Text>
    <View style={s.row}>{["Prepaid","Postpaid"].map(x=><Pressable key={x} onPress={()=>setType(x)} style={[s.chip,type===x&&s.active]}><Text style={s.white}>{x}</Text></Pressable>)}</View>
    <TextInput style={s.input} placeholder="Meter number" placeholderTextColor={C.muted} keyboardType="numeric" value={meter} onChangeText={setMeter}/>
    <TextInput style={s.input} placeholder="Amount (₦)" placeholderTextColor={C.muted} keyboardType="numeric"/>
    <Pressable style={s.btn} onPress={()=>Alert.alert("Not connected","Electricity provider verification and payment are not active yet.")}><Text style={s.white}>Continue</Text></Pressable>
  </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:C.bg,padding:20},title:{color:C.white,fontSize:25,fontWeight:"900",marginBottom:25},label:{color:C.muted,marginBottom:10},row:{flexDirection:"row",gap:10},chip:{backgroundColor:C.card,padding:14,borderRadius:10},active:{backgroundColor:C.blue},white:{color:C.white,fontWeight:"700"},input:{backgroundColor:C.card,color:C.white,padding:16,borderRadius:12,marginTop:17},btn:{backgroundColor:C.blue,padding:17,borderRadius:12,alignItems:"center",marginTop:22}});
