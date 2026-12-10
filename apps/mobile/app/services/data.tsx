import { useState } from "react";
import { View,Text,TextInput,Pressable,StyleSheet,Alert } from "react-native";
import { C } from "../../src/theme/colors";

export default function Data() {
  const [network,setNetwork]=useState("MTN");
  const [phone,setPhone]=useState("");
  return <View style={s.page}>
    <Text style={s.title}>Buy Data</Text>
    <Text style={s.label}>Select network</Text>
    <View style={s.row}>{["MTN","Airtel","Glo","9mobile"].map(n=><Pressable key={n} onPress={()=>setNetwork(n)} style={[s.chip,network===n&&s.active]}><Text style={s.white}>{n}</Text></Pressable>)}</View>
    <TextInput style={s.input} placeholder="Phone number" placeholderTextColor={C.muted} keyboardType="phone-pad" value={phone} onChangeText={setPhone}/>
    <Text style={s.info}>Data bundles will load from the provider API after integration.</Text>
    <Pressable style={s.btn} onPress={()=>Alert.alert("Not connected","Data plans and purchase will be activated after API integration.")}><Text style={s.white}>View data plans</Text></Pressable>
  </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:C.bg,padding:20},title:{color:C.white,fontSize:25,fontWeight:"900",marginBottom:25},label:{color:C.muted,marginBottom:10},row:{flexDirection:"row",gap:8,flexWrap:"wrap"},chip:{backgroundColor:C.card,padding:13,borderRadius:10},active:{backgroundColor:C.blue},white:{color:C.white,fontWeight:"700"},input:{backgroundColor:C.card,color:C.white,padding:16,borderRadius:12,marginTop:20},info:{color:C.muted,marginTop:18,lineHeight:22},btn:{backgroundColor:C.blue,padding:17,borderRadius:12,alignItems:"center",marginTop:22}});
