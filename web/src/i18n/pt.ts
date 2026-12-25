/**
 * Every text of the app, in Portuguese. `en.ts` has the same keys, and TypeScript checks it.
 *
 * Short sentences, everyday words, no exclamation marks. An error says what happened and what
 * to do. For what the product calls things, see specs/domain.md: a household is "casa".
 */
export const pt = {
  common: {
    tryAgain: 'Tentar de novo',
  },
  home: {
    checking: 'Verificando a API…',
    up: 'A API está no ar.',
    down: 'Não conseguimos falar com a API.',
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
