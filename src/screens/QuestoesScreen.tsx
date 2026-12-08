import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { AlertCircle, Brain, Calendar, Play, RefreshCcw, Target } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { auth, db } from '../config/firebase';
import { useTheme } from '../context/ThemeContext';
import { calcularResumoCaderno } from '../services/progressoService';

export default function QuestoesScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const [usuarioAutenticado, setUsuarioAutenticado] = useState<any>(auth.currentUser);
  const [verificandoAuth, setVerificandoAuth] = useState(!auth.currentUser);
  const [loading, setLoading] = useState(true);
  const [sistemasLiberados, setSistemasLiberados] = useState(1);
  const [pendentesCaderno, setPendentesCaderno] = useState(0);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setUsuarioAutenticado(user);
      setVerificandoAuth(false);
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (verificandoAuth) return;
    if (!usuarioAutenticado) {
      setLoading(false);
      router.replace('/');
      return;
    }

    const docRef = doc(db, 'usuarios', usuarioAutenticado.uid);
    const unsubscribeSnapshot = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          const concluidos = data.regioes_concluidas || data.sistemas_concluidos || [];
          setSistemasLiberados(concluidos.length + 1);

          const resumoCaderno = calcularResumoCaderno(data.caderno_erros);
          setPendentesCaderno(resumoCaderno.pendentes);
        }
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar dados do treino:', error);
        setLoading(false);
      }
    );

    return () => unsubscribeSnapshot();
  }, [usuarioAutenticado, verificandoAuth]);

  const iniciarSimulado = () => {
    router.push('/quiz/simulado' as any);
  };

  const iniciarCadernoErros = () => {
    router.push('/quiz/caderno-erros' as any);
  };

  if (verificandoAuth || loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50 dark:bg-zinc-950">
        <ActivityIndicator size="large" color="#991b1b" />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-gray-50 dark:bg-zinc-950 pt-16 px-6">
      <View className="mb-8">
        <Text className="text-3xl font-bold text-gray-800 dark:text-zinc-100">Treino Livre</Text>
        <Text className="text-sm font-medium text-gray-500 dark:text-zinc-400 mt-1">
          Pratique e ganhe XP extra para subir de nível
        </Text>
      </View>

      <TouchableOpacity
        activeOpacity={0.9}
        onPress={iniciarSimulado}
        className="bg-red-800 rounded-3xl p-6 mb-8 shadow-md relative overflow-hidden"
      >
        <View className="absolute -right-6 -top-6 opacity-10">
          <Target size={120} color="white" />
        </View>

        <View className="flex-row items-center gap-3 mb-4 z-10">
          <View className="w-10 h-10 bg-white/20 rounded-xl items-center justify-center">
            <RefreshCcw size={24} color="white" />
          </View>
          <Text className="text-2xl font-black text-white">Simulado Rápido</Text>
        </View>

        <Text className="text-white/80 font-medium mb-6 z-10">
          Uma bateria de 10 questões aleatórias abordando os sistemas que você já desbloqueou. Perfeito para revisar!
        </Text>

        <View className="flex-row items-center justify-between z-10">
          <View className="flex-row items-center gap-1.5 bg-black/20 px-3 py-1.5 rounded-full">
            <Brain size={14} color="white" />
            <Text className="text-white text-xs font-bold">{sistemasLiberados} Sistemas inclusos</Text>
          </View>

          <View className="bg-white px-5 py-2.5 rounded-full flex-row items-center gap-2">
            <Play size={16} color="#991b1b" fill="#991b1b" />
            <Text className="text-red-800 font-bold text-sm">Jogar Agora</Text>
          </View>
        </View>
      </TouchableOpacity>

      <Text className="font-bold text-lg text-gray-800 dark:text-zinc-100 mb-4 px-1">
        Modos Especiais
      </Text>

      <View className="flex-row justify-between gap-4 mb-10">
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={iniciarCadernoErros}
          className="flex-1 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-3xl p-5 shadow-sm"
        >
          <View className="w-10 h-10 bg-red-50 dark:bg-red-950/30 rounded-full items-center justify-center mb-3">
            <AlertCircle size={20} color="#991b1b" />
          </View>
          <Text className="font-bold text-gray-800 dark:text-zinc-100 mb-1">Caderno de Erros</Text>
          <Text className="text-[11px] text-gray-500 dark:text-zinc-400 mb-4">
            Revise as questões que você errou para dominá-las.
          </Text>
          <View
            className={`self-start px-2.5 py-1 rounded-md ${
              pendentesCaderno > 0
                ? 'bg-red-100 dark:bg-red-950/40'
                : 'bg-green-100 dark:bg-green-950/30'
            }`}
          >
            <Text
              className={`text-[10px] font-bold uppercase ${
                pendentesCaderno > 0
                  ? 'text-red-800 dark:text-red-400'
                  : 'text-green-800 dark:text-green-400'
              }`}
            >
              {pendentesCaderno > 0
                ? `${pendentesCaderno} ${pendentesCaderno === 1 ? 'pendente' : 'pendentes'}`
                : 'Tudo em dia'}
            </Text>
          </View>
        </TouchableOpacity>

        <View className="flex-1 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-3xl p-5 shadow-sm opacity-60">
          <View className="w-10 h-10 bg-gray-100 dark:bg-zinc-850 rounded-full items-center justify-center mb-3">
            <Calendar size={20} color={isDarkMode ? '#a1a1aa' : '#6b7280'} />
          </View>
          <Text className="font-bold text-gray-800 dark:text-zinc-200 mb-1">Desafio Diário</Text>
          <Text className="text-[11px] text-gray-500 dark:text-zinc-400 mb-4">
            Uma pergunta casca-grossa valendo o dobro de XP.
          </Text>
          <View className="bg-gray-100 dark:bg-zinc-800 self-start px-2 py-1 rounded-md">
            <Text className="text-[10px] font-bold text-gray-400 dark:text-zinc-550 uppercase">
              Em breve
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
