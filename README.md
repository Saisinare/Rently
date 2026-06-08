# Rently 🏡

Rently is a modern, premium Real Estate application built for iOS and Android. It allows renters to discover, save, and book properties, while empowering landlords to easily publish their listings with high-resolution images and precise GPS map locations.

## 📸 Screenshots

<p align="center">
  <img src="images/Homepage.jpeg" width="200" />
  <img src="images/PropertyDetail.jpeg" width="200" />
  <img src="images/BookedProperties.jpeg" width="200" />
  <img src="images/saved.jpeg" width="200" />
  <img src="images/profile.jpeg" width="200" />
  <img src="images/addProperty.jpeg" width="200" />
  <img src="images/SIgnin.jpeg" width="200" />
  <img src="images/SignUp.jpeg" width="200" />
  <img src="images/Payment.jpeg" width="200" />
  <img src="images/RazorpayScreen.jpeg" width="200" />
</p>

## ✨ Features

- **Secure Authentication**: User sign-up and login powered by Clerk.
- **Dynamic Property Feed**: Explore available rentals with real-time search filtering.
- **Interactive Maps**: Native map integrations to see exactly where a property is located.
- **Save Favorites**: Like properties and view them later in your dedicated Save tab.
- **Secure Checkout**: Seamlessly select Check-in/Check-out dates and pay a 10% advance securely via Razorpay.
- **Rentals Dashboard**: Track all your past bookings and payment receipts.
- **Landlord Portal**: Upgrade to an admin account to seamlessly upload images to Supabase and publish new property listings instantly.
- **Agent Contact**: Instantly open a WhatsApp chat with the property agent.

## 🛠️ Tech Stack

- **Framework**: [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/) (Expo Router)
- **Styling**: [NativeWind](https://www.nativewind.dev/) (Tailwind CSS for React Native)
- **Authentication**: [Clerk](https://clerk.com/)
- **Database & Storage**: [Supabase](https://supabase.com/) (PostgreSQL & Supabase Storage)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Payments**: Razorpay (via Secure WebView Bridge)
- **Maps**: `react-native-maps`

## 🚀 Getting Started

Follow these instructions to run the application locally on your machine.

### Prerequisites
- Node.js (v18 or higher)
- Expo Go app installed on your physical phone (iOS/Android), or a local Emulator/Simulator.

### 1. Installation
Clone the repository and install the dependencies:
```bash
npm install
```

### 2. Environment Variables
Create a `.env` file in the root directory and add your API keys:
```env
# Clerk Auth
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key

# Supabase
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_KEY=your_supabase_anon_key

# Razorpay (Test Mode)
EXPO_PUBLIC_RAZORPAY_KEY_ID=your_razorpay_key_id
EXPO_PUBLIC_RAZORPAY_KEY_SECRET=your_razorpay_secret
```

### 3. Database Setup (Supabase)
Ensure your Supabase project has the following tables configured with Row Level Security (RLS) enabled:
1. `users` (id, clerk_id, email, first_name, last_name, avatar_url, is_admin)
2. `properties` (id, owner_clerk_id, title, description, price, city, latitude, longitude, images array)
3. `saved_properties` (id, user_clerk_id, property_id)
4. `bookings` (id, property_id, renter_clerk_id, start_date, end_date, total_price, advance_paid, razorpay_payment_id)

You will also need a public Supabase Storage bucket named `property_images` for photo uploads.

### 4. Run the App
Start the Expo development server:
```bash
npx expo start -c
```
Once the server starts, you can:
- **Scan the QR Code** using the Expo Go app on your physical device.
- Press `i` to open the iOS Simulator.
- Press `a` to open the Android Emulator.
