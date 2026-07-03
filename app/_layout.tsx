import { SplashScreen, Stack } from 'expo-router';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '../src/context/ThemeContext';
import '../global.css';

// 1. Dizemos ao sistema (Android/iOS) para NÃO esconder a imagem da splash screen ainda
SplashScreen.preventAutoHideAsync();

function AppContent() {
  const { isDarkMode } = useTheme();

  useEffect(() => {
    // 2. Quando esta função correr, significa que o App já está 100% pronto na memória.
    // Agora sim, podemos esconder a splash screen suavemente.
    async function esconderSplashScreen() {
      try {
        await SplashScreen.hideAsync();
      } catch (e) {
        console.warn("Erro ao esconder a splash screen:", e);
      }
    }

    esconderSplashScreen();
  }, []);

  return (
    <>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}