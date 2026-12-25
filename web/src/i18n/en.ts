import type { Translation } from './translation'

/** Every text of the app, in English. `pt.ts` explains how to write them. */
export const en: Translation = {
  common: {
    back: 'Back',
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
  fields: {
    name: 'Name',
    namePlaceholder: 'What your household calls you',
    nameRequired: 'Enter your name',
    nameTooLong: 'Use up to {{max}} characters',
    nameInvalid: 'Name has an invalid character',
    email: 'Email',
    emailPlaceholder: 'you@example.com',
    emailRequired: 'Enter your email',
    emailInvalid: 'Invalid email',
    emailInUse: 'Email already in use',
    password: 'Password',
    passwordPlaceholder: 'Your password',
    newPasswordPlaceholder: 'Create a password',
    passwordRequired: 'Enter your password',
    passwordHint: 'At least {{min}} characters',
    passwordTooShort: 'Password is too short',
    passwordTooLong: 'Use up to {{max}} characters',
    showPassword: 'Show the password',
    hidePassword: 'Hide the password',
    code: 'Code',
    codeInvalid: 'Enter the {{length}} numbers',
  },
  /** What the side of the window says before signing in. The tasks are examples. */
  welcome: {
    sentence: "The home is everyone's. So are the chores.",
    plants: {
      name: 'Water the plants',
      detail: 'Ana, by 9 am',
    },
    trash: {
      name: 'Empty the trash',
      detail: 'Caio did it',
    },
    laundry: {
      name: 'Do the laundry',
      detail: 'Bia, every Friday',
    },
    routine: 'Routine',
  },
  signIn: {
    title: 'Good to have you back',
    explanation: "Sign in to see what's on today at home.",
    submit: 'Sign in',
    noAccount: 'No account yet?',
    signUp: 'Create account',
  },
  signUp: {
    title: 'Create your account',
    explanation: 'Next, create your household or join one.',
    submit: 'Create account',
    hasAccount: 'Already have an account?',
    signIn: 'Sign in',
  },
  code: {
    title: 'Enter the code',
    sent: 'Sent to <email>{{email}}</email>',
    hint: 'Valid for 15 minutes',
    submit: 'Confirm',
    sendAnother: 'Send another code',
    sentAnother: 'We sent another code. The last one no longer works.',
    correctEmail: 'Correct the email',
  },
  correctEmail: {
    title: 'What is the right email?',
    explanation: 'We will send another code to it.',
    submit: 'Send the code',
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
    signOut: 'Sign out',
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
