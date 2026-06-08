import { useSignIn, useAuth, useUser } from "@clerk/expo";
import { Link, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import "../../global.css";
import { useUserStore } from "@/store/userStore";

// ── Types ─────────────────────────────────────────────────────────────────────
interface FormErrors {
  email?: string;
  password?: string;
  general?: string;
}

// ── Validation Helpers ────────────────────────────────────────────────────────
const isValidEmail = (value: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const validateForm = (email: string, password: string): FormErrors => {
  const errors: FormErrors = {};

  if (!email.trim()) {
    errors.email = "Email is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }

  return errors;
};

// ── Component ─────────────────────────────────────────────────────────────────
export default function SignInScreen() {
  // FIX 1: Removed `navigation` prop (typed as any) — use router.back() instead.
  // FIX 2: Destructure `errors` (ClerkAPIError[]) and `fetchStatus` from useSignIn().
  //        Removed alias `errors: clerkErrors` — the original alias was misleading
  //        and used with a non-existent `.fields.identifier` shape.
  const { signIn, errors: clerkErrors, fetchStatus } = useSignIn();
  const { getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const { fetchAndSyncUser } = useUserStore();

  const router = useRouter();

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errors, setErrors] = useState<FormErrors>({});
  // FIX 3: Removed `loading` state entirely. Clerk's `fetchStatus` replaces it
  //        (requirement 6). Using two sources of loading truth caused a bug where
  //        the button would never re-enable because setLoading(false) was never called.
  const [touched, setTouched] = useState<{ email: boolean; password: boolean }>({
    email: false,
    password: false,
  });

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (touched.email) {
      setErrors((prev) => ({
        ...prev,
        email:
          isValidEmail(value) || !value.trim()
            ? undefined
            : "Enter a valid email address.",
        general: undefined,
      }));
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (touched.password) {
      setErrors((prev) => ({
        ...prev,
        password:
          value.length >= 6 || !value
            ? undefined
            : "Password must be at least 6 characters.",
        general: undefined,
      }));
    }
  };

  const handleSignIn = async () => {
    setTouched({ email: true, password: true });

    const validationErrors = validateForm(email, password);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    try {
      await signIn.password({
        emailAddress: email.trim(),
        password,
      });

  await signIn.finalize();

if (signIn.status === "complete") {
  // Sync user to Supabase before navigating
  if (clerkUser) {
    await fetchAndSyncUser(getToken, {
      id: clerkUser.id,
      emailAddresses: clerkUser.emailAddresses.map((e) => ({
        emailAddress: e.emailAddress,
      })),
      firstName: clerkUser.firstName,
      lastName: clerkUser.lastName,
      imageUrl: clerkUser.imageUrl,
    });
  }
  router.replace("/(root)/(tabs)/Homepage");
} else {
  console.log("Sign-in not complete:", signIn.status);
}
    } catch (err: any) {
      // Catches unexpected non-Clerk errors (network failure, etc.)
      setErrors({
        general: err?.message ?? "Something went wrong. Please try again.",
      });
    }
  };

  // Derive a human-readable Clerk error for a specific field.
  // FIX 6: clerkErrors is ClerkAPIError[] — there is no `.fields.identifier`
  //        property. The correct approach is to filter by `meta?.paramName`
  //        or just show the first error message for that field.
const clerkEmailError =
  typeof clerkErrors?.fields?.identifier === "object"
    ? clerkErrors.fields.identifier?.message
    : clerkErrors?.fields?.identifier;

const clerkPasswordError =
  typeof clerkErrors?.fields?.password === "object"
    ? clerkErrors.fields.password?.message
    : clerkErrors?.fields?.password;

const clerkGeneralError = clerkErrors?.global ?? null;

  const isFetching = fetchStatus === "fetching";

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back Button */}
          <View className="px-5 pt-4">
            <TouchableOpacity
              onPress={() => router.back()}
              className="w-11 h-11 bg-black rounded-2xl items-center justify-center"
            >
              <Text className="text-white text-lg font-semibold">‹</Text>
            </TouchableOpacity>
          </View>

          {/* Header */}
          <View className="px-5 mt-8 mb-10">
            <Text className="text-4xl font-bold text-black tracking-tight">
              Welcome{"\n"}Back!
            </Text>
            <Text className="text-gray-400 text-sm mt-2 leading-5">
              Sign In To Your Account To{"\n"}Continue
            </Text>
          </View>

          {/* General / server error banner */}
{errors.general ? (
  <View className="mx-5 mb-4 bg-red-50 border border-red-200 rounded-2xl px-4 py-3">
    <Text className="text-red-500 text-sm text-center">
      {errors.general}
    </Text>
  </View>
) : null}

          {/* Form */}
          {/* FIX 7: The original email <View> was never closed — the password field
              was incorrectly nested inside it. Each field is now its own closed
              <View> block. */}
          <View className="px-5 gap-y-4">

            {/* Email Field */}
            <View>
              <View
                className={`bg-gray-100 rounded-2xl px-4 h-14 flex-row items-center ${
                  errors.email || clerkEmailError ? "border border-red-400" : ""
                }`}
              >
                <TextInput
                  className="flex-1 text-black text-base"
                  placeholder="Email Address"
                  placeholderTextColor="#9ca3af"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={handleEmailChange}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, email: true }));
                    const errs = validateForm(email, password);
                    setErrors((prev) => ({ ...prev, email: errs.email }));
                  }}
                />
              </View>
              {/* FIX 8: Show either local validation error or Clerk field error */}
              {(errors.email || clerkEmailError) ? (
                <Text className="text-red-400 text-xs mt-1 ml-1">
                  {errors.email ?? clerkEmailError}
                </Text>
              ) : null}
            </View>
            {/* ↑ FIX 7: This </View> was missing in the original — the tag was
                never closed, causing the password field to be nested inside. */}

            {/* Password Field */}
            <View>
              <View
                className={`bg-gray-100 rounded-2xl px-4 h-14 flex-row items-center ${
                  errors.password || clerkPasswordError ? "border border-red-400" : ""
                }`}
              >
                <TextInput
                  className="flex-1 text-black text-base"
                  placeholder="Password"
                  placeholderTextColor="#9ca3af"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={handlePasswordChange}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, password: true }));
                    const errs = validateForm(email, password);
                    setErrors((prev) => ({ ...prev, password: errs.password }));
                  }}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  className="ml-2"
                >
                  <Text className="text-base">
                    {showPassword ? "🙈" : "🐵"}
                  </Text>
                </TouchableOpacity>
              </View>
              {(errors.password || clerkPasswordError) ? (
                <Text className="text-red-400 text-xs mt-1 ml-1">
                  {errors.password ?? clerkPasswordError}
                </Text>
              ) : null}
            </View>

            {/* Forgot Password */}
            <View className="items-end">
              <TouchableOpacity>
                <Text className="text-gray-400 text-sm font-medium">
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            </View>

          </View>

          {/* Sign In Button */}
          <View className="px-5 mt-8">
            <TouchableOpacity
              className={`rounded-2xl h-14 items-center justify-center ${
                isFetching ? "bg-gray-700" : "bg-black"
              }`}
              activeOpacity={0.85}
              onPress={handleSignIn}
              disabled={isFetching}
            >
              {/* FIX 9: Use Clerk's fetchStatus instead of local `loading` state */}
              {isFetching ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white text-base font-semibold">
                  Sign In
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View className="flex-row items-center px-5 mt-8">
            <View className="flex-1 h-px bg-gray-200" />
            <Text className="text-gray-400 text-xs mx-3">
              • Or Continue with •
            </Text>
            <View className="flex-1 h-px bg-gray-200" />
          </View>

          {/* Social Buttons */}
          <View className="flex-row justify-center gap-x-4 px-5 mt-6">
            <TouchableOpacity
              className="w-20 h-16 bg-gray-100 rounded-2xl items-center justify-center"
              activeOpacity={0.75}
            >
              <Text className="text-2xl font-bold text-black">G</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="w-20 h-16 bg-black rounded-2xl items-center justify-center"
              activeOpacity={0.75}
            >
              <Text className="text-2xl font-bold text-white">f</Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View className="items-center mt-8 pb-6 px-5">
            <Text className="text-gray-400 text-xs text-center leading-5">
              Don't have an account?{" "}
              <Link
                href="/(auth)/Signup"
                className="text-black font-bold underline"
              >
                Sign Up
              </Link>
            </Text>

            <Text className="text-gray-400 text-xs text-center mt-4 leading-5">
              By Continuing You Confirm That You{"\n"}Agree With Our{" "}
              <Text className="text-black font-bold underline">
                Terms And Condition
              </Text>
            </Text>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}