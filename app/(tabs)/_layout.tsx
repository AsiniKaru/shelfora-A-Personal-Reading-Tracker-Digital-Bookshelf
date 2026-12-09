import React from "react";
import { View, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { Tabs, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

export default function TabsLayout() {
  const router = useRouter();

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
          height: Platform.OS === "ios" ? 84 : 64,
          paddingBottom: Platform.OS === "ios" ? 24 : 8,
          paddingTop: 6,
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
        name="add-trigger"
        options={{
          title: "",
          tabBarLabel: "",
          tabBarButton: () => (
            <View style={styles.centerSlot}>
              <TouchableOpacity
                style={styles.fabButton}
                onPress={() => router.push("/addBook")}
                activeOpacity={0.85}
              >
                <Ionicons name="add" size={28} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            router.push("/addBook");
          },
        }}
      />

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

const styles = StyleSheet.create({
  centerSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  fabButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#E07A3F",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    shadowColor: "#E07A3F",
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
});