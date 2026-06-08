import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { BlurView } from "expo-blur";
import React from "react";

function TabItem({
  isFocused,
  onPress,
  onLongPress,
  iconName,
  isSpecial,
}: {
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  iconName: keyof typeof Ionicons.glyphMap;
  isSpecial?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.8}
      className="flex-1 items-center justify-center h-12"
    >
      {isSpecial ? (
        <View className="w-12 h-12 bg-black rounded-full items-center justify-center shadow-md">
          <Ionicons
            name="add"
            size={30}
            color="#FFFFFF"
          />
        </View>
      ) : (
        <Ionicons
          name={iconName}
          size={26}
          color={isFocused ? "#000000" : "#9ca3af"}
        />
      )}
    </TouchableOpacity>
  );
}

export function CustomTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  return (
    <BlurView
      intensity={100}
      tint="light"
      className="absolute bottom-8 left-6 right-6 flex-row justify-between items-center overflow-hidden rounded-full py-2 px-3 bg-white/95"
      style={styles.shadow}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        if ((options as any).href === null) return null;

        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        const onLongPress = () => {
          navigation.emit({
            type: "tabLongPress",
            target: route.key,
          });
        };

        let iconName: keyof typeof Ionicons.glyphMap = "home";
        if (route.name === "Homepage")
          iconName = isFocused ? "home" : "home-outline";
        else if (route.name === "Rentals")
          iconName = isFocused ? "key" : "key-outline";
        else if (route.name === "Save")
          iconName = isFocused ? "heart" : "heart-outline";
        else if (route.name === "Settings")
          iconName = isFocused ? "settings" : "settings-outline";

        const isSpecial = route.name === "AddProperty";

        return (
          <TabItem
            key={route.key}
            isFocused={isFocused}
            onPress={onPress}
            onLongPress={onLongPress}
            iconName={iconName}
            isSpecial={isSpecial}
          />
        );
      })}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 10,
  },
  text: {
    overflow: "hidden",
  },
});
