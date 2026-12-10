import { View,Text,Pressable,StyleSheet,Linking,Alert } from "react-native";
import { C } from "../../src/theme/colors";

const email="developer.mosco.dev@gmail.com";
const phone="+2349030108446";

async function open(url:string) {
  try { await Linking.openURL(url); }
  catch { Alert.alert("Unable to open","Please try again or use another support option."); }
}

export default function Support() {
  return <View style={s.page}>
    <Text style={s.title}>MoscoPay Support</Text>
    <Text style={s.sub}>We're here to help you.</Text>
    <Pressable style={s.card} onPress={()=>open("mailto:"+email)}>
      <Text style={s.icon}>✉️</Text>
      <View><Text style={s.heading}>Email support</Text><Text style={s.detail}>{email}</Text></View>
    </Pressable>
    <Pressable style={s.card} onPress={()=>open("https://wa.me/2349030108446")}>
      <Text style={s.icon}>💬</Text>
      <View><Text style={s.heading}>WhatsApp support</Text><Text style={s.detail}>{phone}</Text></View>
    </Pressable>
    <Pressable style={s.card} onPress={()=>open("tel:+2349030108446")}>
      <Text style={s.icon}>📞</Text>
      <View><Text style={s.heading}>Call support</Text><Text style={s.detail}>{phone}</Text></View>
    </Pressable>
    <Pressable style={s.ai} onPress={()=>open("moscopay://support/ai")}>
      <Text style={s.aiText}>✦ Ask MoscoPay AI Assistant</Text>
    </Pressable>
  </View>;
}
const s=StyleSheet.create({
  page:{flex:1,backgroundColor:C.bg,padding:20},
  title:{color:C.white,fontSize:26,fontWeight:"900"},
  sub:{color:C.muted,marginTop:8,marginBottom:25},
  card:{backgroundColor:C.card,padding:18,borderRadius:15,flexDirection:"row",alignItems:"center",gap:15,marginBottom:13},
  icon:{fontSize:27},
  heading:{color:C.white,fontWeight:"800",fontSize:15},
  detail:{color:C.muted,marginTop:5},
  ai:{backgroundColor:C.blue,padding:17,borderRadius:13,marginTop:15},
  aiText:{color:C.white,textAlign:"center",fontWeight:"800"}
});
