import { Tabs } from "expo-router";
import React from "react";
import { CustomTabBar } from "@/components/CustomTabBar";
import { useUserStore } from "@/store/userStore";

export default function TabLayout() {
  const { user } = useUserStore();

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="Homepage"
        options={{
          title: "Home",
        }}
      />
      <Tabs.Screen
        name="Rentals"
        options={{
          title: "Rentals",
        }}
      />
      <Tabs.Screen
        name="AddProperty"
        options={{
          title: "Add",
          href: user?.is_admin ? "/AddProperty" : null,
        }}
      />
      <Tabs.Screen
        name="Save"
        options={{
          title: "Save",
        }}
      />
      <Tabs.Screen
        name="Settings"
        options={{
          title: "Settings",
        }}
      />
    </Tabs>
  );
}