import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ArrowLeft, BookCheck, CheckCircle, Trophy, XCircle } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

// Importações dos caminhos corretos apontando para a pasta src
import { auth, db } from '../config/firebase';
import {
  calcularAtualizacaoQuiz,
  calcularResumoCaderno,
  obterIdsPendentesCaderno,
  QuizModo,
  RespostaQuiz,
} from '../services/progressoService';

// Interface oficial V2.1 (com id do documento do Firestore)
interface Questao {
  id: string;
  pergunta: string;
  opcoes: string[];
  resposta_correta: number;
  explicacao: string;
  regiao: string;
  sistema: string;
  xp_recompensa: number;
}

interface QuizScreenProps {
  sistemaId?: string;
  modo?: QuizModo;
}

// Embaralha as alternativas cuidando para atualizar corretamente o índice de resposta_correta
function embaralharAlternativasDaQuestao(questao: Questao): Questao {
  const indexedOptions = questao.opcoes.map((opt, index) => ({
    text: opt,
    originalIndex: index,
  }));

  const shuffledIndexedOptions = indexedOptions.sort(() => Math.random() - 0.5);

  const newCorrectIndex = shuffledIndexedOptions.findIndex(
    (opt) => opt.originalIndex === questao.resposta_correta
  );

  const newOptions = shuffledIndexedOptions.map((opt) => opt.text);

  return {
    ...questao,
    opcoes: newOptions,
    resposta_correta: newCorrectIndex,
  };
}

export default function QuizScreen({ sistemaId, modo }: QuizScreenProps) {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const modoAtual: QuizModo = modo || (sistemaId ? 'jornada' : 'simulado');
  const isCadernoErros = modoAtual === 'caderno_erros';

  // Estado de autenticação (necessário para recarregamento na Web no modo Caderno de Erros)
  const [usuarioAutenticado, setUsuarioAutenticado] = useState<any>(auth.currentUser);
  const [verificandoAuth, setVerificandoAuth] = useState(!auth.currentUser);

  // Estados do Jogo
  const [questoes, setQuestoes] = useState<Questao[]>([]);
  const [loading, setLoading] = useState(true);
  const [perguntaAtual, setPerguntaAtual] = useState(0);
  const [opcaoSelecionada, setOpcaoSelecionada] = useState<number | null>(null);
  const [mostrandoFeedback, setMostrandoFeedback] = useState(false);
  const [acertos, setAcertos] = useState(0);
  const [xpGanho, setXpGanho] = useState(0);
  const [quizFinalizado, setQuizFinalizado] = useState(false);
  const [respostasRegistradas, setRespostasRegistradas] = useState<RespostaQuiz[]>([]);

  // Combo
  const [sequenciaAcertos, setSequenciaAcertos] = useState(0);

  // Controle de Meta (Jornada)
  const [faltamParaMeta, setFaltamParaMeta] = useState(0);
  const [metaTotalDoModulo, setMetaTotalDoModulo] = useState(0);

  // Métricas do Caderno de Erros
  const [resolvidasNoCadernoTotal, setResolvidasNoCadernoTotal] = useState(0);
  const [resolvidasNestaSessao, setResolvidasNestaSessao] = useState(0);
  const [pendentesRestantes, setPendentesRestantes] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUsuarioAutenticado(user);
      setVerificandoAuth(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (verificandoAuth) return;
    carregarQuestoes();
  }, [sistemaId, modoAtual, verificandoAuth, usuarioAutenticado?.uid]);

  const resetarEstadosSessao = () => {
    setPerguntaAtual(0);
    setOpcaoSelecionada(null);
    setMostrandoFeedback(false);
    setAcertos(0);
    setXpGanho(0);
    setQuizFinalizado(false);
    setRespostasRegistradas([]);
    setSequenciaAcertos(0);
    setFaltamParaMeta(0);
    setMetaTotalDoModulo(0);
    setResolvidasNestaSessao(0);
  };

  const carregarQuestoes = async () => {
    setLoading(true);
    resetarEstadosSessao();

    try {
      let questoesBaixadas: Questao[] = [];

      if (isCadernoErros) {
        const uid = usuarioAutenticado?.uid || auth.currentUser?.uid;
        if (!uid) {
          setQuestoes([]);
          return;
        }

        const userSnap = await getDoc(doc(db, 'usuarios', uid));
        const caderno = userSnap.exists() ? userSnap.data().caderno_erros : undefined;
        const resumo = calcularResumoCaderno(caderno);
        setResolvidasNoCadernoTotal(resumo.resolvidas);

        const idsPendentes = obterIdsPendentesCaderno(caderno);
        setPendentesRestantes(idsPendentes.length);

        if (idsPendentes.length === 0) {
          setQuestoes([]);
          return;
        }

        // Embaralha e busca até 30 IDs (limite do operador 'in' no Firestore)
        const idsLote = [...idsPendentes].sort(() => Math.random() - 0.5).slice(0, 30);
        const q = query(collection(db, 'questoes'), where(documentId(), 'in', idsLote));
        const querySnapshot = await getDocs(q);

        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data() as Omit<Questao, 'id'>;
          questoesBaixadas.push(
            embaralharAlternativasDaQuestao({ ...data, id: docSnap.id })
          );
        });
      } else if (sistemaId) {
        const [regiaoReq, sistemaReq] = sistemaId.split('_');
        const q = query(
          collection(db, 'questoes'),
          where('regiao', '==', regiaoReq.toLowerCase())
        );
        const querySnapshot = await getDocs(q);

        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data() as Omit<Questao, 'id'>;
          if (data.sistema?.toLowerCase() === sistemaReq?.toLowerCase()) {
            questoesBaixadas.push(
              embaralharAlternativasDaQuestao({ ...data, id: docSnap.id })
            );
          }
        });
      } else {
        // Modo Simulado: puxa questões do banco e embaralha alternativas
        const querySnapshot = await getDocs(collection(db, 'questoes'));
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data() as Omit<Questao, 'id'>;
          questoesBaixadas.push(
            embaralharAlternativasDaQuestao({ ...data, id: docSnap.id })
          );
        });
      }

      // Embaralha a ordem das perguntas e aplica microlearning (máx. 10 por partida)
      const embaralhadas = questoesBaixadas.sort(() => Math.random() - 0.5);
      setQuestoes(embaralhadas.slice(0, 10));
    } catch (error) {
      console.error('Erro ao carregar questões:', error);
    } finally {
      setLoading(false);
    }
  };

  const confirmarResposta = () => {
    if (opcaoSelecionada === null || mostrandoFeedback) return;

    setMostrandoFeedback(true);

    const questao = questoes[perguntaAtual];
    const acertouAtual = opcaoSelecionada === questao.resposta_correta;

    setRespostasRegistradas((prev) => [
      ...prev,
      {
        questaoId: questao.id,
        regiao: questao.regiao,
        sistema: questao.sistema,
        acertou: acertouAtual,
      },
    ]);

    if (acertouAtual) {
      const novaSequencia = sequenciaAcertos + 1;
      setSequenciaAcertos(novaSequencia);
      setAcertos((prev) => prev + 1);

      const xpBase = questao.xp_recompensa || 10;
      const xpBonus = novaSequencia > 1 ? (novaSequencia - 1) * 5 : 0;

      setXpGanho((prev) => prev + xpBase + xpBonus);
    } else {
      setSequenciaAcertos(0);
    }
  };

  const finalizarQuiz = async () => {
    if (quizFinalizado) return;
    setQuizFinalizado(true);

    const uid = usuarioAutenticado?.uid || auth.currentUser?.uid;
    if (!uid) return;

    try {
      const userRef = doc(db, 'usuarios', uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const userData = userSnap.data();
        const resultado = calcularAtualizacaoQuiz({
          userData,
          respostas: respostasRegistradas,
          xpGanho,
          modo: modoAtual,
          sistemaId,
        });

        setMetaTotalDoModulo(resultado.metaTotalDoModulo);
        setFaltamParaMeta(resultado.faltamParaMeta);
        setResolvidasNestaSessao(resultado.resolvidasAgora);

        const resumoAtualizado = calcularResumoCaderno(
          resultado.dadosParaAtualizar.caderno_erros
        );
        setPendentesRestantes(resumoAtualizado.pendentes);
        setResolvidasNoCadernoTotal(resumoAtualizado.resolvidas);

        await updateDoc(userRef, resultado.dadosParaAtualizar);
      }
    } catch (error) {
      console.error('Erro ao salvar progresso:', error);
    }
  };

  const proximaPergunta = () => {
    if (perguntaAtual < questoes.length - 1) {
      setPerguntaAtual(perguntaAtual + 1);
      setOpcaoSelecionada(null);
      setMostrandoFeedback(false);
    } else {
      finalizarQuiz();
    }
  };

  // Tela de carregamento
  if (verificandoAuth || loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50 dark:bg-zinc-950">
        <ActivityIndicator size="large" color="#991b1b" />
        <Text className="mt-4 text-gray-500 dark:text-zinc-400 font-medium">
          {isCadernoErros ? 'Abrindo seu Caderno de Erros...' : 'Preparando questões...'}
        </Text>
      </View>
    );
  }

  // Tela de lista vazia
  if (questoes.length === 0) {
    if (isCadernoErros) {
      return (
        <View className="flex-1 justify-center items-center bg-gray-50 dark:bg-zinc-950 px-6">
          <View className="w-24 h-24 bg-green-100 dark:bg-green-950/30 rounded-full items-center justify-center mb-6">
            <BookCheck size={46} color="#16a34a" />
          </View>
          <Text className="text-2xl font-black text-gray-800 dark:text-zinc-100 mb-2 text-center">
            Caderno de Erros em dia!
          </Text>
          <Text className="text-gray-500 dark:text-zinc-400 text-center leading-relaxed">
            Você não tem nenhuma questão pendente para revisar no momento.
          </Text>
          {resolvidasNoCadernoTotal > 0 && (
            <View className="mt-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/30 px-4 py-2 rounded-xl">
              <Text className="text-green-800 dark:text-green-300 text-xs font-bold text-center">
                {resolvidasNoCadernoTotal}{' '}
                {resolvidasNoCadernoTotal === 1 ? 'questão já dominada' : 'questões já dominadas'} no caderno
              </Text>
            </View>
          )}
          <TouchableOpacity
            onPress={() => router.back()}
            className="mt-8 bg-red-800 px-8 py-4 rounded-2xl shadow-sm"
          >
            <Text className="text-white font-bold text-base">Voltar ao Treino</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View className="flex-1 justify-center items-center bg-gray-50 dark:bg-zinc-950 px-6 text-center">
        <Text className="text-xl font-bold text-gray-800 dark:text-zinc-100 mb-2">Ops!</Text>
        <Text className="text-gray-500 dark:text-zinc-400 text-center">
          Nenhuma questão encontrada para este módulo.
        </Text>
        <TouchableOpacity onPress={() => router.back()} className="mt-6 bg-red-800 px-6 py-3 rounded-xl">
          <Text className="text-white font-bold">Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Tela de vitória / resumo final
  if (quizFinalizado) {
    const errosSessao = questoes.length - acertos;

    return (
      <View className="flex-1 bg-gray-50 dark:bg-zinc-950 justify-center items-center px-6">
        <View className="w-24 h-24 bg-red-100 dark:bg-red-950/20 rounded-full items-center justify-center mb-6">
          <Trophy size={48} color="#991b1b" />
        </View>
        <Text className="text-3xl font-black text-gray-800 dark:text-zinc-100 mb-2 text-center">
          {isCadernoErros ? 'Revisão Concluída!' : 'Módulo Concluído!'}
        </Text>
        <Text className="text-gray-500 dark:text-zinc-400 text-center mb-8">
          Você revisou {questoes.length} {questoes.length === 1 ? 'questão' : 'questões'}.
        </Text>

        <View className="flex-row gap-4 mb-6 w-full">
          <View className="bg-white dark:bg-zinc-900 p-4 rounded-3xl items-center border border-gray-100 dark:border-zinc-800 shadow-sm flex-1">
            <Text className="text-4xl font-black text-green-500">{acertos}</Text>
            <Text className="text-[10px] text-gray-400 dark:text-zinc-550 font-bold uppercase mt-1">
              Acertos
            </Text>
          </View>
          <View className="bg-white dark:bg-zinc-900 p-4 rounded-3xl items-center border border-gray-100 dark:border-zinc-800 shadow-sm flex-1">
            <Text className="text-4xl font-black text-yellow-500">+{xpGanho}</Text>
            <Text className="text-[10px] text-gray-400 dark:text-zinc-550 font-bold uppercase mt-1">
              XP Ganho
            </Text>
          </View>
        </View>

        {/* Aviso específico do Caderno de Erros */}
        {isCadernoErros && (
          <View
            className={`p-5 rounded-2xl mb-8 w-full border ${
              pendentesRestantes === 0
                ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900/30'
                : 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/30'
            }`}
          >
            <Text
              className={`font-bold text-center ${
                pendentesRestantes === 0
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-amber-800 dark:text-amber-400'
              }`}
            >
              {resolvidasNestaSessao > 0
                ? `${resolvidasNestaSessao} ${resolvidasNestaSessao === 1 ? 'questão dominada' : 'questões dominadas'} nesta revisão!`
                : 'Continue praticando essas questões!'}
            </Text>
            <Text
              className={`text-center mt-1 text-sm ${
                pendentesRestantes === 0
                  ? 'text-green-700 dark:text-green-400'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {pendentesRestantes === 0
                ? 'Parabéns! Seu Caderno de Erros está zerado.'
                : `Ainda ${pendentesRestantes === 1 ? 'resta 1 questão pendente' : `restam ${pendentesRestantes} questões pendentes`} no seu Caderno de Erros.`}
            </Text>
          </View>
        )}

        {/* Aviso de erros enviados ao Caderno (Jornada / Simulado) */}
        {!isCadernoErros && errosSessao > 0 && (
          <View className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 p-4 rounded-2xl mb-6 w-full">
            <Text className="text-red-800 dark:text-red-300 text-xs font-bold text-center">
              {errosSessao}{' '}
              {errosSessao === 1 ? 'questão errada foi salva' : 'questões erradas foram salvas'} no seu Caderno de Erros para revisar depois.
            </Text>
          </View>
        )}

        {/* Aviso dinâmico de meta (Jornada) */}
        {modoAtual === 'jornada' && sistemaId && faltamParaMeta > 0 && (
          <View className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 p-5 rounded-2xl mb-8 w-full">
            <Text className="text-amber-800 dark:text-amber-450 font-bold text-center">
              🔥 Mais esforço necessário! 🔥
            </Text>
            <Text className="text-amber-700 dark:text-amber-350 text-center mt-1 text-sm">
              Você já tem um total de {metaTotalDoModulo - faltamParaMeta} acertos acumulados de{' '}
              {metaTotalDoModulo}. Faltam apenas {faltamParaMeta} para platinar este módulo!
            </Text>
          </View>
        )}

        {modoAtual === 'jornada' && sistemaId && faltamParaMeta <= 0 && (
          <View className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/30 p-5 rounded-2xl mb-8 w-full flex-row items-center justify-center gap-3">
            <CheckCircle size={24} color="#15803d" />
            <Text className="text-green-800 dark:text-green-300 font-bold text-center">
              Módulo Concluído! Você atingiu a meta total!🏆
            </Text>
          </View>
        )}

        {isCadernoErros && pendentesRestantes > 0 && (
          <TouchableOpacity
            onPress={carregarQuestoes}
            className="bg-red-800 w-full p-4 rounded-2xl items-center shadow-md mb-3"
          >
            <Text className="text-white font-bold text-lg">Revisar Próximo Bloco</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => router.replace(isCadernoErros ? ('/questoes' as any) : '/(tabs)/home')}
          className={`w-full p-4 rounded-2xl items-center shadow-md ${
            isCadernoErros && pendentesRestantes > 0
              ? 'bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800'
              : 'bg-red-800'
          }`}
        >
          <Text
            className={`font-bold text-lg ${
              isCadernoErros && pendentesRestantes > 0
                ? 'text-gray-800 dark:text-zinc-100'
                : 'text-white'
            }`}
          >
            {isCadernoErros ? 'Voltar ao Treino' : 'Voltar ao Menu'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Tela normal do quiz
  const questao = questoes[perguntaAtual];
  const acertou = opcaoSelecionada === questao.resposta_correta;

  return (
    <View className="flex-1 bg-gray-50 dark:bg-zinc-950">
      {/* Cabeçalho de Progresso */}
      <View className="bg-white dark:bg-zinc-900 pt-16 pb-4 px-6 border-b border-gray-100 dark:border-zinc-800 flex-row items-center justify-between shadow-sm z-10">
        <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
          <ArrowLeft size={24} color={isDarkMode ? '#e4e4e7' : '#374151'} />
        </TouchableOpacity>
        <View className="flex-1 mx-4 h-2 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
          <View
            className="h-full bg-red-800 rounded-full"
            style={{ width: `${((perguntaAtual + 1) / questoes.length) * 100}%` }}
          />
        </View>
        <Text className="font-bold text-gray-400 dark:text-zinc-500 text-sm">
          {perguntaAtual + 1}/{questoes.length}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 24, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Pergunta */}
        <View className="mb-8">
          <View className="flex-row justify-between items-center mb-3">
            <View className="flex-row items-center gap-2">
              {isCadernoErros && (
                <View className="bg-amber-100 dark:bg-amber-950/40 px-3 py-1 rounded-md">
                  <Text className="text-amber-800 dark:text-amber-400 font-bold text-xs uppercase">
                    Caderno de Erros
                  </Text>
                </View>
              )}
              <View className="bg-red-50 dark:bg-red-950/30 px-3 py-1 rounded-md">
                <Text className="text-red-800 dark:text-red-400 font-bold text-xs uppercase">
                  {questao.sistema}
                </Text>
              </View>
            </View>

            {/* Aviso visual do combo */}
            {sequenciaAcertos > 1 && (
              <View className="bg-orange-100 dark:bg-orange-950/20 px-3 py-1 rounded-md flex-row items-center border border-orange-300 dark:border-orange-900/30">
                <Text className="text-orange-800 dark:text-orange-400 font-black text-xs uppercase">
                  🔥 Combo {sequenciaAcertos}x
                </Text>
              </View>
            )}
          </View>
          <Text className="text-xl font-bold text-gray-800 dark:text-zinc-100 leading-snug">
            {questao.pergunta}
          </Text>
        </View>

        {/* Alternativas */}
        <View className="space-y-3 mb-8">
          {questao.opcoes.map((opcao, index) => {
            const isSelecionada = opcaoSelecionada === index;
            const isCorreta = questao.resposta_correta === index;

            let borderClass = isDarkMode ? 'border-zinc-800' : 'border-gray-200';
            let bgClass = isDarkMode ? 'bg-zinc-900' : 'bg-white';
            let textClass = isDarkMode ? 'text-zinc-300' : 'text-gray-700';

            if (mostrandoFeedback) {
              if (isCorreta) {
                borderClass = isDarkMode ? 'border-green-800' : 'border-green-500';
                bgClass = isDarkMode ? 'bg-green-950/20' : 'bg-green-50';
                textClass = isDarkMode ? 'text-green-200 font-bold' : 'text-green-800 font-bold';
              } else if (isSelecionada && !isCorreta) {
                borderClass = isDarkMode ? 'border-red-800' : 'border-red-500';
                bgClass = isDarkMode ? 'bg-red-950/20' : 'bg-red-50';
                textClass = isDarkMode ? 'text-red-200' : 'text-red-800';
              }
            } else if (isSelecionada) {
              borderClass = isDarkMode ? 'border-zinc-400' : 'border-gray-800';
              bgClass = isDarkMode ? 'bg-zinc-800' : 'bg-gray-50';
              textClass = isDarkMode ? 'text-white font-bold' : 'text-gray-900 font-bold';
            }

            return (
              <TouchableOpacity
                key={index}
                disabled={mostrandoFeedback}
                onPress={() => setOpcaoSelecionada(index)}
                className={`p-4 rounded-2xl border-2 flex-row items-center justify-between ${borderClass} ${bgClass}`}
              >
                <Text className={`flex-1 text-base ${textClass}`}>{opcao}</Text>
                {mostrandoFeedback && isCorreta && <CheckCircle size={20} color="#22c55e" />}
                {mostrandoFeedback && isSelecionada && !isCorreta && (
                  <XCircle size={20} color="#ef4444" />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Caixa de Explicação */}
        {mostrandoFeedback && (
          <View
            className={`p-5 rounded-2xl mb-8 ${
              acertou ? 'bg-green-100 dark:bg-green-950/20' : 'bg-red-100 dark:bg-red-950/20'
            }`}
          >
            <Text
              className={`font-bold text-lg mb-2 ${
                acertou ? 'text-green-800 dark:text-green-300' : 'text-red-800 dark:text-red-300'
              }`}
            >
              {acertou ? '🎯 Resposta Correta!' : '❌ Resposta Incorreta'}
            </Text>
            <Text className="text-gray-700 dark:text-zinc-300 leading-relaxed">
              {questao.explicacao}
            </Text>
            {isCadernoErros && acertou && (
              <Text className="text-green-700 dark:text-green-400 text-xs font-bold mt-3">
                ✓ Questão dominada! Ela será removida das pendentes do Caderno de Erros.
              </Text>
            )}
            {!isCadernoErros && !acertou && (
              <Text className="text-red-700 dark:text-red-400 text-xs font-bold mt-3">
                + Salva no seu Caderno de Erros para você praticar depois.
              </Text>
            )}
          </View>
        )}
      </ScrollView>

      {/* Rodapé fixo */}
      <View className="bg-white dark:bg-zinc-900 p-6 border-t border-gray-100 dark:border-zinc-800 pb-10">
        {!mostrandoFeedback ? (
          <TouchableOpacity
            disabled={opcaoSelecionada === null}
            onPress={confirmarResposta}
            className={`p-4 rounded-2xl items-center shadow-sm ${
              opcaoSelecionada !== null
                ? isDarkMode
                  ? 'bg-zinc-100'
                  : 'bg-gray-900'
                : isDarkMode
                  ? 'bg-zinc-800'
                  : 'bg-gray-200'
            }`}
          >
            <Text
              className={`font-bold text-lg ${
                opcaoSelecionada !== null
                  ? isDarkMode
                    ? 'text-zinc-900'
                    : 'text-white'
                  : isDarkMode
                    ? 'text-zinc-550'
                    : 'text-gray-400'
              }`}
            >
              Confirmar Resposta
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={proximaPergunta}
            className="p-4 rounded-2xl items-center shadow-sm bg-red-800"
          >
            <Text className="font-bold text-lg text-white">
              {perguntaAtual < questoes.length - 1
                ? 'Próxima Questão'
                : isCadernoErros
                  ? 'Finalizar Revisão'
                  : 'Finalizar Módulo'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
