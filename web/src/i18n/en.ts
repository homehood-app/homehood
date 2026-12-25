import type { Translation } from './translation'

/** Every text of the app, in English. `pt.ts` explains how to write them. */
export const en: Translation = {
  common: {
    loading: 'Loading…',
    tryAgain: 'Try again',
    comingSoon: 'Coming soon',
  },
  navigation: {
    label: 'Main',
    home: 'Home',
    tasks: 'Tasks',
    calendar: 'Calendar',
    routines: 'Routines',
    household: 'Your household',
    noHousehold: 'None yet',
    open: 'Open the menu',
    close: 'Close the menu',
  },
  /** Before signing in they are on the top of the page, and after it in the user menu. */
  preferences: {
    language: 'Language',
    theme: 'Theme',
    themes: {
      device: 'Device',
      light: 'Light',
      dark: 'Dark',
    },
  },
  home: {
    greeting: '{{greeting}}, {{name}}',
    greetings: {
      morning: 'Good morning',
      afternoon: 'Good afternoon',
      evening: 'Good evening',
    },
    search: 'Search tasks',
    notifications: 'Notifications',
    newTask: 'New task',
    emptyTitle: 'You are not in a household yet',
    emptyText: 'Once you join one, its tasks show up on this screen.',
  },
  account: {
    title: 'Your account',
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
