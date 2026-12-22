import { StickNoBills_700Bold } from '@expo-google-fonts/stick-no-bills/700Bold';
import { Yaldevi_500Medium } from '@expo-google-fonts/yaldevi/500Medium';
import { Yaldevi_700Bold } from '@expo-google-fonts/yaldevi/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { play, syncMusic } from '../feel';
import { useSave } from '../store';
import { useTheme } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Layout() {
  const [loaded, failed] = useFonts({ StickNoBills_700Bold, Yaldevi_500Medium, Yaldevi_700Bold });
  const [intro, setIntro] = useState(true);
  const { sky } = useTheme();
  const { night } = useSave();
  const ready = loaded || failed;

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    if (Platform.OS !== 'web') play('trumpet'); // browsers stay silent until the first touch, see below
    const end = setTimeout(() => setIntro(false), 1900);
    return () => clearTimeout(end);
  }, [ready]);
  useEffect(() => {
    if (!intro && Platform.OS !== 'web') syncMusic();
  }, [intro]);

  if (!ready) return null;
  return (
    // any first touch may start the music, which is the only way browsers allow it
    <View style={{ flex: 1, backgroundColor: sky }} onStartShouldSetResponderCapture={() => (syncMusic(), false)}>
      <StatusBar style={intro || night ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: sky } }}>
        <Stack.Screen name="play/[id]" options={{ gestureEnabled: false }} />
      </Stack>
      {intro && (
        <Animated.View exiting={FadeOut.duration(450)} style={[StyleSheet.absoluteFill, { backgroundColor: '#070B12' }]}>
          <Pressable accessibilityLabel="Irawana Studios" onPress={() => setIntro(false)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <Image source={require('../../assets/studio.jpg')} resizeMode="contain" style={{ width: '170%', maxWidth: 1100, aspectRatio: 16 / 9 }} />
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}
