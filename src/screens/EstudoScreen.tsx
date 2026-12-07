import { useRouter } from 'expo-router';
import { BookOpen, ChevronLeft, Clock, Mic, Play, PlayCircle, Search, Video } from 'lucide-react-native';
import React, { useState } from 'react';
import { Image, Linking, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

// bloco para extrair o ID do vídeo do YouTube e gerar a URL da miniatura

const getYouTubeThumbnail = (url: string): string | null => {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://img.youtube.com/vi/${match[1]}/mqdefault.jpg` : null;
};

export default function EstudoScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const [currentView, setCurrentView] = useState<'main' | 'videos'>('main');

  const videoContent: Record<string, any[]> = {
    '1ª temporada': [ 
      { id: 1, title: 'Introdução à Anatomia [01/02]', dur: '16:58', url: 'https://www.youtube.com/watch?v=G9W3XsaYL7M' },
      { id: 2, title: 'Introdução à Anatomia [02/02]', dur: '15:20', url: 'https://www.youtube.com/watch?v=SzUlkkG0pBE' },
      { id: 3, title: 'Generalidade dos Ossos', dur: '18:30', url: 'https://www.youtube.com/watch?v=0oNC4QcP6rc' },
      { id: 4, title: 'Nomenclatura dos Ossos [Esqueleto Axial]', dur: '18:57', url: 'https://www.youtube.com/watch?v=01pjWGIa3Xk' },
      { id: 5, title: 'AnatoAula - Nomenclatura dos Ossos [Esqueleto Apendicular]', dur: '28:11', url: 'https://www.youtube.com/watch?v=gJqak1X0dGs' },
      { id: 6, title: 'Anatoaula - Generalidade das Articulações', dur: '25:43', url: 'https://www.youtube.com/watch?v=FEINjQfcVfA' },
      { id: 7, title: 'Anatoaula - Articulações Sinoviais', dur: '28:02', url: 'https://www.youtube.com/watch?v=flyFoF4YwFc' },
      { id: 8, title: 'Anatoaula - Generalidades dos Músculos [01/02]', dur: '20:15', url: 'https://www.youtube.com/watch?v=htvcAjgQ78M' },
      { id: 9, title: 'Anatoaula - Generalidades dos Músculos [02/02]', dur: '23:53', url: 'https://www.youtube.com/watch?v=F0j3BJR1r8c' },
    ],
    '2ª temporada - Membros Superiores': [
      { id: 10, title: 'Osteologia da Clavícula', dur: '11:13', url: 'https://youtu.be/OncazDKP6Lw' },
      { id: 11, title: 'Osteologia da Escápula', dur: '14:11', url: 'https://youtu.be/Je91jEQyeco' },
      { id: 12, title: 'Osteologia do Úmero', dur: '14:40', url: 'https://youtu.be/H1J3mPsgS5E' },
      { id: 13, title: 'Osteologia do Rádio', dur: '12:50', url: 'https://youtu.be/upqADN1kdhI' },
      { id: 14, title: 'Osteologia da Ulna', dur: '14:05', url: 'https://youtu.be/cyOu2B7cwbk' },
      { id: 15, title: 'Osteologia do Carpo, Metacarpo e Falanges', dur: '17:06', url: 'https://youtu.be/6TTO5zUSArM' },
      { id: 16, title: 'Articulação Esternoclavicular', dur: '17:25', url: 'https://youtu.be/lK8jdgiK4sE' },
      { id: 17, title: 'Articulação Acromioclavicular', dur: '13:12', url: 'https://youtu.be/ODAQKlbwxBU' },
      { id: 18, title: 'Articulação do Ombro', dur: '28:07', url: 'https://youtu.be/ykMi1NjvCYQ' },
      { id: 19, title: 'Articulação do Cotovelo', dur: '19:58', url: 'https://youtu.be/nr5F9_oVUO8' },
      { id: 20, title: 'Articulação Rádioulnar Proximal', dur: '17:36', url: 'https://youtu.be/ymcpmnfRzPU' },
      { id: 21, title: 'Articulação Rádioulnar Média', dur: '08:58', url: 'https://youtu.be/bYj7so7NzPk' },
      { id: 22, title: 'Articulação Rádioulnar Distal', dur: '16:32', url: 'https://youtu.be/OXf4Tbh71ks' },
      { id: 23, title: 'Articulação do Punho (Radiocarpal)', dur: '24:32', url: 'https://youtu.be/vVdYXxAN7UM' },
      { id: 24, title: 'Articulação Intercárpica - Mediocárpica', dur: '11:14', url: 'https://youtu.be/mJvqgWJ2B6o' },
      { id: 25, title: 'Articulação Carpometacarpal', dur: '14:40', url: 'https://youtu.be/Trz_0Ho_1vU' },
      { id: 26, title: 'Articulação Trapeziometacarpal', dur: '16:43', url: 'https://youtu.be/cBjafl1_VAc' },
      { id: 27, title: 'Articulação Metacarpofalangeana', dur: '18:59', url: 'https://youtu.be/mUg4lwIwoac' },
      { id: 28, title: 'Articulação Interfalangeana', dur: '12:00', url: 'https://youtu.be/BE8mt4q_Tcw' },
      { id: 29, title: 'Músculos Toracoapendiculares / Região Peitoral', dur: '31:45', url: 'https://youtu.be/YbAxja72K7Y' },
      { id: 30, title: 'Músculos que Conectam os MMSS à Coluna', dur: '33:40', url: 'https://youtu.be/-lu4RyP7s20' },
      { id: 31, title: 'Músculos do Ombro', dur: '29:45', url: 'https://youtu.be/RDedAvxLqo4' },
      { id: 32, title: 'Músculos do Braço', dur: '35:28', url: 'https://youtu.be/Vx6VUasPDLM' },
      { id: 33, title: 'Músculos do Antebraço - Anterior Superficial', dur: '28:46', url: 'https://youtu.be/444MRPvWs7g' },
      { id: 34, title: 'Músculos do Antebraço - Anterior Profunda', dur: '17:36', url: 'https://youtu.be/zlFLFjrXo6E' },
      { id: 35, title: 'Músculos do Antebraço - Posterior Superficial', dur: '25:21', url: 'https://youtu.be/owzlOHnNGZk' },
      { id: 36, title: 'Músculos do Antebraço - Posterior Profunda', dur: '19:52', url: 'https://youtu.be/0ZIqPyuRNyY' },
      { id: 37, title: 'Músculos da Mão', dur: '42:39', url: 'https://youtu.be/dS6eBX8CKpQ' },
      { id: 38, title: 'Plexo Braquial', dur: '18:21', url: 'https://youtu.be/WYOJnOJzAfg' },
      { id: 39, title: 'Nervos Motores do Plexo Braquial', dur: '42:50', url: 'https://youtu.be/v5GlNwPUADQ' },
      { id: 40, title: 'Irrigação Arterial dos MMSS', dur: '21:38', url: 'https://youtu.be/rp2Ilg53FQE' },
      { id: 41, title: 'Drenagem Venosa dos MMSS', dur: '16:43', url: 'https://youtu.be/Lzi7nwdxkEo' },
    ],
    '3ª temporada - Membros inferiores': [
      { id: 42, title: 'Osteologia do Quadril', dur: '18:09', url: 'https://youtu.be/INAKgzwSEvE' },
      { id: 43, title: 'Osteologia do Fêmur e Patela', dur: '20:34', url: 'https://youtu.be/Kzi3Y7sSaKY' },
      { id: 44, title: 'Osteologia da Tíbia e Fíbula', dur: '18:43', url: 'https://youtu.be/6pETz3vQR8k' },
      { id: 45, title: 'Osteologia do Tarso, Metatarso e Falanges', dur: '22:33', url: 'https://youtu.be/fzwDJGyK9rk' },
      { id: 46, title: 'Articulação Sacroilíaca', dur: '16:25', url: 'https://youtu.be/bs4wB6i8GCw' },
      { id: 47, title: 'Articulação Sínfise Púbica', dur: '13:14', url: 'https://youtu.be/wV19F5ejrAQ' },
      { id: 48, title: 'Articulação do Quadril', dur: '19:16', url: 'https://youtu.be/SBf5mm2ThpM' },
      { id: 49, title: 'Articulação Patelo-Femoral', dur: '12:51', url: 'https://youtu.be/63xxmKfvlTg' },
      { id: 50, title: 'Complexo Articular do Joelho - Tíbio-femoral', dur: '38:37', url: 'https://youtu.be/1Lik885qtRE' },
      { id: 51, title: 'Articulação Tibiofibular Proximal', dur: '11:51', url: 'https://youtu.be/ay4K1fp6z0w' },
      { id: 52, title: 'Articulação Tibiofibular Média', dur: '10:49', url: 'https://youtu.be/wwbog8GtBY0' },
      { id: 53, title: 'Articulação Tibiofibular Distal', dur: '12:00', url: 'https://youtu.be/5J_x8UDzhqo' },
      { id: 54, title: 'Articulação do Tornozelo (Talocrural)', dur: '19:35', url: 'https://youtu.be/vGwymBumL3s' },
      { id: 55, title: 'Articulação Subtalar', dur: '17:54', url: 'https://youtu.be/F8OIeWaPvXk' },
      { id: 56, title: 'Articulações do Pé (Geral)', dur: '17:39', url: 'https://youtu.be/nhrRXatjpTE' },
      { id: 57, title: 'Músculos do Quadril', dur: '32:04', url: 'https://youtu.be/UQgO3Z1WBhg' },
      { id: 58, title: 'Músculos da Coxa - Região Ântero-lateral', dur: '17:22', url: 'https://youtu.be/iayzYbbRshA' },
      { id: 59, title: 'Músculos da Coxa - Região Posterior', dur: '12:17', url: 'https://youtu.be/uitq0nikfJ8' },
      { id: 60, title: 'Músculos da Coxa - Região Medial', dur: '17:14', url: 'https://youtu.be/Rgo31ryZOJo' },
      { id: 61, title: 'Músculos da Perna - Região Ântero-lateral', dur: '16:42', url: 'https://youtu.be/0Aq9P2vpYSo' },
      { id: 62, title: 'Músculos da Perna - Região Posterior', dur: '31:51', url: 'https://youtu.be/wx2huik519M' },
      { id: 63, title: 'Músculos do Pé', dur: '30:09', url: 'https://youtu.be/2354XE9RyHM' },
      { id: 64, title: 'Inervação Motora dos MMII', dur: '34:10', url: 'https://youtu.be/M95hgpVIjFM' },
      { id: 65, title: 'Irrigação Arterial dos MMII', dur: '34:09', url: 'https://youtu.be/M95hgpVIjFM' },
      { id: 66, title: 'Drenagem Venosa dos MMII', dur: '20:06', url: 'https://youtu.be/cUdcJyvxTa0' },
    ]
  };

  const handleOpenLink = (url: string) => {
    Linking.openURL(url).catch((err) => console.error("Falha ao abrir link:", err));
  };

  if (currentView === 'videos') {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-zinc-950">
        <View className="px-6 pt-16 pb-4 bg-white dark:bg-zinc-900 shadow-sm border-b border-gray-100 dark:border-zinc-800 flex-row items-center gap-4 z-10">
          <TouchableOpacity onPress={() => setCurrentView('main')} className="p-2 bg-gray-100 dark:bg-zinc-800 rounded-full">
            <ChevronLeft size={24} color={isDarkMode ? '#e4e4e7' : '#1f2937'} />
          </TouchableOpacity>
          <View>
            <Text className="text-xl font-bold text-gray-800 dark:text-zinc-100">Videoaulas</Text>
            <Text className="text-xs text-gray-500 dark:text-zinc-400">Módulos complementares</Text>
          </View>
        </View>

        <ScrollView className="flex-1 px-6 pt-6 dark:bg-zinc-950" contentContainerStyle={{ paddingBottom: 40 }}>
          {Object.entries(videoContent).map(([season, vids], idx) => (
            <View key={idx} className="mb-8">
              <Text className="text-sm font-black uppercase tracking-widest text-gray-400 dark:text-zinc-550 mb-4 px-1">{season}</Text>
              <View className="space-y-3">
                {vids.map((v) => {
                  const thumbnailUrl = getYouTubeThumbnail(v.url);

                  return (
                    <TouchableOpacity 
                      key={v.id} 
                      onPress={() => handleOpenLink(v.url)}
                      className="flex-row items-center p-3 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-800 shadow-sm mb-3"
                    >
                      <View className="relative w-24 h-14 bg-gray-200 dark:bg-zinc-800 rounded-xl items-center justify-center overflow-hidden">
                        {thumbnailUrl && (
                          <Image
                            source={{ uri: thumbnailUrl }}
                            className="absolute inset-0 w-full h-full"
                            resizeMode="cover"
                          />
                        )}
                        <View className="absolute inset-0 bg-black/25" />
                        <PlayCircle size={24} color="white" className="z-10" />
                      </View>
                      <View className="flex-1 ml-3">
                        <Text className="font-bold text-sm text-gray-800 dark:text-zinc-200 mb-1 leading-tight">{v.title}</Text>
                        <View className="flex-row items-center gap-1">
                          <Clock size={10} color="#9ca3af" />
                          <Text className="text-[10px] font-bold text-gray-400 dark:text-zinc-500">{v.dur}</Text>
                        </View>
                      </View>
                      <View className="p-2 bg-red-50 dark:bg-red-950/20 rounded-full">
                        <Play size={12} color="#991b1b" fill="#991b1b" />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-white dark:bg-zinc-950">
      <View className="px-6 pt-16 pb-6 bg-white dark:bg-zinc-900 shadow-sm border-b border-gray-100 dark:border-zinc-800 flex-row justify-between items-center z-10">
        <View className="flex-row items-center gap-4">
          <TouchableOpacity onPress={() => router.back()} className="p-2 bg-gray-100 dark:bg-zinc-800 rounded-full">
            <ChevronLeft size={24} color={isDarkMode ? '#e4e4e7' : '#1f2937'} />
          </TouchableOpacity>
          <View>
            <Text className="text-xl font-bold text-gray-800 dark:text-zinc-100">Estudo</Text>
            <Text className="text-xs text-gray-500 dark:text-zinc-400">Materiais complementares</Text>
          </View>
        </View>
        <TouchableOpacity className="p-2 bg-gray-50 dark:bg-zinc-850 rounded-full">
          <Search size={20} color={isDarkMode ? '#e4e4e7' : '#1f2937'} />
        </TouchableOpacity>
      </View>

      <View className="p-6">
        <View className="mb-8">
          <Text className="font-bold text-lg mb-4 text-gray-800 dark:text-zinc-100">Categorias</Text>
          {[
            { id: 'video', title: 'Videoaulas', sub: 'Aulas gravadas', icon: <Video size={24} color="#991b1b" /> },
            { id: 'podcast', title: 'Podcasts', sub: 'Áudios de revisão', icon: <Mic size={24} color="#9ca3af" /> },
            { id: 'books', title: 'Apostilas', sub: 'PDFs para leitura', icon: <BookOpen size={24} color="#9ca3af" /> },
          ].map((m) => (
            <TouchableOpacity 
              key={m.id}
              onPress={() => m.id === 'video' ? setCurrentView('videos') : null}
              className={`flex-row items-center p-4 mb-3 rounded-3xl border border-gray-100 dark:border-zinc-800 shadow-sm ${m.id === 'video' ? 'bg-white dark:bg-zinc-900' : 'bg-gray-50 dark:bg-zinc-900/40 opacity-60'}`}
            >
               <View className={`w-12 h-12 rounded-2xl items-center justify-center mr-4 ${m.id === 'video' ? 'bg-red-50 dark:bg-red-950/20' : 'bg-gray-200 dark:bg-zinc-850'}`}>
                 {m.icon}
               </View>
               <View className="flex-1">
                 <Text className="font-bold text-gray-800 dark:text-zinc-200">{m.title}</Text>
                 <Text className="text-[11px] text-gray-400 dark:text-zinc-500">{m.sub}</Text>
               </View>
               <View className="p-2 text-gray-300">
                 <ChevronLeft size={18} color={isDarkMode ? '#52525b' : '#d1d5db'} style={{ transform: [{ rotate: '180deg' }] }} />
               </View>
            </TouchableOpacity>
          ))}
        </View>

        <View className="bg-red-800 p-6 rounded-[32px] shadow-xl relative overflow-hidden">
          <View className="relative z-10">
            <Text className="font-bold text-lg mb-1 text-white">Dica de hoje</Text>
            <Text className="text-white/80 text-xs leading-relaxed">
              Faça flashcards para facilitar o aprendizado das estruturas anatômicas. 
            </Text>
          </View>
          <View className="absolute -right-4 -bottom-4 opacity-10">
            <BookOpen size={100} color="white" />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}