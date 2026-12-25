import type { Translation } from './translation'

/** Every text of the app, in English. `pt.ts` explains how to write them. */
export const en: Translation = {
  common: {
    tryAgain: 'Try again',
  },
  home: {
    checking: 'Checking the API…',
    up: 'The API is up.',
    down: 'The API is not reachable.',
  },
  notFound: {
    title: 'This page does not exist',
    text: 'The address may be wrong, or the page may have moved.',
    home: 'Go to the home page',
  },
  /** Only what does not come from the API, which writes its own errors. */
  errors: {
    title: 'Something went wrong',
    network: 'We could not reach Homehood. Check that the internet is working and try again.',
    unexpected: 'Something went wrong on our side. Try again in a little while.',
  },
}
