import React from 'react';
import { View, Text, TouchableOpacity, Image, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUserStore } from '@/store/userStore';
import { useAuth } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function Profile() {
  const { user, clearUser, becomeAdmin } = useUserStore();
  const { signOut, getToken } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    clearUser();
    await signOut();
  };

  return (
    <SafeAreaView className="flex-1 bg-[#FAFAFA]" edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FAFAFA" />
      <View className="flex-row items-center justify-between px-5 pt-4 pb-6">
        <TouchableOpacity 
          onPress={() => router.back()} 
          className="w-10 h-10 bg-white rounded-full items-center justify-center border border-gray-200 shadow-sm"
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-black tracking-tight">Profile</Text>
        <View className="w-10 h-10" />
      </View>
      <View className="flex-1 px-5">
        <View className="bg-white rounded-[32px] p-6 items-center shadow-sm border border-gray-100 mb-6">
          <View className="w-24 h-24 rounded-full bg-gray-100 items-center justify-center mb-4 border-4 border-gray-50 overflow-hidden shadow-sm">
            {user?.avatar_url ? (
              <Image source={{ uri: user.avatar_url }} className="w-full h-full" />
            ) : (
              <Ionicons name="person" size={40} color="#9CA3AF" />
            )}
          </View>
          <Text className="text-2xl font-bold text-black mb-1 tracking-tight">
            {user?.first_name ? `${user.first_name} ${user.last_name ?? ''}` : 'Guest User'}
          </Text>
          <Text className="text-base text-gray-500 font-medium">
            {user?.email ?? 'No email associated'}
          </Text>
        </View>

        {/* Partner Status / Upgrade Button */}
        {user?.is_admin ? (
          <View className="bg-yellow-50 rounded-3xl p-4 flex-row items-center border border-yellow-200 mb-6">
            <View className="w-12 h-12 bg-yellow-100 rounded-full items-center justify-center mr-4">
              <Ionicons name="star" size={24} color="#CA8A04" />
            </View>
            <View className="flex-1">
              <Text className="text-yellow-800 font-bold text-base">Rently Partner</Text>
              <Text className="text-yellow-700 text-sm">You are an approved property lister.</Text>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            className="bg-[#1A1A1A] rounded-3xl p-4 flex-row items-center justify-between shadow-sm mb-6"
            activeOpacity={0.8}
            onPress={() => becomeAdmin(getToken)}
          >
            <View className="flex-row items-center">
              <View className="w-12 h-12 bg-white/10 rounded-full items-center justify-center mr-4">
                <Ionicons name="business" size={24} color="#FFFFFF" />
              </View>
              <View>
                <Text className="text-white font-bold text-base">Become Rently Partner</Text>
                <Text className="text-gray-400 text-sm">Start listing your properties</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>
      <View className="px-5 pb-8">
        <TouchableOpacity
          className="w-full bg-red-50 rounded-2xl h-14 items-center justify-center border border-red-100 flex-row"
          activeOpacity={0.85}
          onPress={handleSignOut}
        >
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
          <Text className="text-red-600 text-base font-bold ml-2">Log Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
