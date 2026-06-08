import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { createClerkSupabaseClient } from "@/utils/supabase";
import { useAuth } from "@clerk/expo";
import { useUserStore } from "@/store/userStore";
import { WebView } from 'react-native-webview';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function BookProperty() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { getToken } = useAuth();
  const { user } = useUserStore();
  
  const [property, setProperty] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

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
      } catch (err) {
        console.error("Error fetching property:", err);
      } finally {
        setIsLoading(false);
      }
    };

    if (id) fetchProperty();
  }, [id]);

  const advanceAmount = property ? Math.round(property.price * 0.1) : 0;
  
  const handlePaymentSuccess = async (paymentId: string) => {
    setIsProcessing(true);
    setShowPayment(false);
    
    try {
      const supabase = createClerkSupabaseClient(getToken);
      const { error } = await supabase.from('bookings').insert({
        property_id: property.id,
        renter_clerk_id: user?.clerk_id,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        total_price: property.price,
        advance_paid: advanceAmount,
        razorpay_payment_id: paymentId,
        status: 'confirmed'
      });

      if (error) throw error;
      
      Alert.alert("Payment Successful! 🎉", "Your 10% advance has been paid and the property is booked.");
      router.replace('/(root)/(tabs)/Rentals');
    } catch (err: any) {
      Alert.alert("Booking Failed", err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const razorpayHtml = `
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
      </head>
      <body style="background-color: #FAFAFA; display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100vh; margin: 0; font-family: sans-serif;">
        <h3 style="color: #333; margin-bottom: 10px;">Initializing Secure Payment...</h3>
        <p style="color: #666; font-size: 14px;">Do not close this window.</p>
        <script>
          var options = {
            "key": "${process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_SylHDaEkFwfIrz'}",
            "amount": "${advanceAmount * 100}",
            "currency": "INR",
            "name": "Rently",
            "description": "10% Advance for ${property?.title}",
            "theme": {
              "color": "#000000"
            },
            "handler": function (response) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'success', paymentId: response.razorpay_payment_id }));
            },
            "modal": {
              "ondismiss": function() {
                window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'dismiss' }));
              }
            }
          };
          var rzp = new Razorpay(options);
          rzp.open();
        </script>
      </body>
    </html>
  `;

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-[#FAFAFA] items-center justify-center">
        <ActivityIndicator size="large" color="#1A1A1A" />
      </SafeAreaView>
    );
  }

  if (showPayment) {
    return (
      <SafeAreaView className="flex-1 bg-[#FAFAFA]">
        <View className="flex-row items-center px-5 py-4 border-b border-gray-100 bg-white">
          <TouchableOpacity onPress={() => setShowPayment(false)} className="mr-4">
            <Ionicons name="close" size={28} color="#1A1A1A" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-black">Secure Checkout</Text>
        </View>
        <WebView 
          source={{ html: razorpayHtml }} 
          className="flex-1"
          onMessage={(event) => {
            try {
              const data = JSON.parse(event.nativeEvent.data);
              if (data.event === 'success') {
                handlePaymentSuccess(data.paymentId);
              } else if (data.event === 'dismiss') {
                setShowPayment(false);
                Alert.alert("Payment Cancelled", "You cancelled the payment process.");
              }
            } catch (e) {
              console.log("Error parsing webview message");
            }
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#FAFAFA]" edges={["top"]}>
      <View className="flex-row items-center px-5 py-4 bg-white border-b border-gray-100 shadow-sm z-10">
        <TouchableOpacity onPress={() => router.back()} className="mr-4 w-10 h-10 bg-gray-50 rounded-full items-center justify-center">
          <Ionicons name="chevron-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-black flex-1">Confirm Booking</Text>
      </View>

      <ScrollView className="flex-1 px-5 pt-6" contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        
        {/* Property Summary */}
        <Text className="text-lg font-bold text-black mb-3">Property Details</Text>
        <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 mb-6">
          <Text className="text-xl font-bold text-black mb-1">{property.title}</Text>
          <View className="flex-row items-center mb-4">
            <Ionicons name="location" size={16} color="#9CA3AF" />
            <Text className="text-base font-medium text-gray-500 ml-1.5">{property.city}</Text>
          </View>
          
          <View className="flex-row items-center justify-between pt-4 border-t border-gray-100">
            <Text className="text-base text-gray-600 font-medium">Monthly Rent</Text>
            <Text className="text-lg font-bold text-black">₹{property.price.toLocaleString('en-IN')}</Text>
          </View>
        </View>

        {/* Date Pickers */}
        <Text className="text-lg font-bold text-black mb-3">Rental Dates</Text>
        <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 mb-6 flex-row justify-between">
          <View className="flex-1 mr-2">
            <Text className="text-sm font-bold text-gray-500 mb-2">Check-in</Text>
            <TouchableOpacity 
              onPress={() => setShowStartPicker(true)}
              className="bg-gray-50 border border-gray-200 p-3 rounded-xl flex-row items-center"
            >
              <Ionicons name="calendar-outline" size={18} color="#4B5563" className="mr-2" />
              <Text className="text-black font-medium text-sm">{startDate.toLocaleDateString()}</Text>
            </TouchableOpacity>
          </View>
          <View className="flex-1 ml-2">
            <Text className="text-sm font-bold text-gray-500 mb-2">Check-out</Text>
            <TouchableOpacity 
              onPress={() => setShowEndPicker(true)}
              className="bg-gray-50 border border-gray-200 p-3 rounded-xl flex-row items-center"
            >
              <Ionicons name="calendar-outline" size={18} color="#4B5563" className="mr-2" />
              <Text className="text-black font-medium text-sm">{endDate.toLocaleDateString()}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {showStartPicker && (
          <DateTimePicker
            value={startDate}
            mode="date"
            minimumDate={new Date()}
            onChange={(event, date) => {
              setShowStartPicker(false);
              if (date) setStartDate(date);
            }}
          />
        )}
        {showEndPicker && (
          <DateTimePicker
            value={endDate}
            mode="date"
            minimumDate={startDate}
            onChange={(event, date) => {
              setShowEndPicker(false);
              if (date) setEndDate(date);
            }}
          />
        )}

        {/* Payment Summary */}
        <Text className="text-lg font-bold text-black mb-3">Payment Summary</Text>
        <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 mb-6">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-base text-gray-600">Advance Required</Text>
            <Text className="text-base font-bold text-black">10%</Text>
          </View>
          
          <View className="flex-row items-center justify-between pt-4 border-t border-gray-100">
            <Text className="text-lg font-bold text-black">Total to Pay</Text>
            <Text className="text-2xl font-black text-blue-600">₹{advanceAmount.toLocaleString('en-IN')}</Text>
          </View>
        </View>

        <View className="bg-blue-50 p-4 rounded-2xl flex-row items-start mb-6">
          <Ionicons name="shield-checkmark" size={20} color="#2563EB" className="mr-3 mt-0.5" />
          <Text className="flex-1 text-sm text-blue-800 leading-relaxed">
            Your 10% advance secures this property. The remaining balance will be due upon move-in or lease signing. Payments are securely processed via Razorpay.
          </Text>
        </View>

      </ScrollView>

      {/* Footer */}
      <View className="absolute bottom-0 left-0 right-0 bg-white/95 px-6 py-4 border-t border-gray-100 shadow-xl pb-6">
        <TouchableOpacity 
          onPress={() => setShowPayment(true)}
          disabled={isProcessing}
          className="bg-black py-4 rounded-full shadow-md items-center justify-center flex-row"
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="lock-closed" size={18} color="#FFFFFF" className="mr-2" />
              <Text className="text-white font-bold text-lg">Pay ₹{advanceAmount.toLocaleString('en-IN')}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
