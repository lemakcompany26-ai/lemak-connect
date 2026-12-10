import { useState } from "react";
import { View,Text,TextInput,Pressable,StyleSheet,Alert } from "react-native";
import { C } from "../../src/theme/colors";

export default function VirtualNumbers() {
  const [country,setCountry]=useState("United States");
  const [service,setService]=useState("");
  return <View style={s.page}>
    <Text style={s.title}>Virtual Numbers</Text>
    <Text style={s.label}>Country</Text>
    <View style={s.row}>{["United States","United Kingdom","Canada","Nigeria"].map(x=><Pressable key={x} onPress={()=>setCountry(x)} style={[s.chip,country===x&&s.active]}><Text style={s.white}>{x}</Text></Pressable>)}</View>
    <TextInput style={s.input} placeholder="Service / app name" placeholderTextColor={C.muted} value={service} onChangeText={setService}/>
    <Pressable style={s.btn} onPress={()=>Alert.alert("Not connected","Available numbers and prices will load from the virtual-number provider.")}><Text style={s.white}>Find numbers</Text></Pressable>
  </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:C.bg,padding:20},title:{color:C.white,fontSize:25,fontWeight:"900",marginBottom:25},label:{color:C.muted,marginBottom:10},row:{flexDirection:"row",gap:8,flexWrap:"wrap"},chip:{backgroundColor:C.card,padding:12,borderRadius:10},active:{backgroundColor:C.blue},white:{color:C.white,fontWeight:"700"},input:{backgroundColor:C.card,color:C.white,padding:16,borderRadius:12,marginTop:20},btn:{backgroundColor:C.blue,padding:17,borderRadius:12,alignItems:"center",marginTop:22}});
