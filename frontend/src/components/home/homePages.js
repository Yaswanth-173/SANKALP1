/**
 * Look and "how this page works" tips for each homeowner page. The header
 * (HomePageHeader) picks the entry whose `match` fits the current address.
 *   icon  - a drawing name from components/dashboard/AnimatedIcon.jsx
 *   tone  - one of the .tone-* classes in index.css (the page's own colour)
 *   steps - three short, plain steps; leave out on detail pages
 * Every step is also in the Telugu/Hindi phrase table (phrases/app-home.js).
 */
export const HOME_PAGES = [
  {
    match: /^\/dashboard\/projects\/[^/]+/,
    icon: 'projects',
    tone: 'tone-gold',
  },
  {
    match: /^\/dashboard\/projects\/?$/,
    icon: 'projects',
    tone: 'tone-gold',
    steps: [
      'Tap New project and give your house a name.',
      'Add your supervisor and contractors with their Sankalp ID.',
      'Open a project to see its team, budget and updates.',
    ],
  },
  {
    match: /^\/dashboard\/tasks/,
    icon: 'tasks',
    tone: 'tone-ember',
    steps: [
      'Tap New task: work to do, materials to order or a site visit.',
      'Give it a date and choose who should do it.',
      'Move it from To do to In progress to Done as work happens.',
    ],
  },
  {
    match: /^\/dashboard\/progress/,
    icon: 'progress',
    tone: 'tone-mint',
    steps: [
      'Pick your house at the top of the page.',
      'Tap Add update to post photos, a note and the progress %.',
      'Watch the stages fill in as your house is built.',
    ],
  },
  {
    match: /^\/dashboard\/budget/,
    icon: 'budget',
    tone: 'tone-gold',
    steps: [
      'Set what each stage should cost in Budget planner.',
      'Record every payment with Add expense.',
      'See what is spent and what is left at a glance.',
    ],
  },
  {
    match: /^\/dashboard\/materials\/suppliers\//,
    icon: 'materials',
    tone: 'tone-sky',
  },
  {
    match: /^\/dashboard\/materials/,
    icon: 'materials',
    tone: 'tone-sky',
    steps: [
      'Use your location or choose your area.',
      'Search a material and see the shops near you.',
      'Add to cart and order. Follow it in My orders.',
    ],
  },
  {
    match: /^\/dashboard\/cost-comparison/,
    icon: 'compare',
    tone: 'tone-violet',
    steps: [
      'Search a material or pick a category.',
      'Sort by lowest price, rating or fastest delivery.',
      'Tick items to compare them side by side, then order.',
    ],
  },
  {
    match: /^\/dashboard\/professionals/,
    icon: 'people',
    tone: 'tone-violet',
    steps: [
      'Choose supervisors, contractors or material suppliers.',
      'Everyone here was approved by the Sankalp team.',
      'Add a supervisor or contractor to your project in one tap.',
    ],
  },
  {
    match: /^\/dashboard\/contractors\/[^/]+/,
    icon: 'hammer',
    tone: 'tone-ember',
  },
  {
    match: /^\/dashboard\/contractors/,
    icon: 'hammer',
    tone: 'tone-ember',
    steps: [
      'Browse the trades your house needs.',
      'Open a trade to see the contractors registered for it.',
      'Add one to your project, or save the trade to your cart.',
    ],
  },
  {
    match: /^\/dashboard\/cart/,
    icon: 'cart',
    tone: 'tone-rose',
    steps: [
      'Save the trades you need from the contractor directory.',
      'Agree the work and the price with the contractor directly.',
      'Add them to your project from Professionals.',
    ],
  },
  {
    match: /^\/dashboard\/messages/,
    icon: 'messages',
    tone: 'tone-sky',
    steps: [
      'Tap New and add someone you deal with.',
      'Write down what you discussed and agreed.',
      'It is your private record: only you can see it.',
    ],
  },
  {
    match: /^\/dashboard\/calendar/,
    icon: 'calendar',
    tone: 'tone-violet',
    steps: [
      'Tap a day to see what is planned.',
      'Add site visits, deliveries and milestones.',
      'Material orders add their delivery day by themselves.',
    ],
  },
  {
    match: /^\/dashboard\/notes/,
    icon: 'notes',
    tone: 'tone-gold',
    steps: [
      'Type in the box at the top to add a note.',
      'Keep questions, measurements and choices here.',
      'Tap a note to change it, or delete it when done.',
    ],
  },
  {
    match: /^\/dashboard\/settings/,
    icon: 'settings',
    tone: 'tone-sky',
    steps: [
      'Update your name, phone and city in Profile.',
      'Pick light or dark and your language.',
      'Turn email updates on or off in Notifications.',
    ],
  },
]

export function homePageFor(pathname) {
  return HOME_PAGES.find((p) => p.match.test(pathname)) || null
}
