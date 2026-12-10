import { useState } from "react";
import { View,Text,TextInput,Pressable,StyleSheet,Alert } from "react-native";
import { C } from "../../src/theme/colors";

export default function Betting() {
  const [provider,setProvider]=useState("Bet9ja");
  const [user,setUser]=useState("");
  return <View style={s.page}>
    <Text style={s.title}>Betting Wallet</Text>
    <Text style={s.label}>Select platform</Text>
    <View style={s.row}>{["Bet9ja","SportyBet","1xBet","NairaBet"].map(x=><Pressable key={x} onPress={()=>setProvider(x)} style={[s.chip,provider===x&&s.active]}><Text style={s.white}>{x}</Text></Pressable>)}</View>
    <TextInput style={s.input} placeholder="Betting account ID" placeholderTextColor={C.muted} value={user} onChangeText={setUser}/>
    <TextInput style={s.input} placeholder="Amount (₦)" placeholderTextColor={C.muted} keyboardType="numeric"/>
    <Pressable style={s.btn} onPress={()=>Alert.alert("Not connected","Betting wallet funding will be enabled after provider integration.")}><Text style={s.white}>Continue</Text></Pressable>
  </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:C.bg,padding:20},title:{color:C.white,fontSize:25,fontWeight:"900",marginBottom:25},label:{color:C.muted,marginBottom:10},row:{flexDirection:"row",gap:7,flexWrap:"wrap"},chip:{backgroundColor:C.card,padding:12,borderRadius:10},active:{backgroundColor:C.blue},white:{color:C.white,fontWeight:"700"},input:{backgroundColor:C.card,color:C.white,padding:16,borderRadius:12,marginTop:17},btn:{backgroundColor:C.blue,padding:17,borderRadius:12,alignItems:"center",marginTop:22}});
