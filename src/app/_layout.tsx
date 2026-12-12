import React, { useEffect, useState } from 'react';
import { View, Image, StyleSheet, ActivityIndicator, Text, Dimensions } from 'react-native';
import { Slot, SplashScreen } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../context/AuthContext';
// Import your other providers if used across screens, e.g.:
// import { BooksProvider } from '../context/BooksContext';
// import { ShelfProvider } from '../context/ShelfContext';
// import { ReadingProvider } from '../context/ReadingContext';
// Keep native splash visible until custom loading checks pass
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    async function prepareApp() {
      try {
        // Perform initial resources loading (fonts, auth check, data sync) here
        await new Promise(resolve => setTimeout(resolve, 2000)); // Simulating load
      } catch (error) {
        console.warn('Error during initialization:', error);
      } finally {
        setAppIsReady(true);
        await SplashScreen.hideAsync();
      }
    }

    prepareApp();
  }, []);

  if (!appIsReady) {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <Image
          source={require('../../assets/images/splash-icon.png')}
          style={styles.splashImage}
          resizeMode="cover"
        />
        {/* Subtle overlay loading indicator positioned right over the dots area */}
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="small" color="#9C6B43" style={styles.spinner} />
          <Text style={styles.loadingText}>Loading your library...</Text>
          <Text style={styles.versionText}>v1.0</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="auto" />
      <Slot />
    </>
  );
}

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F1E7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashImage: {
    position: 'absolute',
    width: width,
    height: height,
    top: 0,
    left: 0,
  },
  loaderContainer: {
    position: 'absolute',
    bottom: height * 0.12, // Aligns neatly with the text area at the bottom
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    marginBottom: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#8B6B50',
    fontFamily: 'System', // Replace with custom serif/font once loaded
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  versionText: {
    fontSize: 11,
    color: '#A08065',
    opacity: 0.8,
  },
});