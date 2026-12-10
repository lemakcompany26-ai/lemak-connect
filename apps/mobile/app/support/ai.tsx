import { useState } from "react";
import { View,Text,TextInput,Pressable,FlatList,StyleSheet,KeyboardAvoidingView,Platform,ActivityIndicator } from "react-native";
import { askAI } from "../../src/services/aiSupport";
import { C } from "../../src/theme/colors";

type Message={id:string;role:"user"|"ai";text:string};

export default function AIChat() {
  const [messages,setMessages]=useState<Message[]>([
    {id:"welcome",role:"ai",text:"Hello! I'm MoscoPay AI Support. How can I help you today?"}
  ]);
  const [input,setInput]=useState("");
  const [busy,setBusy]=useState(false);

  async function send() {
    const question=input.trim();
    if(!question||busy)return;
    setInput("");
    setMessages(m=>[...m,{id:Date.now()+"",role:"user",text:question}]);
    setBusy(true);
    try {
      const reply=await askAI(question);
      setMessages(m=>[...m,{id:Date.now()+"ai",role:"ai",text:reply}]);
    } catch(e:any) {
      setMessages(m=>[...m,{id:Date.now()+"err",role:"ai",text:e.message||"AI support is unavailable. Please contact our support team."}]);
    } finally { setBusy(false); }
  }

  return <KeyboardAvoidingView style={s.page} behavior={Platform.OS==="ios"?"padding":undefined}>
    <Text style={s.title}>MoscoPay AI Support</Text>
    <FlatList data={messages} keyExtractor={x=>x.id} contentContainerStyle={s.list}
      renderItem={({item})=><View style={[s.bubble,item.role==="user"?s.user:s.ai]}>
        <Text style={s.msg}>{item.text}</Text>
      </View>}/>
    {busy&&<ActivityIndicator color={C.light} style={{margin:8}}/>}
    <View style={s.bottom}>
      <TextInput style={s.input} value={input} onChangeText={setInput} placeholder="Ask a question..." placeholderTextColor={C.muted} multiline/>
      <Pressable style={s.send} onPress={send} disabled={busy}><Text style={s.sendText}>Send</Text></Pressable>
    </View>
  </KeyboardAvoidingView>;
}
const s=StyleSheet.create({
  page:{flex:1,backgroundColor:C.bg,padding:15},
  title:{color:C.white,fontSize:21,fontWeight:"900",paddingVertical:12},
  list:{paddingVertical:15},
  bubble:{padding:14,borderRadius:15,marginVertical:6,maxWidth:"88%"},
  user:{backgroundColor:C.blue,alignSelf:"flex-end"},
  ai:{backgroundColor:C.card,alignSelf:"flex-start"},
  msg:{color:C.white,lineHeight:21},
  bottom:{flexDirection:"row",alignItems:"center",gap:8,paddingVertical:10},
  input:{flex:1,backgroundColor:C.card,color:C.white,padding:13,borderRadius:13,maxHeight:100},
  send:{backgroundColor:C.blue,padding:15,borderRadius:12},
  sendText:{color:C.white,fontWeight:"800"}
});
