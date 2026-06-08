import { useAuth, useUser } from "@clerk/expo";
import { Redirect, Slot } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { useUserStore } from "@/store/userStore";

export default function AuthRoutesLayout() {
  const { isSignedIn, isLoaded, getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const { fetchAndSyncUser, isLoading: isSyncing, user: supabaseUser } = useUserStore();

  // Sync user to Supabase whenever signed-in user is available
  useEffect(() => {
    if (isSignedIn && clerkUser && !supabaseUser) {
      fetchAndSyncUser(getToken, {
        id: clerkUser.id,
        emailAddresses: clerkUser.emailAddresses.map((e) => ({
          emailAddress: e.emailAddress,
        })),
        firstName: clerkUser.firstName,
        lastName: clerkUser.lastName,
        imageUrl: clerkUser.imageUrl,
      });
    }
  }, [isSignedIn, clerkUser, supabaseUser]);

  if (!isLoaded) {
    return null;
  }

  if (!isSignedIn) {
    return <Redirect href={"/(auth)/Signin"} />;
  }

  // Show loading while syncing user to Supabase
  if (isSyncing && !supabaseUser) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#fff" }}>
        <ActivityIndicator size="large" color="#1A1A1A" />
      </View>
    );
  }

  return <Slot screenOptions={{ headerShown: false }} />;
}
