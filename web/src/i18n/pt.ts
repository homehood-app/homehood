/**
 * Every text of the app, in Portuguese. `en.ts` has the same keys, and TypeScript checks it.
 *
 * Short sentences, everyday words, no exclamation marks. An error says what happened and what
 * to do. For what the product calls things, see specs/domain.md: a household is "casa".
 */
export const pt = {
  common: {
    loading: 'Carregando…',
    tryAgain: 'Tentar de novo',
    comingSoon: 'Em breve',
  },
  navigation: {
    label: 'Principal',
    home: 'Início',
    tasks: 'Tarefas',
    calendar: 'Agenda',
    routines: 'Rotinas',
    household: 'Sua casa',
    noHousehold: 'Nenhuma ainda',
    open: 'Abrir o menu',
    close: 'Fechar o menu',
  },
  /** Before signing in they are on the top of the page, and after it in the user menu. */
  preferences: {
    language: 'Idioma',
    theme: 'Tema',
    themes: {
      device: 'Aparelho',
      light: 'Claro',
      dark: 'Escuro',
    },
  },
  home: {
    greeting: '{{greeting}}, {{name}}',
    greetings: {
      morning: 'Bom dia',
      afternoon: 'Boa tarde',
      evening: 'Boa noite',
    },
    search: 'Buscar tarefas',
    notifications: 'Notificações',
    newTask: 'Nova tarefa',
    emptyTitle: 'Você ainda não tem uma casa aqui',
    emptyText: 'Quando você participar de uma, as tarefas dela aparecem nesta tela.',
  },
  account: {
    title: 'Sua conta',
  },
  notFound: {
    title: 'Esta página não existe',
    text: 'O endereço pode estar errado, ou a página pode ter mudado de lugar.',
    home: 'Ir para o início',
  },
  /** Only what does not come from the API, which writes its own errors. */
  errors: {
    title: 'Algo deu errado',
    network:
      'Não conseguimos falar com o Homehood. Veja se a internet está funcionando e tente de novo.',
    unexpected: 'Algo deu errado do nosso lado. Tente de novo daqui a pouco.',
  },
}
