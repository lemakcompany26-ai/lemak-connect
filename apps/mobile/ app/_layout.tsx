import { Stack } from "expo-router";
import SupportLauncher from "../src/components/SupportLauncher";
import { C } from "../src/theme/colors";

export default function RootLayout() {
  return <>
    <Stack screenOptions={{ headerShown:false,contentStyle:{backgroundColor:C.bg} }} />
    <SupportLauncher />
  </>;
}
