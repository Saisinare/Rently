import React, { useState, useCallback } from 'react'
import { View, Text, StatusBar, FlatList, ActivityIndicator, Image, TouchableOpacity } from 'react-native'
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from '@clerk/expo';
import { useUserStore } from '@/store/userStore';
import { createClerkSupabaseClient } from '@/utils/supabase';
import { useFocusEffect, useRouter } from 'expo-router';

export default function Rentals() {
  const { getToken } = useAuth();
  const { user } = useUserStore();
  const router = useRouter();
  
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const fetchBookings = async () => {
        if (!user?.clerk_id) return;
        
        try {
          setIsLoading(true);
          const supabase = createClerkSupabaseClient(getToken);
          const { data, error } = await supabase
            .from('bookings')
            .select(`
              *,
              properties (*)
            `)
            .eq('renter_clerk_id', user.clerk_id)
            .order('created_at', { ascending: false });

          if (error) throw error;
          setBookings(data || []);
        } catch (err) {
          console.error("Error fetching bookings:", err);
        } finally {
          setIsLoading(false);
        }
      };

      fetchBookings();
    }, [user?.clerk_id])
  );

  return (
    <SafeAreaView className="flex-1 bg-[#FAFAFA]" edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FAFAFA" />
      
      <View className="px-5 pt-6 pb-4 bg-white border-b border-gray-100 shadow-sm z-10">
        <Text className="text-2xl font-bold text-black tracking-tight mb-1">
          My Rentals
        </Text>
        <Text className="text-base text-gray-500 font-medium">
          Properties you are currently renting
        </Text>
      </View>

      {isLoading && bookings.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#1A1A1A" />
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingTop: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={() => (
            <View className="flex-1 items-center justify-center px-5 pt-20">
              <View className="w-24 h-24 bg-blue-50 rounded-full items-center justify-center mb-6">
                <Ionicons name="key" size={48} color="#3B82F6" />
              </View>
              <Text className="text-xl font-bold text-black mb-2 text-center">
                No Rentals Yet
              </Text>
              <Text className="text-base text-gray-500 text-center leading-relaxed">
                When you rent a property, it will securely appear here along with your lease details.
              </Text>
            </View>
          )}
          renderItem={({ item }) => {
            const property = item.properties;
            if (!property) return null;
            
            return (
              <TouchableOpacity 
                activeOpacity={0.9}
                onPress={() => router.push({ pathname: '/(root)/properties/[id]', params: { id: property.id } })}
                className="mx-5 mb-5 bg-white rounded-3xl p-4 shadow-sm border border-gray-100"
              >
                <View className="flex-row items-center mb-4">
                  <Image 
                    source={{ uri: property.images?.[0] || 'https://via.placeholder.com/150' }}
                    className="w-20 h-20 rounded-2xl bg-gray-200"
                  />
                  <View className="flex-1 ml-4 justify-center">
                    <Text className="text-lg font-bold text-black mb-1" numberOfLines={1}>
                      {property.title}
                    </Text>
                    <View className="flex-row items-center mb-2">
                      <Ionicons name="location" size={14} color="#9CA3AF" />
                      <Text className="text-sm font-medium text-gray-500 ml-1 flex-1" numberOfLines={1}>
                        {property.city}
                      </Text>
                    </View>
                    <View className="bg-green-50 self-start px-2 py-1 rounded-md">
                      <Text className="text-xs font-bold text-green-700 uppercase">
                        {item.status}
                      </Text>
                    </View>
                  </View>
                </View>

                <View className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                  <View className="flex-row justify-between mb-3 border-b border-gray-200 pb-3">
                    <View>
                      <Text className="text-xs font-bold text-gray-500 mb-0.5">Check-in</Text>
                      <Text className="text-sm font-bold text-black">{new Date(item.start_date).toLocaleDateString()}</Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-xs font-bold text-gray-500 mb-0.5">Check-out</Text>
                      <Text className="text-sm font-bold text-black">{new Date(item.end_date).toLocaleDateString()}</Text>
                    </View>
                  </View>
                  
                  <View className="flex-row justify-between items-center">
                    <View>
                      <Text className="text-xs font-bold text-gray-500 mb-0.5">Advance Paid</Text>
                      <Text className="text-base font-black text-blue-600">
                        ₹{Number(item.advance_paid).toLocaleString('en-IN')}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-xs font-bold text-gray-500 mb-0.5">Payment Ref</Text>
                      <Text className="text-xs font-medium text-gray-400">
                        {item.razorpay_payment_id ? item.razorpay_payment_id.slice(0, 12) + '...' : 'N/A'}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}
