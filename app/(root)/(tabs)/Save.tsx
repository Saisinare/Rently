import React, { useState, useCallback } from "react";
import { View, Text, FlatList, TouchableOpacity, Image, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { createClerkSupabaseClient } from "@/utils/supabase";
import { useAuth } from "@clerk/expo";
import { useUserStore } from "@/store/userStore";
import { useRouter } from "expo-router";
import { useFocusEffect } from '@react-navigation/native';

export default function Save() {
  const { getToken } = useAuth();
  const { user } = useUserStore();
  const router = useRouter();
  
  const [savedProperties, setSavedProperties] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const fetchSavedProperties = async () => {
        if (!user?.clerk_id) return;

        try {
          setIsLoading(true);
          const supabase = createClerkSupabaseClient(getToken);
          // Fetch saved_properties and join the actual property details
          const { data, error } = await supabase
            .from("saved_properties")
            .select(`
              id,
              property_id,
              properties (*)
            `)
            .eq("user_clerk_id", user.clerk_id)
            .order("created_at", { ascending: false });

          if (error) throw error;
          
          // Extract the nested property objects into a flat array
          // and filter out nulls in case a property was deleted
          const properties = data?.map(item => item.properties).filter(Boolean) || [];
          setSavedProperties(properties);
        } catch (err) {
          console.error("Error fetching saved properties:", err);
        } finally {
          setIsLoading(false);
        }
      };

      fetchSavedProperties();
    }, [user?.clerk_id])
  );

  return (
    <SafeAreaView className="flex-1 bg-[#FAFAFA]" edges={["top"]}>
      <View className="px-5 pt-6 pb-4 bg-white border-b border-gray-100 shadow-sm z-10">
        <Text className="text-2xl font-bold text-black tracking-tight mb-1">
          Saved Properties
        </Text>
        <Text className="text-base text-gray-500 font-medium">
          {savedProperties.length} properties saved
        </Text>
      </View>

      {isLoading && savedProperties.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#1A1A1A" />
        </View>
      ) : (
        <FlatList
          data={savedProperties}
          keyExtractor={(item) => `saved-${item.id}`}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: 20, paddingBottom: 120 }}
          ListEmptyComponent={() => (
            <View className="flex-1 items-center justify-center pt-20 px-5">
              <View className="w-24 h-24 bg-red-50 rounded-full items-center justify-center mb-6">
                <Ionicons name="heart-outline" size={48} color="#EF4444" />
              </View>
              <Text className="text-xl font-bold text-black mb-2 text-center">
                No Saves Yet
              </Text>
              <Text className="text-base text-gray-500 text-center leading-relaxed">
                When you tap the heart icon on a property, it will securely appear here for you to revisit later.
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/(root)/properties/[id]', params: { id: item.id } })}
              activeOpacity={0.9}
              className="mx-5 mb-5 bg-white rounded-3xl p-3 shadow-sm border border-gray-100 flex-row items-center"
            >
              <Image
                source={{ uri: item.images?.[0] || 'https://via.placeholder.com/150' }}
                className="w-28 h-28 rounded-2xl bg-gray-200"
              />
              <View className="flex-1 ml-4 justify-center">
                <Text
                  className="text-base font-bold text-black mb-1.5"
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                <View className="flex-row items-center mb-3">
                  <Ionicons name="location" size={14} color="#9CA3AF" />
                  <Text
                    className="text-sm font-medium text-gray-500 ml-1.5 flex-1"
                    numberOfLines={1}
                  >
                    {item.city}
                  </Text>
                </View>
                <View className="flex-row items-center justify-between">
                  <Text className="text-lg font-bold text-black">
                    ₹{item.price.toLocaleString("en-IN")}{" "}
                    <Text className="text-xs font-medium text-gray-500">/ mo</Text>
                  </Text>
                  <View className="flex-row items-center bg-red-50 px-2 py-1 rounded-full">
                    <Ionicons name="heart" size={12} color="#EF4444" />
                    <Text className="text-xs font-bold text-red-600 ml-1">
                      Saved
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}
