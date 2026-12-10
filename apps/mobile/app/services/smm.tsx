import { useState } from "react";
import { View,Text,TextInput,Pressable,StyleSheet,Alert } from "react-native";
import { C } from "../../src/theme/colors";

export default function SMM() {
  const [platform,setPlatform]=useState("Instagram");
  const [link,setLink]=useState("");
  return <View style={s.page}>
    <Text style={s.title}>Social Media Services</Text>
    <Text style={s.label}>Platform</Text>
    <View style={s.row}>{["Instagram","TikTok","Facebook","YouTube","Telegram"].map(x=><Pressable key={x} onPress={()=>setPlatform(x)} style={[s.chip,platform===x&&s.active]}><Text style={s.white}>{x}</Text></Pressable>)}</View>
    <TextInput style={s.input} placeholder="Post / profile link" placeholderTextColor={C.muted} value={link} onChangeText={setLink} autoCapitalize="none"/>
    <Text style={s.info}>Available services, quantities and prices will be retrieved from the SMM provider.</Text>
    <Pressable style={s.btn} onPress={()=>Alert.alert("Not connected","SMM services and ordering will be activated after provider integration.")}><Text style={s.white}>Browse services</Text></Pressable>
  </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:C.bg,padding:20},title:{color:C.white,fontSize:25,fontWeight:"900",marginBottom:25},label:{color:C.muted,marginBottom:10},row:{flexDirection:"row",gap:8,flexWrap:"wrap"},chip:{backgroundColor:C.card,padding:12,borderRadius:10},active:{backgroundColor:C.blue},white:{color:C.white,fontWeight:"700"},input:{backgroundColor:C.card,color:C.white,padding:16,borderRadius:12,marginTop:20},info:{color:C.muted,marginTop:15,lineHeight:21},btn:{backgroundColor:C.blue,padding:17,borderRadius:12,alignItems:"center",marginTop:22}});
