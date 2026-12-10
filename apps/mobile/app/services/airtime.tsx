import { useState } from "react";
import { View,Text,TextInput,Pressable,StyleSheet,Alert } from "react-native";
import { C } from "../../src/theme/colors";

export default function Airtime() {
  const [network,setNetwork]=useState("MTN");
  const [phone,setPhone]=useState("");
  const [amount,setAmount]=useState("");
  return <View style={s.page}>
    <Text style={s.title}>Buy Airtime</Text>
    <Text style={s.label}>Network</Text>
    <View style={s.row}>{["MTN","Airtel","Glo","9mobile"].map(n=><Pressable key={n} onPress={()=>setNetwork(n)} style={[s.chip,network===n&&s.active]}><Text style={s.white}>{n}</Text></Pressable>)}</View>
    <TextInput style={s.input} placeholder="Phone number" placeholderTextColor={C.muted} keyboardType="phone-pad" value={phone} onChangeText={setPhone}/>
    <TextInput style={s.input} placeholder="Amount (₦)" placeholderTextColor={C.muted} keyboardType="numeric" value={amount} onChangeText={setAmount}/>
    <Pressable style={s.btn} onPress={()=>Alert.alert("Not connected","Airtime purchase will be enabled after API and wallet integration.")}><Text style={s.white}>Continue</Text></Pressable>
  </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:C.bg,padding:20},title:{color:C.white,fontSize:25,fontWeight:"900",marginBottom:25},label:{color:C.muted,marginBottom:10},row:{flexDirection:"row",gap:8,flexWrap:"wrap"},chip:{backgroundColor:C.card,padding:13,borderRadius:10},active:{backgroundColor:C.blue},white:{color:C.white,fontWeight:"700"},input:{backgroundColor:C.card,color:C.white,padding:16,borderRadius:12,marginTop:17},btn:{backgroundColor:C.blue,padding:17,borderRadius:12,alignItems:"center",marginTop:22}});
