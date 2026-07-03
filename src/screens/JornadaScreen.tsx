import { useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';

// CORREÇÃO: Importando as Regiões
import { auth, db } from '../config/firebase';
import { trilhaRegioes } from '../config/SistemasConfig';

export default function JornadaScreen() {
  const router = useRouter();
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const carregarDados = async () => {
      if (!auth.currentUser) return;
      const docRef = doc(db, 'usuarios', auth.currentUser.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) setUserData(docSnap.data());
      setLoading(false);
    };
    carregarDados();
  }, []);

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50 dark:bg-zinc-950">
        <ActivityIndicator size="large" color="#991b1b" />
      </View>
    );
  }

  const concluidos = userData?.regioes_concluidas || [];
  const progresso = userData?.progresso_sistemas || {};

  return (
    <ScrollView className="flex-1 bg-gray-50 dark:bg-zinc-950 pt-12 px-6">
      <Text className="text-3xl font-black text-gray-800 dark:text-zinc-100 mb-8">Sua Jornada</Text>

      <View className="pb-10">
        {trilhaRegioes.map((regiao, index) => {
          
          const isConcluido = concluidos.includes(regiao.id);
          
          // LÓGICA V2: Soma todos os acertos que começam com o ID desta região (ex: "superior_osteologia")
          const acertosDaRegiao = Object.keys(progresso)
            .filter(key => key.startsWith(`${regiao.id}_`))
            .reduce((acc, key) => acc + progresso[key], 0);

          // Calcula a porcentagem com base na meta que você colocou no Config (ex: 37 para superior)
          let porcentagem = isConcluido ? 100 : Math.round((acertosDaRegiao / regiao.meta) * 100) || 0;
          if (porcentagem > 100) porcentagem = 100;

          const Icon = regiao.icon;

          return (
            <View key={regiao.id} className="mb-6 flex-row">
              {/* Linha conectora */}
              {index !== trilhaRegioes.length - 1 && (
                <View className="absolute left-6 top-14 bottom-[-30px] w-0.5 bg-gray-200 dark:bg-zinc-800 z-0" />
              )}

              {/* Ícone Lateral */}
              <View className={`w-12 h-12 rounded-full items-center justify-center border-4 z-10 
                ${isConcluido ? 'bg-red-800 border-red-100 dark:border-red-950/30' : 'bg-white dark:bg-zinc-900 border-red-800'}`}
              >
                <Icon size={20} color={isConcluido ? 'white' : '#991b1b'} />
              </View>

              {/* Card da Região */}
              <TouchableOpacity
                onPress={() => router.push(`/regiao/${regiao.id}` as any)}
                className="flex-1 ml-4 p-5 rounded-3xl border shadow-sm bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-800"
              >
                <View className="flex-row justify-between items-center mb-2">
                  <Text className="font-bold text-lg text-gray-800 dark:text-zinc-100">
                    {regiao.nome}
                  </Text>
                  <Text className="text-xs font-black text-gray-800 dark:text-zinc-100">{porcentagem}%</Text>
                </View>
                
                <Text className="text-xs mb-4 text-gray-500 dark:text-zinc-400">
                  {regiao.desc}
                </Text>

                {/* Barra de Progresso Interna */}
                <View className="w-full h-2 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <View 
                    className={`h-full rounded-full ${isConcluido ? 'bg-green-500' : 'bg-red-800'}`}
                    style={{ width: `${porcentagem}%` }} 
                  />
                </View>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}