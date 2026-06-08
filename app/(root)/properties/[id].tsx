import React, { useEffect, useState } from "react";
import { View, Text, Image, ScrollView, TouchableOpacity, ActivityIndicator, StatusBar, Dimensions, Linking, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import MapView, { Marker } from 'react-native-maps';
import { createClerkSupabaseClient } from "@/utils/supabase";
import { useAuth } from "@clerk/expo";
import { useUserStore } from "@/store/userStore";

const { height } = Dimensions.get("window");

export default function PropertyDetails() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { getToken } = useAuth();
  const { user } = useUserStore();
  
  const [property, setProperty] = useState<any>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const supabase = createClerkSupabaseClient(getToken);
        const { data, error } = await supabase
          .from("properties")
          .select("*")
          .eq("id", id)
          .single();

        if (error) throw error;
        setProperty(data);

        // Check if saved
        if (user?.clerk_id) {
          const { data: savedData } = await supabase
            .from("saved_properties")
            .select("id")
            .eq("property_id", id)
            .eq("user_clerk_id", user.clerk_id)
            .maybeSingle();

          if (savedData) setIsSaved(true);
        }
      } catch (err) {
        console.error("Error fetching property details:", err);
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      fetchProperty();
    }
  }, [id, user?.clerk_id]);

  const toggleSave = async () => {
    if (!user?.clerk_id) return;
    
    try {
      const supabase = createClerkSupabaseClient(getToken);
      
      if (isSaved) {
        setIsSaved(false); // Optimistic update
        await supabase
          .from("saved_properties")
          .delete()
          .eq("property_id", id)
          .eq("user_clerk_id", user.clerk_id);
      } else {
        setIsSaved(true); // Optimistic update
        await supabase
          .from("saved_properties")
          .insert({
            property_id: id,
            user_clerk_id: user.clerk_id
          });
      }
    } catch (err) {
      console.error("Error toggling save:", err);
      setIsSaved(!isSaved); // Revert on error
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#1A1A1A" />
      </View>
    );
  }

  if (!property) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <Text className="text-lg font-bold text-gray-500">Property not found.</Text>
        <TouchableOpacity onPress={() => router.back()} className="mt-4 px-6 py-2 bg-black rounded-full">
          <Text className="text-white font-bold">Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Header Image */}
        <View className="relative w-full" style={{ height: height * 0.45 }}>
          <Image 
            source={{ uri: property.images?.[0] || 'https://via.placeholder.com/600' }} 
            className="w-full h-full object-cover"
          />
          {/* Gradient Overlay for Top Bar */}
          <View className="absolute top-0 left-0 right-0 h-32 bg-black/30" />
          
          <TouchableOpacity 
            onPress={() => router.back()}
            className="absolute top-14 left-5 w-10 h-10 bg-white/30 rounded-full items-center justify-center backdrop-blur-md border border-white/20"
          >
            <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          
          <TouchableOpacity 
            onPress={toggleSave}
            className="absolute top-14 right-5 w-10 h-10 bg-white/30 rounded-full items-center justify-center backdrop-blur-md border border-white/20"
          >
            <Ionicons 
              name={isSaved ? "heart" : "heart-outline"} 
              size={22} 
              color={isSaved ? "#EF4444" : "#FFFFFF"} 
            />
          </TouchableOpacity>
        </View>

        {/* Content Section */}
        <View className="px-5 pt-6 bg-white -mt-6 rounded-t-[32px]">
          
          {/* Title & Badge */}
          <View className="flex-row items-start justify-between mb-2">
            <Text className="flex-1 text-2xl font-bold text-black tracking-tight leading-tight mr-4">
              {property.title}
            </Text>
            <View className="bg-blue-50 px-3 py-1.5 rounded-full">
              <Text className="text-blue-600 font-bold text-xs uppercase tracking-wider">
                {property.type}
              </Text>
            </View>
          </View>

          {/* Location */}
          <View className="flex-row items-center mb-6">
            <Ionicons name="location" size={16} color="#9CA3AF" />
            <Text className="text-base font-medium text-gray-500 ml-1.5">
              {property.city}
            </Text>
          </View>

          {/* Features Row */}
          <View className="flex-row justify-between items-center mb-8 border-y border-gray-100 py-4">
            <View className="items-center flex-1">
              <Ionicons name="bed-outline" size={24} color="#4B5563" className="mb-1" />
              <Text className="text-sm font-bold text-black">{property.bedrooms} Beds</Text>
            </View>
            <View className="w-[1px] h-10 bg-gray-200" />
            <View className="items-center flex-1">
              <Ionicons name="water-outline" size={24} color="#4B5563" className="mb-1" />
              <Text className="text-sm font-bold text-black">{property.bathrooms} Baths</Text>
            </View>
            <View className="w-[1px] h-10 bg-gray-200" />
            <View className="items-center flex-1">
              <Ionicons name="scan-outline" size={24} color="#4B5563" className="mb-1" />
              <Text className="text-sm font-bold text-black">{property.area_sqft} sqft</Text>
            </View>
          </View>

          {/* Description */}
          <Text className="text-xl font-bold text-black mb-3">Overview</Text>
          <Text className="text-base text-gray-600 leading-relaxed">
            {property.description}
          </Text>

          {/* Agent Contact Card */}
          <View className="mt-8 bg-gray-50 p-4 rounded-2xl flex-row items-center border border-gray-100 shadow-sm">
            <View className="w-12 h-12 bg-blue-100 rounded-full items-center justify-center">
              <Ionicons name="person" size={24} color="#3B82F6" />
            </View>
            <View className="flex-1 ml-4">
              <Text className="text-base font-bold text-black">Property Agent</Text>
              <Text className="text-sm text-gray-500 font-medium">Available for queries</Text>
            </View>
            <TouchableOpacity 
              onPress={() => {
                const url = `whatsapp://send?phone=918149117998&text=Hi!%20I%20am%20interested%20in%20your%20property:%20${encodeURIComponent(property.title)}`;
                Linking.openURL(url).catch(() => {
                  Alert.alert("Error", "Make sure WhatsApp is installed on your device.");
                });
              }}
              className="bg-green-500 w-12 h-12 rounded-full items-center justify-center shadow-sm"
            >
              <Ionicons name="logo-whatsapp" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Map Location */}
          {property.latitude && property.longitude && (
            <View className="mt-8 mb-4">
              <Text className="text-xl font-bold text-black mb-3">Location</Text>
              <View className="h-48 w-full rounded-2xl overflow-hidden shadow-sm border border-gray-100">
                <MapView
                  style={{ flex: 1 }}
                  initialRegion={{
                    latitude: Number(property.latitude),
                    longitude: Number(property.longitude),
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                  scrollEnabled={false}
                  zoomEnabled={false}
                >
                  <Marker
                    coordinate={{
                      latitude: Number(property.latitude),
                      longitude: Number(property.longitude),
                    }}
                    title={property.title}
                  />
                </MapView>
              </View>
            </View>
          )}

        </View>
      </ScrollView>

      {/* Sticky Bottom Footer */}
      <View className="absolute bottom-0 left-0 right-0 bg-white/95 px-6 py-4 flex-row items-center justify-between border-t border-gray-100 shadow-xl pb-8">
        <View>
          <Text className="text-sm font-medium text-gray-500 mb-0.5">Rent Price</Text>
          <Text className="text-2xl font-bold text-black">
            ₹{property.price.toLocaleString("en-IN")}{" "}
            <Text className="text-base font-medium text-gray-500">/ mo</Text>
          </Text>
        </View>
        <TouchableOpacity 
          onPress={() => router.push({ pathname: '/(root)/properties/book/[id]', params: { id: property.id } })}
          className="bg-black px-8 py-4 rounded-full shadow-md"
        >
          <Text className="text-white font-bold text-lg">Rent Now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
