import { DrawerLayoutAndroid, Text } from "react-native";
export function Home() {
  return (
    <DrawerLayoutAndroid drawerWidth={300} renderNavigationView={() => <Text>Inbox</Text>}>
      <Text>Home</Text>
    </DrawerLayoutAndroid>
  );
}
