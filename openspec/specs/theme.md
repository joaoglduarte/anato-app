# Arquitetura do Modo Escuro

Esta especificação descreve a infraestrutura de gerenciamento e propagação do Modo Escuro na aplicação.

---

## 1. Funcionamento do Tema Global

O estado do tema é gerenciado através do `ThemeContext` (`src/context/ThemeContext.tsx`). Ele expõe as seguintes propriedades para a aplicação:
- `colorScheme`: `'light' | 'dark'` - Tema ativo do NativeWind.
- `isDarkMode`: `boolean` - Flag utilitária para checagem rápida.
- `toggleTheme`: `() => void` - Alterna o tema de forma programática.
- `setTheme`: `(theme) => void` - Define o tema manualmente para `'light'`, `'dark'` ou `'system'`.

### Persistência e Integração com NativeWind
O `ThemeProvider` é injetado no ponto de entrada principal do roteador em `app/_layout.tsx`.
- O estado de tema é carregado de forma assíncrona do armazenamento local (`AsyncStorage`) no carregamento do app com a chave `@theme_preference`.
- O efeito colateral do `colorScheme` do NativeWind está conectado diretamente ao `AsyncStorage`, gravando automaticamente qualquer alteração programática executada via `setColorScheme`.

---

## 2. Padrões de Estilização

- **Paleta Escura Principal:** Adotada a paleta Slate/Zinc do Tailwind CSS.
  - Fundos de tela: `dark:bg-zinc-950`
  - Superfícies de cartões e abas: `dark:bg-zinc-900`
  - Bordas e divisores: `dark:border-zinc-800`
  - Textos principais: `dark:text-zinc-100`
  - Textos secundários: `dark:text-zinc-400`
- **Configuração do Tailwind:** Habilitado o modo manual na raiz (`tailwind.config.js`) com `darkMode: "class"`.
- **Barra de Abas Inferior:** Estilizada por valores dinâmicos de cores obtidos pelo `useTheme()` em `app/(tabs)/_layout.tsx` para assegurar compatibilidade em tempo de execução no React Native.
