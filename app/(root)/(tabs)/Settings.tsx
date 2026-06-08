import React from 'react'
import { View, Text, TouchableOpacity, ScrollView, Image, Alert } from 'react-native'
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth, useUser } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { useUserStore } from '@/store/userStore';

export default function Settings() {
  const { signOut, getToken } = useAuth();
  const clerkUser = useUser().user;
  const { user: dbUser, becomeAdmin, clearUser } = useUserStore();
  const router = useRouter();

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { 
        text: "Sign Out", 
        style: "destructive",
        onPress: async () => {
          await signOut();
          clearUser();
          router.replace('/(auth)/Signin');
        }
      }
    ]);
  };

  const handleBecomeLandlord = () => {
    if (dbUser?.is_admin) return;

    Alert.alert(
      "Become a Landlord",
      "Would you like to upgrade your account to list properties on Rently?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Upgrade Account",
          style: "default",
          onPress: async () => {
            try {
              await becomeAdmin(getToken);
              Alert.alert("Success! 🎉", "You can now list your own properties. Check the 'Add' tab at the bottom.");
            } catch (error) {
              Alert.alert("Error", "Could not upgrade account at this time. Check your Supabase RLS policies for the users table.");
            }
          }
        }
      ]
    );
  };

  const SettingsOption = ({ icon, title, color = "#1A1A1A", onPress, value, type = "arrow" }: any) => (
    <TouchableOpacity 
      onPress={onPress}
      disabled={!onPress}
      className="flex-row items-center justify-between py-4 border-b border-gray-100"
    >
      <View className="flex-row items-center">
        <View className="w-10 h-10 rounded-full bg-gray-50 items-center justify-center mr-4">
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <Text className="text-base font-medium" style={{ color }}>{title}</Text>
      </View>
      {type === "arrow" && <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />}
      {type === "text" && <Text className="text-sm font-bold text-gray-400">{value}</Text>}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-[#FAFAFA]" edges={["top"]}>
      <View className="px-5 pt-6 pb-4 bg-white border-b border-gray-100 shadow-sm z-10">
        <Text className="text-2xl font-bold text-black tracking-tight mb-1">
          Profile & Settings
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        
        {/* User Profile Card */}
        <View className="bg-white px-5 py-6 mb-6 shadow-sm border-b border-gray-100 items-center">
          <Image 
            source={{ uri: clerkUser?.imageUrl || 'https://via.placeholder.com/150' }} 
            className="w-24 h-24 rounded-full bg-gray-200 mb-4"
          />
          <Text className="text-2xl font-bold text-black mb-1">
            {clerkUser?.fullName || "Guest User"}
          </Text>
          <Text className="text-base text-gray-500 font-medium mb-3">
            {clerkUser?.primaryEmailAddress?.emailAddress || "No Email"}
          </Text>
          <View className={`px-3 py-1 rounded-full ${dbUser?.is_admin ? 'bg-blue-100' : 'bg-gray-100'}`}>
            <Text className={`text-xs font-bold uppercase ${dbUser?.is_admin ? 'text-blue-700' : 'text-gray-500'}`}>
              {dbUser?.is_admin ? "Landlord Account" : "Renter Account"}
            </Text>
          </View>
        </View>

        {/* Options */}
        <View className="bg-white px-5 py-2 mb-6 shadow-sm border-y border-gray-100">
          <SettingsOption icon="person-outline" title="Edit Profile" type="arrow" />
          <SettingsOption icon="notifications-outline" title="Notifications" type="arrow" />
          <SettingsOption icon="shield-checkmark-outline" title="Privacy & Security" type="arrow" />
        </View>

        {/* Landlord Features */}
        {!dbUser?.is_admin && (
          <View className="bg-white px-5 py-2 mb-6 shadow-sm border-y border-gray-100">
            <SettingsOption 
              icon="home-outline" 
              title="Become a Landlord" 
              color="#2563EB"
              onPress={handleBecomeLandlord} 
              type="arrow"
            />
          </View>
        )}

        <View className="bg-white px-5 py-2 shadow-sm border-y border-gray-100">
          <SettingsOption icon="help-circle-outline" title="Help & Support" type="arrow" />
          <SettingsOption 
            icon="log-out-outline" 
            title="Sign Out" 
            color="#EF4444" 
            onPress={handleSignOut} 
            type="arrow"
          />
        </View>

        <Text className="text-center text-gray-400 font-medium text-xs mt-8 mb-4">
          Rently App v1.0.0
        </Text>

      </ScrollView>
    </SafeAreaView>
  )
}
