/**
 * Every text of the app, in Portuguese. `en.ts` has the same keys, and TypeScript checks it.
 *
 * Short sentences, everyday words, no exclamation marks. An error says what happened and what
 * to do. For what the product calls things, see specs/domain.md: a household is "casa".
 */
export const pt = {
  common: {
    back: 'Voltar',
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
    breadcrumbs: 'Você está em',
  },
  userMenu: {
    settings: 'Configurações da conta',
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
  /** The errors show in the line of the label, so they are short and have no period. */
  fields: {
    name: 'Nome',
    namePlaceholder: 'Como a casa chama você',
    nameRequired: 'Digite seu nome',
    nameTooLong: 'Use até {{max}} caracteres',
    nameInvalid: 'Nome com caractere inválido',
    email: 'E-mail',
    emailPlaceholder: 'voce@exemplo.com',
    emailRequired: 'Digite seu e-mail',
    emailInvalid: 'E-mail inválido',
    emailInUse: 'E-mail já em uso',
    password: 'Senha',
    passwordPlaceholder: 'Sua senha',
    newPasswordPlaceholder: 'Crie uma senha',
    passwordRequired: 'Digite sua senha',
    passwordHint: 'Pelo menos {{min}} caracteres',
    passwordTooShort: 'Senha muito curta',
    passwordWrong: 'Senha incorreta',
    passwordTooLong: 'Use até {{max}} caracteres',
    showPassword: 'Mostrar a senha',
    hidePassword: 'Esconder a senha',
    code: 'Código',
    codeInvalid: 'Digite os {{length}} números',
    pinWrong: 'PIN incorreto',
  },
  /** What the side of the window says before signing in. The tasks are examples. */
  welcome: {
    sentence: 'A casa é de todos. As tarefas também.',
    plants: {
      name: 'Regar as plantas',
      detail: 'Ana, até 9h',
    },
    trash: {
      name: 'Levar o lixo',
      detail: 'Caio já fez',
    },
    laundry: {
      name: 'Lavar a roupa',
      detail: 'Bia, toda sexta',
    },
    routine: 'Rotina',
  },
  signIn: {
    title: 'Que bom ter você de volta',
    explanation: 'Entre para ver o que tem para hoje na sua casa.',
    submit: 'Entrar',
    noAccount: 'Ainda não tem conta?',
    signUp: 'Criar conta',
  },
  signUp: {
    title: 'Crie sua conta',
    explanation: 'Depois é só criar a sua casa ou entrar em uma.',
    submit: 'Criar conta',
    hasAccount: 'Já tem conta?',
    signIn: 'Entrar',
  },
  /** Where the device asks for the PIN of an account. */
  openAccount: {
    switch: 'Trocar de conta',
    pinTitle: 'Digite seu PIN',
    usePassword: 'Usar a senha',
    passwordTitle: 'Digite sua senha',
    pinBlocked: 'PIN bloqueado depois de 5 erros.',
    submit: 'Abrir a conta',
    usePin: 'Usar o PIN',
  },
  /** The accounts of the device. */
  chooseAccount: {
    title: 'Quem vai usar agora?',
    hasPin: 'Pede o PIN',
    another: 'Entrar com outra conta',
  },
  code: {
    title: 'Digite o código',
    sent: 'Enviado para <email>{{email}}</email>',
    hint: 'Vale por 15 minutos',
    submit: 'Confirmar',
    sendAnother: 'Enviar outro código',
    sentAnother: 'Enviamos outro código. O anterior não vale mais.',
    correctEmail: 'Corrigir o e-mail',
  },
  correctEmail: {
    title: 'Qual é o e-mail certo?',
    explanation: 'Vamos mandar outro código para ele.',
    submit: 'Enviar o código',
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
    confirmTitle: 'Confirme seu e-mail',
    confirmText: 'Ainda não sabemos se {{email}} é mesmo seu.',
    confirmSubmit: 'Receber o código',
  },
  account: {
    title: 'Sua conta',
    devices: 'Aparelhos conectados',
    devicesExplanation: 'Onde a sua conta está aberta agora.',
    device: '{{browser}} no {{system}}',
    unknownDevice: 'Aparelho desconhecido',
    thisDevice: 'Este aparelho',
    usedRecently: 'Usado há poucos minutos',
    usedAgo: 'Usado {{ago}}',
    usedOn: 'Usado em {{date}}',
    signOut: 'Sair',
    signOutLabel: 'Sair deste aparelho',
    signOutEverywhere: 'Sair de todos',
    signOutEverywhereHint: 'Você também sai deste aparelho.',
    disconnect: 'Desconectar',
    disconnectLabel: 'Desconectar: {{device}}',
    disconnected: 'Pronto. {{device}} não entra mais na sua conta.',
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
