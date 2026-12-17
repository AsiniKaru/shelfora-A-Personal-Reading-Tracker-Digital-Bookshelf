import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: "#FAF5EE",
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: "#EADFD2",
        },
        headerTitleStyle: {
          fontWeight: "800",
          fontSize: 18,
          color: "#2C221E",
        },
        tabBarActiveTintColor: "#E07A3F",
        tabBarInactiveTintColor: "#8C7B70",
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: "#EADFD2",
          borderTopWidth: 1,
          // Leave room for the phone's navigation bar / home indicator.
          height: 50 + insets.bottom,
          paddingBottom: insets.bottom + 4
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Shelfora",
          tabBarLabel: "Home",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={color as string} />
          ),
        }}
      />

      <Tabs.Screen
        name="library"
        options={{
          title: "My Books",
          tabBarLabel: "My Books",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="book-outline" size={size} color={color as string} />
          ),
        }}
      />

      {/* Center Floating Orange + Button */}
   

      <Tabs.Screen
        name="calendar"
        options={{
          title: "Reading Calendar",
          tabBarLabel: "Calendar",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" size={size} color={color as string} />
          ),
        }}
      />

      <Tabs.Screen
        name="insights"
        options={{
          title: "My Info & Goals",
          tabBarLabel: "My Info",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={color as string} />
          ),
        }}
      />
    </Tabs>
  );
}