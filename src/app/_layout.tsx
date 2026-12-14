import { useEffect, useState } from 'react';
import { View, Image, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { Stack, SplashScreen, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../context/AuthContext';
import { BooksProvider } from '../context/BooksContext';
import { ShelfProvider } from '../context/ShelfContext';
import { ReadingProvider } from '../context/ReadingContext';
import { useAuth } from '../hooks/useAuth';

// Keep native splash visible until custom loading checks pass
SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { user, authLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // Send signed-out users to login, and signed-in users away from it.
  useEffect(() => {
    if (authLoading) return;
    const inAuthGroup = segments[0] === '(auth)';
    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [user, authLoading, segments, router]);

  if (authLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#E07A3F" />
      </View>
    );
  }

  // The Stack gives addBook and book/[id] a header they can configure.
  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    async function prepareApp() {
      try {
        // Perform initial resources loading (fonts, auth check, data sync) here
        await new Promise((resolve) => setTimeout(resolve, 2000));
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
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="small" color="#9C6B43" style={styles.spinner} />
          <Text style={styles.loadingText}>Loading your library...</Text>
          <Text style={styles.versionText}>v1.0</Text>
        </View>
      </View>
    );
  }

  return (
    <AuthProvider>
      <BooksProvider>
        <ShelfProvider>
          <ReadingProvider>
            <StatusBar style="auto" />
            <RootNavigator />
          </ReadingProvider>
        </ShelfProvider>
      </BooksProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F1E7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  loaderContainer: {
    position: 'absolute',
    bottom: '12%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    marginBottom: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#8B6B50',
    fontFamily: 'System',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  versionText: {
    fontSize: 11,
    color: '#A08065',
    opacity: 0.8,
  },
});