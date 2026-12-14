import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    BarChart3,
    BookCheck,
    CheckCircle,
    ChevronRight,
    TrendingUp,
    XCircle,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { auth, db } from '../config/firebase';
import { useTheme } from '../context/ThemeContext';
import {
    calcularResumoCaderno,
    calcularResumoDesempenho,
} from '../services/progressoService';

export default function DesempenhoScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();

  const [usuarioAutenticado, setUsuarioAutenticado] = useState<any>(auth.currentUser);
  const [verificandoAuth, setVerificandoAuth] = useState(!auth.currentUser);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // 1. Acompanha o estado de login (evita tela quebrada ao recarregar na Web)
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setUsuarioAutenticado(user);
      setVerificandoAuth(false);
    });
    return () => unsubscribeAuth();
  }, []);

  // 2. Escuta o documento do usuário em tempo real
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
          setUserData(docSnap.data());
        }
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar desempenho:', error);
        setLoading(false);
      }
    );

    return () => unsubscribeSnapshot();
  }, [usuarioAutenticado, verificandoAuth]);

  // 3. Cálculos memorizados (sempre ANTES de qualquer return condicional!)
  const desempenho = useMemo(
    () => calcularResumoDesempenho(userData?.estatisticas_trilhas),
    [userData?.estatisticas_trilhas]
  );

  const caderno = useMemo(
    () => calcularResumoCaderno(userData?.caderno_erros),
    [userData?.caderno_erros]
  );

  if (verificandoAuth || loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50 dark:bg-zinc-950">
        <ActivityIndicator size="large" color="#991b1b" />
        <Text className="text-gray-500 dark:text-zinc-400 mt-4">Carregando desempenho...</Text>
      </View>
    );
  }

  const totalRevisoesCaderno = caderno.acertosRevisao + caderno.errosRevisao;
  const aproveitamentoRevisoes =
    totalRevisoesCaderno > 0
      ? Math.round((caderno.acertosRevisao / totalRevisoesCaderno) * 100)
      : 0;

  return (
    <View className="flex-1 bg-gray-50 dark:bg-zinc-950">
      {/* Cabeçalho fixo */}
      <View className="px-6 pt-16 pb-4 bg-white dark:bg-zinc-900 shadow-sm border-b border-gray-100 dark:border-zinc-800 flex-row items-center gap-4 z-10">
        <TouchableOpacity
          onPress={() => router.back()}
          className="p-2 bg-gray-100 dark:bg-zinc-800 rounded-full"
        >
          <ArrowLeft size={22} color={isDarkMode ? '#e4e4e7' : '#1f2937'} />
        </TouchableOpacity>
        <View>
          <Text className="text-xl font-bold text-gray-800 dark:text-zinc-100">
            Meu Desempenho
          </Text>
          <Text className="text-xs text-gray-500 dark:text-zinc-400">
            Estatísticas por trilha e Caderno de Erros
          </Text>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-6 pt-6"
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. RESUMO GERAL */}
        <View className="bg-white dark:bg-zinc-900 rounded-3xl p-5 border border-gray-100 dark:border-zinc-800 shadow-sm mb-6">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2">
              <View className="p-2 bg-red-50 dark:bg-red-950/30 rounded-xl">
                <BarChart3 size={18} color="#991b1b" />
              </View>
              <View>
                <Text className="font-bold text-base text-gray-800 dark:text-zinc-100">
                  Aproveitamento Geral
                </Text>
                <Text className="text-xs text-gray-400 dark:text-zinc-500">
                  {desempenho.totalRespondidas}{' '}
                  {desempenho.totalRespondidas === 1 ? 'questão respondida' : 'questões respondidas'}
                </Text>
              </View>
            </View>
            <Text className="text-2xl font-black text-red-800 dark:text-red-400">
              {desempenho.aproveitamentoGeral}%
            </Text>
          </View>

          {/* Barra geral */}
          <View className="w-full h-2.5 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden mb-4">
            <View
              className="h-full bg-red-800 rounded-full"
              style={{ width: `${desempenho.aproveitamentoGeral}%` }}
            />
          </View>

          {/* Contadores Acertos vs Erros */}
          <View className="flex-row gap-3">
            <View className="flex-1 bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-900/30 rounded-2xl p-3 flex-row items-center gap-2.5">
              <CheckCircle size={20} color="#16a34a" />
              <View>
                <Text className="text-lg font-black text-green-700 dark:text-green-400">
                  {desempenho.totalAcertos}
                </Text>
                <Text className="text-[10px] font-bold uppercase text-green-700/70 dark:text-green-400/70">
                  Acertos
                </Text>
              </View>
            </View>

            <View className="flex-1 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-2xl p-3 flex-row items-center gap-2.5">
              <XCircle size={20} color="#dc2626" />
              <View>
                <Text className="text-lg font-black text-red-700 dark:text-red-400">
                  {desempenho.totalErros}
                </Text>
                <Text className="text-[10px] font-bold uppercase text-red-700/70 dark:text-red-400/70">
                  Erros
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* 2. DESTAQUES (PONTO FORTE E PONTO A REFORÇAR) */}
        {(desempenho.pontoForte || desempenho.pontoAtencao) && (
          <View className="flex-row gap-3 mb-6">
            {desempenho.pontoForte && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push(`/fases/${desempenho.pontoForte!.chave}` as any)}
                className="flex-1 bg-white dark:bg-zinc-900 rounded-3xl p-4 border border-gray-100 dark:border-zinc-800 shadow-sm"
              >
                <View className="flex-row items-center gap-1.5 mb-2">
                  <TrendingUp size={15} color="#16a34a" />
                  <Text className="text-[10px] font-black uppercase text-green-700 dark:text-green-400">
                    Ponto Forte
                  </Text>
                </View>
                <Text className="font-bold text-sm text-gray-800 dark:text-zinc-100">
                  {desempenho.pontoForte.sistemaNome}
                </Text>
                <Text className="text-xs text-gray-400 dark:text-zinc-500 mb-2">
                  {desempenho.pontoForte.regiaoNome}
                </Text>
                <Text className="text-base font-black text-green-600 dark:text-green-400">
                  {desempenho.pontoForte.aproveitamento}% de acerto
                </Text>
              </TouchableOpacity>
            )}

            {desempenho.pontoAtencao && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push(`/fases/${desempenho.pontoAtencao!.chave}` as any)}
                className="flex-1 bg-white dark:bg-zinc-900 rounded-3xl p-4 border border-gray-100 dark:border-zinc-800 shadow-sm"
              >
                <View className="flex-row items-center gap-1.5 mb-2">
                  <AlertTriangle size={15} color="#d97706" />
                  <Text className="text-[10px] font-black uppercase text-amber-700 dark:text-amber-400">
                    Reforçar
                  </Text>
                </View>
                <Text className="font-bold text-sm text-gray-800 dark:text-zinc-100">
                  {desempenho.pontoAtencao.sistemaNome}
                </Text>
                <Text className="text-xs text-gray-400 dark:text-zinc-500 mb-2">
                  {desempenho.pontoAtencao.regiaoNome}
                </Text>
                <Text className="text-base font-black text-amber-600 dark:text-amber-400">
                  {desempenho.pontoAtencao.aproveitamento}% ({desempenho.pontoAtencao.erros}{' '}
                  {desempenho.pontoAtencao.erros === 1 ? 'erro' : 'erros'})
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* 3. DESEMPENHO DO CADERNO DE ERROS */}
        <View className="bg-white dark:bg-zinc-900 rounded-3xl p-5 border border-gray-100 dark:border-zinc-800 shadow-sm mb-8">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2.5">
              <View className="p-2 bg-amber-50 dark:bg-amber-950/30 rounded-xl">
                {caderno.pendentes > 0 ? (
                  <AlertCircle size={18} color="#d97706" />
                ) : (
                  <BookCheck size={18} color="#16a34a" />
                )}
              </View>
              <View>
                <Text className="font-bold text-base text-gray-800 dark:text-zinc-100">
                  Caderno de Erros
                </Text>
                <Text className="text-xs text-gray-400 dark:text-zinc-500">
                  Taxa de recuperação das questões erradas
                </Text>
              </View>
            </View>
            <Text className="text-xl font-black text-gray-800 dark:text-zinc-100">
              {caderno.taxaRecuperacao}%
            </Text>
          </View>

          {/* Barra de recuperação */}
          <View className="w-full h-2.5 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden mb-4">
            <View
              className="h-full bg-green-600 rounded-full"
              style={{ width: `${caderno.taxaRecuperacao}%` }}
            />
          </View>

          <View className="flex-row justify-between gap-2 mb-4">
            <View className="flex-1 bg-gray-50 dark:bg-zinc-800/70 rounded-2xl p-3 items-center">
              <Text className="text-lg font-black text-red-700 dark:text-red-400">
                {caderno.pendentes}
              </Text>
              <Text className="text-[10px] font-bold uppercase text-gray-400 dark:text-zinc-400">
                Pendentes
              </Text>
            </View>
            <View className="flex-1 bg-gray-50 dark:bg-zinc-800/70 rounded-2xl p-3 items-center">
              <Text className="text-lg font-black text-green-600 dark:text-green-400">
                {caderno.resolvidas}
              </Text>
              <Text className="text-[10px] font-bold uppercase text-gray-400 dark:text-zinc-400">
                Dominadas
              </Text>
            </View>
            <View className="flex-1 bg-gray-50 dark:bg-zinc-800/70 rounded-2xl p-3 items-center">
              <Text className="text-lg font-black text-gray-800 dark:text-zinc-100">
                {totalRevisoesCaderno > 0 ? `${aproveitamentoRevisoes}%` : '--'}
              </Text>
              <Text className="text-[10px] font-bold uppercase text-gray-400 dark:text-zinc-400">
                Nas Revisões
              </Text>
            </View>
          </View>

          {caderno.pendentes > 0 ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/quiz/caderno-erros' as any)}
              className="bg-red-800 py-3.5 px-4 rounded-2xl flex-row items-center justify-center gap-2"
            >
              <Text className="text-white font-bold text-sm">
                Revisar {caderno.pendentes}{' '}
                {caderno.pendentes === 1 ? 'questão pendente' : 'questões pendentes'}
              </Text>
              <ChevronRight size={16} color="white" />
            </TouchableOpacity>
          ) : (
            <View className="bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-900/30 py-3 px-4 rounded-2xl">
              <Text className="text-green-800 dark:text-green-300 text-xs font-bold text-center">
                {caderno.total === 0
                  ? 'Nenhum erro registrado ainda. Continue praticando!'
                  : 'Parabéns! Você dominou todas as questões do seu Caderno de Erros.'}
              </Text>
            </View>
          )}
        </View>

        {/* 4. ERROS E ACERTOS POR TRILHA */}
        <Text className="font-bold text-lg text-gray-800 dark:text-zinc-100 mb-3 px-1">
          Erros e Acertos por Trilha
        </Text>

        {desempenho.regioes.map((regiao) => (
          <View
            key={regiao.regiaoId}
            className="bg-white dark:bg-zinc-900 rounded-3xl p-5 border border-gray-100 dark:border-zinc-800 shadow-sm mb-4"
          >
            {/* Cabeçalho da Região */}
            <View className="flex-row items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-zinc-800">
              <View>
                <Text className="font-black text-base text-gray-800 dark:text-zinc-100">
                  {regiao.regiaoNome}
                </Text>
                <Text className="text-xs text-gray-400 dark:text-zinc-500">
                  {regiao.total > 0
                    ? `${regiao.acertos} acertos • ${regiao.erros} erros`
                    : 'Ainda não praticada'}
                </Text>
              </View>
              <View className="bg-red-50 dark:bg-red-950/30 px-3 py-1 rounded-full">
                <Text className="text-xs font-black text-red-800 dark:text-red-400">
                  {regiao.total > 0 ? `${regiao.aproveitamento}%` : '--'}
                </Text>
              </View>
            </View>

            {/* Lista de Subsistemas (Osteologia, Artrologia, Miologia...) */}
            {regiao.modulos.map((modulo, idx) => (
              <TouchableOpacity
                key={modulo.chave}
                activeOpacity={0.7}
                onPress={() => router.push(`/fases/${modulo.chave}` as any)}
                className={idx < regiao.modulos.length - 1 ? 'mb-4' : ''}
              >
                <View className="flex-row items-center justify-between mb-1.5">
                  <Text className="font-bold text-sm text-gray-700 dark:text-zinc-200">
                    {modulo.sistemaNome}
                  </Text>

                  {modulo.total > 0 ? (
                    <View className="flex-row items-center gap-2">
                      <Text className="text-xs font-bold text-green-600 dark:text-green-400">
                        {modulo.acertos} ✓
                      </Text>
                      <Text className="text-xs font-bold text-red-600 dark:text-red-400">
                        {modulo.erros} ✕
                      </Text>
                      <Text className="text-xs font-black text-gray-800 dark:text-zinc-100 w-9 text-right">
                        {modulo.aproveitamento}%
                      </Text>
                    </View>
                  ) : (
                    <Text className="text-xs font-medium text-gray-400 dark:text-zinc-500">
                      Não praticado
                    </Text>
                  )}
                </View>

                {/* Barra proporcional (verde = acertos, vermelho = erros) */}
                <View className="w-full h-2 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden flex-row">
                  {modulo.total > 0 && (
                    <>
                      <View
                        className="h-full bg-green-500"
                        style={{ width: `${modulo.aproveitamento}%` }}
                      />
                      <View
                        className="h-full bg-red-500"
                        style={{ width: `${100 - modulo.aproveitamento}%` }}
                      />
                    </>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}