import { useState } from "react";
import { View,Text,TextInput,Pressable,StyleSheet,Alert } from "react-native";
import { C } from "../../src/theme/colors";

export default function CableTV() {
  const [provider,setProvider]=useState("DSTV");
  const [number,setNumber]=useState("");
  return <View style={s.page}>
    <Text style={s.title}>Cable TV Subscription</Text>
    <Text style={s.label}>Select provider</Text>
    <View style={s.row}>{["DSTV","GOTV","Startimes"].map(x=><Pressable key={x} onPress={()=>setProvider(x)} style={[s.chip,provider===x&&s.active]}><Text style={s.white}>{x}</Text></Pressable>)}</View>
    <TextInput style={s.input} placeholder="Smartcard / IUC number" placeholderTextColor={C.muted} value={number} onChangeText={setNumber}/>
    <Text style={s.info}>Available subscription packages will be loaded from the cable provider.</Text>
    <Pressable style={s.btn} onPress={()=>Alert.alert("Not connected","Smartcard verification and subscription payments are not active yet.")}><Text style={s.white}>Continue</Text></Pressable>
  </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:C.bg,padding:20},title:{color:C.white,fontSize:25,fontWeight:"900",marginBottom:25},label:{color:C.muted,marginBottom:10},row:{flexDirection:"row",gap:8},chip:{backgroundColor:C.card,padding:13,borderRadius:10},active:{backgroundColor:C.blue},white:{color:C.white,fontWeight:"700"},input:{backgroundColor:C.card,color:C.white,padding:16,borderRadius:12,marginTop:20},info:{color:C.muted,marginTop:17,lineHeight:22},btn:{backgroundColor:C.blue,padding:17,borderRadius:12,alignItems:"center",marginTop:22}});
