# Proposta de Mudança: Modo Escuro (Arquivado)

**Status:** Concluído e Arquivado
**Data:** 2026-07-03

## Resumo
Esta proposta detalhou a implementação do Modo Escuro real e integrado no AnatoApp.

## Objetivos e Escopo
1. **Tema Global:** Substituir estados de tema locais por uma Context API unificada (`ThemeContext.tsx`), integrada com a persistência local via `AsyncStorage` e as variáveis do NativeWind.
2. **Correção de Interatividade:** Corrigir os problemas de clique e bloqueio de toques no Switch na tela de configurações (`ConfigScreen.tsx`).
3. **Barra de Abas Dinâmica:** Remover cores literais hardcoded da barra inferior (`app/(tabs)/_layout.tsx`) e torná-la responsiva ao tema ativo.
4. **Varredura e Estilização de Telas:** Aplicar a classe `dark:` do NativeWind no simulador (`QuizScreen.tsx`), treino livre (`QuestoesScreen.tsx`), rotas de sistemas (`app/system/[id].tsx`), rotas regionais (`app/regiao/[id].tsx`) e videoaulas (`EstudoScreen.tsx`).
5. **Configuração de Tailwind:** Injetar a diretiva `darkMode: "class"` no `tailwind.config.js` para garantir o funcionamento correto de alternância programática e manual.

## Histórico de Decisões
- **Paleta de Cores:** Foi adotada a paleta Slate/Zinc do Tailwind para o modo escuro (`bg-zinc-950` para telas, `bg-zinc-900` para cards).
- **Tratamento de Eventos no Switch:** O switch foi desvinculado de containers `TouchableOpacity` para evitar sequestro de gestos, deixando a interação física e as transições de status limpas e responsivas.
