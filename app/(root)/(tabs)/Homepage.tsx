import { useAuth } from "@clerk/expo";
import React, { useState, useEffect, useCallback } from "react";
import {
  Text,
  TouchableOpacity,
  View,
  FlatList,
  TextInput,
  Image,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
  Alert
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUserStore } from "@/store/userStore";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { createClerkSupabaseClient } from "@/utils/supabase";

const DUMMY_PROPERTIES = [
  {
    id: "1",
    title: "Modern Glass Villa",
    city: "Mumbai, MH",
    price: 150000,
    rating: 4.9,
    imageUrl: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=2075&auto=format&fit=crop",
  },
  {
    id: "2",
    title: "Luxury Penthouse",
    city: "Bengaluru, KA",
    price: 85000,
    rating: 5.0,
    imageUrl: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=2070&auto=format&fit=crop",
  },
  {
    id: "3",
    title: "Cozy Hilltop Cabin",
    city: "Manali, HP",
    price: 35000,
    rating: 4.7,
    imageUrl: "https://images.unsplash.com/photo-1449844908441-8829872d2607?q=80&w=2070&auto=format&fit=crop",
  },
  {
    id: "4",
    title: "Seaview Estate",
    city: "Goa",
    price: 120000,
    rating: 4.8,
    imageUrl: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=2070&auto=format&fit=crop",
  },
  {
    id: "5",
    title: "Minimalist City Loft",
    city: "Delhi, NCR",
    price: 45000,
    rating: 4.6,
    imageUrl: "https://images.unsplash.com/photo-1502672260266-1c1e525044c7?q=80&w=1980&auto=format&fit=crop",
  },
];

export default function Homepage() {
  const { signOut, getToken } = useAuth();
  const { user, clearUser } = useUserStore();
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const [properties, setProperties] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchProperties = async () => {
    try {
      const supabase = createClerkSupabaseClient(getToken);
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProperties(data || []);
    } catch (err: any) {
      console.error("Error fetching properties:", err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProperties();
    setRefreshing(false);
  }, []);

  const seedDatabase = async () => {
    if (!user) {
      Alert.alert("Error", "You must be logged in to seed the database.");
      return;
    }
    
    setIsLoading(true);
    try {
      const supabase = createClerkSupabaseClient(getToken);
      const seedData = DUMMY_PROPERTIES.map(p => ({
        owner_clerk_id: user.clerk_id,
        title: p.title,
        city: p.city,
        price: p.price,
        images: [p.imageUrl],
        description: `A beautiful property located in ${p.city}.`,
        type: p.price > 80000 ? "Villa" : "Apartment",
        bedrooms: Math.floor(Math.random() * 3) + 2,
        bathrooms: Math.floor(Math.random() * 2) + 1,
        area_sqft: Math.floor(Math.random() * 2000) + 800,
        is_featured: p.rating > 4.8,
        is_sold: false
      }));

      const { error } = await supabase.from('properties').insert(seedData);
      if (error) throw error;

      Alert.alert("Success", "Dummy data uploaded to the database successfully!");
      fetchProperties();
    } catch (err: any) {
      Alert.alert("Seeding Error", err.message);
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    clearUser();
    await signOut();
  };

  const filteredProperties = properties.filter(
    (prop) =>
      prop.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prop.city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderHeader = () => (
    <View className="px-5 pt-4 pb-2">
      {/* User Greeting & Header Row */}
      <View className="flex-row items-center justify-between mb-8">
        <View>
          <Text className="text-gray-500 text-sm mb-1 font-medium">
            Good Morning 👋
          </Text>
          <Text className="text-2xl font-bold text-black tracking-tight">
            {user?.first_name
              ? `${user.first_name} ${user.last_name ?? ""}`
              : "Guest User"}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/(root)/Profile')}
          className="w-12 h-12 bg-gray-100 rounded-full items-center justify-center border border-gray-200 shadow-sm"
          activeOpacity={0.7}
        >
          {user?.avatar_url ? (
            <Image
              source={{ uri: user.avatar_url }}
              className="w-11 h-11 rounded-full"
            />
          ) : (
            <Ionicons name="person" size={20} color="#1A1A1A" />
          )}
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View className="flex-row items-center bg-[#1A1A1A] rounded-full px-5 h-16 shadow-sm mb-10">
        <Ionicons
          name="search"
          size={20}
          color="#FFFFFF"
          className="opacity-80"
        />
        <TextInput
          className="flex-1 text-white text-base font-bold ml-3"
          placeholder="Search for properties..."
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={setSearchQuery}
          selectionColor="#FFFFFF"
        />
        <TouchableOpacity
          className="w-10 h-10 bg-white/20 rounded-full items-center justify-center ml-2"
          activeOpacity={0.7}
        >
          <Ionicons name="options" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Recommended Section */}
      {searchQuery.length === 0 && (
      <View className="mb-10">
        <View className="flex-row items-center justify-between mb-5">
          <Text className="text-xl font-bold text-black tracking-tight">
            Recently Added
          </Text>
            <TouchableOpacity activeOpacity={0.7}>
              <Text className="text-sm font-bold text-blue-600">See All</Text>
            </TouchableOpacity>
          </View>

          {properties.length === 0 && !isLoading ? (
             <View className="bg-blue-50 rounded-3xl p-6 items-center justify-center border border-blue-100">
               <Ionicons name="cloud-upload" size={40} color="#3B82F6" className="mb-3" />
               <Text className="text-blue-800 font-bold text-lg mb-1 text-center">Your Feed is Empty!</Text>
               <Text className="text-blue-600 text-center mb-4">Upload the dummy data to your live database to get started.</Text>
               <TouchableOpacity 
                 className="bg-blue-600 px-6 py-3 rounded-full"
                 onPress={seedDatabase}
               >
                 <Text className="text-white font-bold">Upload Dummy Data</Text>
               </TouchableOpacity>
             </View>
          ) : (
            <FlatList
              data={properties.slice(0, 3)}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => `rec-${item.id}`}
              contentContainerStyle={{ paddingRight: 20 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => router.push({ pathname: '/(root)/properties/[id]', params: { id: item.id } })}
                  activeOpacity={0.9}
                  className="mr-5 w-[260px] bg-white rounded-[32px] p-3 shadow-sm border border-gray-100"
                >
                  <Image
                    source={{ uri: item.images?.[0] || 'https://via.placeholder.com/300' }}
                    className="w-full h-44 rounded-3xl mb-4 bg-gray-200"
                  />
                  <View className="absolute top-6 right-6 bg-white/90 px-2.5 py-1 rounded-full flex-row items-center shadow-sm">
                    <Ionicons name="star" size={12} color="#FBBF24" />
                    <Text className="text-xs font-bold text-black ml-1">
                      4.9
                    </Text>
                  </View>
                  <View className="px-3 pb-2">
                    <Text
                      className="text-lg font-bold text-black mb-1.5"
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
                    <Text className="text-lg font-bold text-black">
                      ₹{item.price.toLocaleString("en-IN")}{" "}
                      <Text className="text-sm font-medium text-gray-500">
                        / month
                      </Text>
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      )}

      {/* Featured Header */}
      {properties.length > 0 && (
        <View className="flex-row items-center justify-between mb-5">
          <Text className="text-xl font-bold text-black tracking-tight">
            {searchQuery.length > 0 ? "Search Results" : "All Properties"}
          </Text>
          {searchQuery.length === 0 && (
            <TouchableOpacity activeOpacity={0.7}>
              <Text className="text-sm font-bold text-blue-600">See All</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-[#FAFAFA]" edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FAFAFA" />
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#1A1A1A" />
        </View>
      ) : (
        <FlatList
          data={filteredProperties}
          keyExtractor={(item) => `feat-${item.id}`}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={renderHeader()}
          contentContainerStyle={{ paddingBottom: 120 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1A1A1A" />
          }
          ListEmptyComponent={() => (
            properties.length > 0 ? (
              <View className="flex-1 items-center justify-center pt-10">
                <Ionicons name="search-outline" size={48} color="#D1D5DB" />
                <Text className="text-lg font-bold text-gray-400 mt-4">No properties found</Text>
              </View>
            ) : null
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
                  <View className="flex-row items-center bg-yellow-50 px-2 py-1 rounded-full">
                    <Ionicons name="star" size={12} color="#FBBF24" />
                    <Text className="text-xs font-bold text-yellow-700 ml-1">
                      4.9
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
