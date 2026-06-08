import React, { useState } from "react";
import { View, Text, StatusBar, TextInput, ScrollView, TouchableOpacity, Image, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from 'expo-image-picker';
import { decode } from 'base64-arraybuffer';
import { useAuth } from '@clerk/expo';
import { useUserStore } from '@/store/userStore';
import { createClerkSupabaseClient } from '@/utils/supabase';
import { useRouter } from 'expo-router';

export default function AddProperty() {
  const { getToken } = useAuth();
  const { user } = useUserStore();
  const router = useRouter();

  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    type: "Apartment",
    bedrooms: "",
    bathrooms: "",
    area_sqft: "",
    address: "",
    city: "",
    latitude: "",
    longitude: "",
  });

  const [images, setImages] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const pickImages = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsMultipleSelection: true,
      selectionLimit: 5,
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled) {
      setImages([...images, ...result.assets]);
    }
  };

  const removeImage = (index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    setImages(newImages);
  };

  const uploadImages = async () => {
    const uploadedUrls: string[] = [];
    if (!user) return uploadedUrls;

    const supabase = createClerkSupabaseClient(getToken);

    for (const asset of images) {
      if (!asset.base64) continue;
      
      const fileExt = asset.uri.split('.').pop() || 'jpg';
      const fileName = `${user.clerk_id}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('property_images')
        .upload(fileName, decode(asset.base64), {
          contentType: `image/${fileExt === 'png' ? 'png' : 'jpeg'}`,
          upsert: false
        });

      if (error) {
        throw new Error(`Failed to upload image: ${error.message}`);
      }

      const { data: publicUrlData } = supabase.storage
        .from('property_images')
        .getPublicUrl(data.path);

      uploadedUrls.push(publicUrlData.publicUrl);
    }
    return uploadedUrls;
  };

  const handleSubmit = async () => {
    if (!form.title || !form.price || !form.city) {
      Alert.alert("Error", "Please fill in all required fields (Title, Price, City).");
      return;
    }

    if (!user) {
      Alert.alert("Error", "You must be logged in to add a property.");
      return;
    }

    setIsLoading(true);
    try {
      const uploadedUrls = await uploadImages();
      const supabase = createClerkSupabaseClient(getToken);
      
      const { error } = await supabase.from('properties').insert({
        owner_clerk_id: user.clerk_id,
        title: form.title,
        description: form.description,
        price: parseFloat(form.price) || 0,
        type: form.type,
        bedrooms: parseInt(form.bedrooms) || 0,
        bathrooms: parseInt(form.bathrooms) || 0,
        area_sqft: parseInt(form.area_sqft) || 0,
        address: form.address,
        city: form.city,
        latitude: parseFloat(form.latitude) || null,
        longitude: parseFloat(form.longitude) || null,
        images: uploadedUrls,
        is_featured: false,
        is_sold: false,
      });

      if (error) throw error;

      Alert.alert("Success", "Property added successfully!");
      router.back();
    } catch (err: any) {
      Alert.alert("Submission Failed", err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const updateForm = (key: string, value: string) => {
    setForm({ ...form, [key]: value });
  };

  return (
    <SafeAreaView className="flex-1 bg-[#FAFAFA]" edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FAFAFA" />
      
      {/* Header */}
      <View className="flex-row items-center px-5 pt-4 pb-4 bg-white border-b border-gray-100 shadow-sm z-10">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="close" size={28} color="#1A1A1A" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-black tracking-tight flex-1">Add Property</Text>
        <TouchableOpacity 
          onPress={handleSubmit} 
          disabled={isLoading}
          className={`bg-black px-5 py-2 rounded-full ${isLoading ? 'opacity-50' : ''}`}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text className="text-white font-bold">Publish</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 px-5 pt-6" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        
        {/* Images Section */}
        <Text className="text-lg font-bold text-black mb-3">Photos</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-6">
          {images.map((img, idx) => (
            <View key={idx} className="relative mr-4">
              <Image source={{ uri: img.uri }} className="w-32 h-32 rounded-2xl bg-gray-200" />
              <TouchableOpacity 
                className="absolute top-2 right-2 bg-black/50 w-8 h-8 rounded-full items-center justify-center"
                onPress={() => removeImage(idx)}
              >
                <Ionicons name="trash" size={16} color="white" />
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity 
            className="w-32 h-32 bg-gray-100 rounded-2xl border-2 border-dashed border-gray-300 items-center justify-center"
            onPress={pickImages}
          >
            <Ionicons name="camera" size={32} color="#9CA3AF" />
            <Text className="text-gray-500 font-medium mt-2">Add Photos</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Form Fields */}
        <Text className="text-lg font-bold text-black mb-3">Property Details</Text>
        
        <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 mb-6">
          <Text className="text-sm font-bold text-gray-500 mb-1">Title *</Text>
          <TextInput 
            className="border-b border-gray-200 pb-2 mb-4 text-base text-black font-medium"
            placeholder="Modern Glass Villa"
            value={form.title}
            onChangeText={(t) => updateForm('title', t)}
          />

          <Text className="text-sm font-bold text-gray-500 mb-1">Price per month (₹) *</Text>
          <TextInput 
            className="border-b border-gray-200 pb-2 mb-4 text-base text-black font-medium"
            placeholder="45000"
            keyboardType="numeric"
            value={form.price}
            onChangeText={(t) => updateForm('price', t)}
          />

          <Text className="text-sm font-bold text-gray-500 mb-1">City *</Text>
          <TextInput 
            className="border-b border-gray-200 pb-2 mb-4 text-base text-black font-medium"
            placeholder="Mumbai, MH"
            value={form.city}
            onChangeText={(t) => updateForm('city', t)}
          />

          <View className="flex-row justify-between mb-4">
            <View className="w-[48%]">
              <Text className="text-sm font-bold text-gray-500 mb-1">Latitude</Text>
              <TextInput 
                className="border-b border-gray-200 pb-2 text-base text-black font-medium"
                placeholder="18.9220"
                keyboardType="numeric"
                value={form.latitude}
                onChangeText={(t) => updateForm('latitude', t)}
              />
            </View>
            <View className="w-[48%]">
              <Text className="text-sm font-bold text-gray-500 mb-1">Longitude</Text>
              <TextInput 
                className="border-b border-gray-200 pb-2 text-base text-black font-medium"
                placeholder="72.8347"
                keyboardType="numeric"
                value={form.longitude}
                onChangeText={(t) => updateForm('longitude', t)}
              />
            </View>
          </View>

          <Text className="text-sm font-bold text-gray-500 mb-1">Description</Text>
          <TextInput 
            className="border-b border-gray-200 pb-2 mb-4 text-base text-black font-medium"
            placeholder="Describe the property..."
            multiline
            numberOfLines={3}
            value={form.description}
            onChangeText={(t) => updateForm('description', t)}
          />
        </View>

        <Text className="text-lg font-bold text-black mb-3">Features</Text>
        <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 mb-6 flex-row flex-wrap justify-between">
          
          <View className="w-[48%] mb-4">
            <Text className="text-sm font-bold text-gray-500 mb-1">Type</Text>
            <TextInput 
              className="border-b border-gray-200 pb-2 text-base text-black font-medium"
              placeholder="Apartment"
              value={form.type}
              onChangeText={(t) => updateForm('type', t)}
            />
          </View>

          <View className="w-[48%] mb-4">
            <Text className="text-sm font-bold text-gray-500 mb-1">Area (sqft)</Text>
            <TextInput 
              className="border-b border-gray-200 pb-2 text-base text-black font-medium"
              placeholder="1200"
              keyboardType="numeric"
              value={form.area_sqft}
              onChangeText={(t) => updateForm('area_sqft', t)}
            />
          </View>

          <View className="w-[48%] mb-4">
            <Text className="text-sm font-bold text-gray-500 mb-1">Bedrooms</Text>
            <TextInput 
              className="border-b border-gray-200 pb-2 text-base text-black font-medium"
              placeholder="3"
              keyboardType="numeric"
              value={form.bedrooms}
              onChangeText={(t) => updateForm('bedrooms', t)}
            />
          </View>

          <View className="w-[48%] mb-4">
            <Text className="text-sm font-bold text-gray-500 mb-1">Bathrooms</Text>
            <TextInput 
              className="border-b border-gray-200 pb-2 text-base text-black font-medium"
              placeholder="2"
              keyboardType="numeric"
              value={form.bathrooms}
              onChangeText={(t) => updateForm('bathrooms', t)}
            />
          </View>

        </View>

      </ScrollView>
    </SafeAreaView>
  );
}
