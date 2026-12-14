import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { Activity, BarChart3, BookOpen, ChevronRight, ClipboardCheck, GraduationCap, Map as MapIcon, Trophy } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { avatarPadrao, trilhaRegioes } from '../config/SistemasConfig';

// Importações do Firebase consolidadas e Nova Trilha
import { auth, db } from '../config/firebase';
import { calcularResumoCaderno, calcularResumoDesempenho } from '../services/progressoService';

export default function HomeScreen() {
  const router = useRouter();
  const user = auth.currentUser;
  const [userData, setUserData] = useState<any>(null);

  const [usuarioAutenticado, setUsuarioAutenticado] = useState<any>(null);
  const [verificandoAuth, setVerificandoAuth] = useState(true);

  // VIGIA 1: Verifica o Login (Evita a tela branca)
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user: any) => {
      setUsuarioAutenticado(user);
      setVerificandoAuth(false);
    });
    return () => unsubscribeAuth();
  }, []);

  // VIGIA 2: Fica lendo o Banco de Dados em tempo real (Avatar sempre atualizado)
  useEffect(() => {
    if (!usuarioAutenticado) return;

    const docRef = doc(db, 'usuarios', usuarioAutenticado.uid);
    const unsubscribeSnapshot = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        setUserData(docSnap.data());
      }
    });

    return () => unsubscribeSnapshot();
  }, [usuarioAutenticado]);

  // Redirecionamento de Segurança
  useEffect(() => {
    if (!verificandoAuth && !usuarioAutenticado) {
      router.replace('/');
    }
  }, [usuarioAutenticado, verificandoAuth]);

    // Resumos em tempo real (reaproveita o mesmo userData — zero leituras extras no Firebase!)
  const resumoDesempenho = useMemo(
    () => calcularResumoDesempenho(userData?.estatisticas_trilhas),
    [userData?.estatisticas_trilhas]
  );

  const resumoCaderno = useMemo(
    () => calcularResumoCaderno(userData?.caderno_erros),
    [userData?.caderno_erros]
  );

  // Tela de Carregamento Inicial
  if (verificandoAuth || !usuarioAutenticado) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50 dark:bg-zinc-950">
        <ActivityIndicator size="large" color="#991b1b" />
        <Text className="text-gray-500 dark:text-zinc-400 mt-4">Conectando...</Text>
      </View>
    );
  }

  // Lemos regioes_concluidas (com fallback para sistemas_concluidos para não quebrar usuários antigos)
  const concluidos = userData?.regioes_concluidas || userData?.sistemas_concluidos || [];
  const progresso = userData?.progresso_sistemas || {};

  let iniciadosCount = 0;
  let porcentagemTotal = 0;
  
  // Trava contra divisão por zero
  const pesoPorRegiao = 100 / (trilhaRegioes?.length || 1);

  // NOVA LÓGICA V2: Iterando sobre trilhaRegioes em vez de trilhaSistemas
  trilhaRegioes?.forEach((regiao) => {
    // Soma todos os acertos desta região específica
    const acertosDaRegiao = Object.keys(progresso)
      .filter(key => key.startsWith(`${regiao.id}_`))
      .reduce((acc, key) => acc + progresso[key], 0);

    if (acertosDaRegiao > 0 && !concluidos.includes(regiao.id)) {
      iniciadosCount++;
    }

    let progressoFracionado = (acertosDaRegiao / regiao.meta) * pesoPorRegiao;

    // Trava para não passar do peso máximo por região
    if (progressoFracionado > pesoPorRegiao) {
      progressoFracionado = pesoPorRegiao;
    }

    porcentagemTotal += progressoFracionado;
  });

  const progressoPercentual = Math.round(porcentagemTotal) || 0;
  const regioesConcluidasCount = (concluidos || []).length;
  
  // Tenta pegar o nome que está no banco. Se não tiver, usa o e-mail antes do @. Se não tiver, usa 'Estudante'
  const userName = userData?.nome || (user?.email ? user.email.split('@')[0] : 'Estudante');

  if (!auth.currentUser) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50 dark:bg-zinc-950">
        <ActivityIndicator size="large" color="#991b1b" />
        <Text className="text-gray-500 dark:text-zinc-400 mt-4">Carregando seus dados...</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-gray-50 dark:bg-zinc-950">
      {/* Cabeçalho do Perfil */}
      <View className="p-6 bg-white dark:bg-zinc-900 rounded-b-3xl shadow-sm pt-16 z-10">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <View className="w-14 h-14 rounded-full overflow-hidden border-2 border-red-800 p-0.5">
              <Image source={{ uri: userData?.avatar || avatarPadrao }} className="w-full h-full rounded-full" />
            </View>
            <View>
              <Text className="font-bold text-lg text-gray-800 dark:text-zinc-100 capitalize">{userName}</Text>
              <Text className="text-xs font-medium text-gray-500 dark:text-zinc-400">Nível {userData?.nivel || 1}</Text>
            </View>
          </View>
          <View className="bg-red-800 px-4 py-1.5 rounded-full flex-row items-center shadow-md">
            <Text className="text-white text-xs font-bold">{userData?.xp || 0} XP</Text>
          </View>
        </View>

        <View className="flex-row gap-4 mt-6">
          <View className="flex-1 p-3 rounded-2xl flex-row items-center gap-3 border bg-red-50 dark:bg-red-950/20 border-red-100 dark:border-red-900/30">
            <View className="p-2 rounded-lg shadow-sm bg-white dark:bg-zinc-800">
              <Trophy size={18} color="#991b1b" />
            </View>
            <View>
              <Text className="text-[10px] font-bold uppercase tracking-wider text-red-800 dark:text-red-400">Conquistas</Text>
              <Text className="text-sm font-bold text-gray-800 dark:text-zinc-200">{regioesConcluidasCount} Fases</Text>
            </View>
          </View>
          <View className="flex-1 p-3 rounded-2xl flex-row items-center gap-3 border bg-red-50 dark:bg-red-950/20 border-red-100 dark:border-red-900/30">
            <View className="p-2 rounded-lg shadow-sm bg-white dark:bg-zinc-800">
              <Activity size={18} color="#991b1b" />
            </View>
            <View>
              <Text className="text-[10px] font-bold uppercase tracking-wider text-red-800 dark:text-red-400">Regiões</Text>
              <Text className="text-sm font-bold text-gray-800 dark:text-zinc-200">{iniciadosCount} Iniciadas</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Container Principal abaixo do Cabeçalho */}
      <View className="p-6">
        {/* Cartão de Progresso Geral */}
        <View className="bg-white dark:bg-zinc-900 rounded-3xl p-5 shadow-sm border border-gray-100 dark:border-zinc-800 mb-4">
          <View className="flex-row justify-between items-end mb-3">
            <View>
              <Text className="text-gray-500 dark:text-zinc-400 font-medium text-sm">Progresso Geral</Text>
              <Text className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">{regioesConcluidasCount} de {trilhaRegioes?.length || 0} Fases Completas</Text>
            </View>
            <Text className="text-xl font-black text-gray-800 dark:text-zinc-100">{progressoPercentual}%</Text>
          </View>
          
          <View className="w-full h-2.5 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
            <View 
              className="h-full bg-red-800 rounded-full" 
              style={{ width: `${progressoPercentual}%` }} 
            />
          </View>
        </View>

                {/* Cartão Resumo: Meu Desempenho */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.push('/desempenho' as any)}
          className="bg-white dark:bg-zinc-900 rounded-3xl p-5 shadow-sm border border-gray-100 dark:border-zinc-800 mb-8"
        >
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2.5">
              <View className="p-2 rounded-xl bg-red-50 dark:bg-red-950/30">
                <BarChart3 size={18} color="#991b1b" />
              </View>
              <View>
                <Text className="font-bold text-sm text-gray-800 dark:text-zinc-100">
                  Meu Desempenho
                </Text>
                <Text className="text-xs text-gray-400 dark:text-zinc-500">
                  Ver erros e acertos por trilha
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1 bg-gray-50 dark:bg-zinc-800/70 rounded-2xl p-3">
              <Text className="text-[10px] font-bold uppercase text-gray-400 dark:text-zinc-400">
                Aproveitamento
              </Text>
              <Text className="text-lg font-black text-gray-800 dark:text-zinc-100 mt-0.5">
                {resumoDesempenho.totalRespondidas > 0
                  ? `${resumoDesempenho.aproveitamentoGeral}%`
                  : '--'}
              </Text>
              <Text className="text-[11px] text-gray-500 dark:text-zinc-400">
                {resumoDesempenho.totalAcertos}✓ • {resumoDesempenho.totalErros}✕
              </Text>
            </View>

            <View className="flex-1 bg-gray-50 dark:bg-zinc-800/70 rounded-2xl p-3">
              <Text className="text-[10px] font-bold uppercase text-gray-400 dark:text-zinc-400">
                Caderno de Erros
              </Text>
              <Text
                className={`text-lg font-black mt-0.5 ${
                  resumoCaderno.pendentes > 0
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-green-600 dark:text-green-400'
                }`}
              >
                {resumoCaderno.pendentes > 0
                  ? `${resumoCaderno.pendentes} pend.`
                  : 'Em dia'}
              </Text>
              <Text className="text-[11px] text-gray-500 dark:text-zinc-400">
                {resumoCaderno.resolvidas} dominadas
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Opções de Menu */}
        <View className="mb-6">
          <Text className="font-bold px-1 text-gray-800 dark:text-zinc-200 mb-3">O que deseja fazer?</Text>
          
          {/* Cartão: JORNADA */}
          <TouchableOpacity 
            activeOpacity={0.7}
            onPress={() => router.push('/(tabs)/jornada')}
            className="w-full p-4 rounded-3xl flex-row items-center gap-4 shadow-sm border bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-800 mb-3"
          >
            <View className="w-16 h-16 rounded-2xl flex items-center justify-center bg-red-50 dark:bg-red-950/30">
               <MapIcon size={32} color="#991b1b" />
            </View>
            <View className="flex-1">
              <Text className="font-bold text-lg text-gray-800 dark:text-zinc-100">Jornada</Text>
              <Text className="text-sm text-gray-500 dark:text-zinc-400">Trilha gamificada</Text>
            </View>
            <ChevronRight color="#d1d5db" />
          </TouchableOpacity>

          {/* Cartão: QUESTÕES */}
          <TouchableOpacity 
            activeOpacity={0.7}
            onPress={() => router.push('/questoes' as any)}
            className="w-full p-4 rounded-3xl flex-row items-center gap-4 shadow-sm border bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-800 mb-3"
          >
            <View className="w-16 h-16 rounded-2xl flex items-center justify-center bg-red-50 dark:bg-red-950/30">
               <ClipboardCheck size={32} color="#991b1b" />
            </View>
            <View className="flex-1">
              <Text className="font-bold text-lg text-gray-800 dark:text-zinc-100">Questões</Text>
              <Text className="text-sm text-gray-500 dark:text-zinc-400">Pratique com simulados</Text>
            </View>
            <ChevronRight color="#d1d5db" />
          </TouchableOpacity>

          {/* Cartão: ESTUDO */}
          <TouchableOpacity 
            activeOpacity={0.7}
            onPress={() => router.push('/estudo' as any)}
            className="w-full p-4 rounded-3xl flex-row items-center gap-4 shadow-sm border bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-800 mb-3"
          >
            <View className="w-16 h-16 rounded-2xl flex items-center justify-center bg-red-50 dark:bg-red-950/30">
               <BookOpen size={32} color="#991b1b" />
            </View>
            <View className="flex-1">
              <Text className="font-bold text-lg text-gray-800 dark:text-zinc-100">Estudo</Text>
              <Text className="text-sm text-gray-500 dark:text-zinc-400">Materiais online</Text>
            </View>
            <ChevronRight color="#d1d5db" />
          </TouchableOpacity>
        </View>

        {/* Caixa de Dica */}
        <View className="bg-red-800 p-4 rounded-3xl shadow-lg relative overflow-hidden mb-8">
          <View className="absolute top-0 right-0 w-16 h-16 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <View className="relative z-10 flex-row gap-3 items-start">
             <View className="bg-white/20 p-2 rounded-xl">
               <GraduationCap size={20} color="white" />
             </View>
             <View className="flex-1">
               <Text className="text-white font-bold text-sm">Dica:</Text>
               <Text className="text-white/90 text-xs leading-relaxed mt-1">
                 Complete as regiões na jornada para desbloquear novos conteúdos e conquistas!
               </Text>
             </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}