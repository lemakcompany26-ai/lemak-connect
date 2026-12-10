import { useState } from "react";
import { View,Text,TextInput,Pressable,StyleSheet,Alert } from "react-native";
import { C } from "../../src/theme/colors";

export default function Education() {
  const [exam,setExam]=useState("WAEC");
  const [phone,setPhone]=useState("");
  return <View style={s.page}>
    <Text style={s.title}>Education Services</Text>
    <Text style={s.label}>Examination type</Text>
    <View style={s.row}>{["WAEC","NECO","JAMB","NABTEB"].map(x=><Pressable key={x} onPress={()=>setExam(x)} style={[s.chip,exam===x&&s.active]}><Text style={s.white}>{x}</Text></Pressable>)}</View>
    <TextInput style={s.input} placeholder="Phone number" placeholderTextColor={C.muted} keyboardType="phone-pad" value={phone} onChangeText={setPhone}/>
    <Pressable style={s.btn} onPress={()=>Alert.alert("Not connected","Exam pin products and payment will be activated after provider integration.")}><Text style={s.white}>Continue</Text></Pressable>
  </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:C.bg,padding:20},title:{color:C.white,fontSize:25,fontWeight:"900",marginBottom:25},label:{color:C.muted,marginBottom:10},row:{flexDirection:"row",gap:8,flexWrap:"wrap"},chip:{backgroundColor:C.card,padding:13,borderRadius:10},active:{backgroundColor:C.blue},white:{color:C.white,fontWeight:"700"},input:{backgroundColor:C.card,color:C.white,padding:16,borderRadius:12,marginTop:20},btn:{backgroundColor:C.blue,padding:17,borderRadius:12,alignItems:"center",marginTop:22}});
