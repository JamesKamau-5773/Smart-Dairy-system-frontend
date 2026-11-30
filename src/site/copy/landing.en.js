/**
 * English text for the home page sections, top to bottom. Same keys as landing.sw.js.
 * Icons, links, photos and the sample figures' layout are in src/site/content.js; lists here
 * pair with the lists there by position.
 */
export const landingCopy = {
  hero: {
    title: 'Know what every cow earns you.',
    intro: 'Maziwa Smart turns your daily milk, breeding and sales records into clear answers: which cows pay, which cost you, and who still owes you money. On your phone, even without network.',
    // Under the call to action, only while subscriptions are live (SUBSCRIPTIONS_LIVE).
    liveNote: 'No card or M-Pesa needed to start. English and Kiswahili.',
  },

  // The outcome strip under the hero (#features): one card per outcome page, in the order of
  // OUTCOME_PAGES in src/site/content.js.
  outcomes: [
    { title: 'Know which cows pay you', text: 'See every cow’s litres and how today compares with her last 7 days.' },
    { title: 'Catch a sick cow early', text: 'A sudden drop in milk is flagged so you can call the vet sooner.' },
    { title: 'Never sell held-back milk', text: 'Milk from a cow on hold stays locked until it’s released.' },
    { title: 'Get paid every shilling', text: 'Every buyer’s balance, up to date, with statements to share.' },
    { title: 'Never miss a heat or calving', text: 'Heat, service, pregnancy checks and calving in one place.' },
    { title: 'Your farm runs right when you’re away', text: 'See who milked, who recorded, and what each worker can open.' },
  ],

  // The closing section's line on the home page, only while subscriptions are live.
  liveClosing: 'Run your dairy like a business, from about the price of a litre of milk a day.',

  // A drawing of the app with fixed sample figures; it never calls the API.
  dashboardPreview: {
    eyebrow: 'The dashboard',
    title: 'Your whole farm on one screen',
    intro: 'Open Maziwa Smart on a computer in the office or a phone in the shed. Everyone on the farm sees the same records.',
    label: 'Maziwa Smart dashboard on a computer and the milk recording screen on a phone, shown with sample data',
    workspaceLabel: 'Active Workspace',
    menu: [
      { items: ['Command Center'] },
      { group: 'Operations', items: ['Production Log', 'Milk Usage', 'Daily Routine', 'Farm Task View'] },
      { group: 'Herd Management', items: ['Cow Register', 'AI & Pregnancy', 'Medical Records', 'Milk Drop Alerts'] },
      { group: 'Feed Planning', items: ['Feed Planner', 'Feed Mixing Planner'] },
      { group: 'Finance & Supply', items: ['Buyer List'] },
    ],
    page: 'Dashboard',
    status: 'Online',
    role: 'Farmer',
    heading: 'Daily Summary',
    subheading: 'Habari ya mchana',
    sampleLabel: 'Sample data',
    summary: ['Transaction revenue', 'Today’s feed cost', 'Daily profit'],
    stats: [
      { label: 'Total milk (today)', unit: 'Litres' },
      { label: 'Saleable milk (today)', unit: 'Litres' },
      { label: 'Milk sold (today)', unit: 'Litres' },
      { label: 'Milk remaining', unit: 'Litres' },
      { label: 'Cows milked', unit: 'Cows' },
      { label: 'Avg. per cow', unit: 'L/cow' },
      { label: 'Profit per litre', unit: 'KES' },
    ],
    trend: {
      title: 'Milk Production Trend',
      ranges: ['30 days', '90 days', 'All time'],
      xLabels: ['13 Oct', '20 Oct', '27 Oct', '3 Nov', 'Today'],
    },
    phone: {
      eyebrow: 'Morning milking',
      title: 'Record milk',
      button: 'Save milking',
      status: 'Offline · will send later',
    },
  },

  showcase: {
    title: 'Your whole dairy farm, in one app',
    intro: 'Milk, money, herd and feed, the way you already run your farm.',
    tabsLabel: 'What Maziwa Smart does',
    tabs: [
      {
        tab: 'Milk',
        headline: 'Know every litre, every day',
        benefits: [
          'Log milk per cow, morning and evening.',
          'See daily totals and verified entries.',
          'Spot a dip early, before it costs you.',
        ],
        screens: [
          'Daily Milk Log screen listing litres recorded per cow for the morning and evening milking',
          'Milk Production Trend chart showing the farm’s daily milk totals over time',
        ],
      },
      {
        tab: 'Money',
        headline: 'Know who owes you',
        benefits: [
          'Every buyer’s balance at a glance.',
          'An agreed rate per buyer.',
          'Milk statements sent on WhatsApp.',
        ],
        screens: [
          'Buyer List screen listing milk buyers with their rate and balance owed',
        ],
      },
      {
        tab: 'Herd',
        headline: 'Never miss a heat',
        benefits: [
          'Alerts for cows in heat, with the next watch window.',
          'Log each AI service and the bull used.',
          'Pending vet checks and expected calving dates.',
        ],
        screens: [
          'AI and Pregnancy screen with a cow-in-heat alert and a list of pending vet checks',
        ],
      },
      {
        tab: 'Feed',
        headline: 'Feed every cow the right amount',
        benefits: [
          'A daily milk target for every cow.',
          'Kg per head and per feeding for each group.',
          'Groups for lactating cows, dry cows, calves and heifers.',
        ],
        screens: [
          'Herd Feeding Groups screen showing kilograms of feed per head for each group',
          'Saved Cow Goals screen showing a daily milk target for each cow',
        ],
      },
    ],
  },

  steps: {
    title: 'Start in three steps',
    items: [
      { title: 'Create your farm', text: 'Sign up with your phone in a few minutes.' },
      { title: 'Add your cows', text: 'Enter each cow’s name or tag. Add your workers if you have them.' },
      { title: 'Record the next milking', text: 'Log litres per cow and watch your records build up from day one.' },
    ],
  },

  faq: {
    title: 'Frequently asked questions',
    items: [
      {
        q: 'What is Maziwa Smart?',
        a: 'Maziwa Smart is dairy farm management software made for Kenyan farmers. It keeps your milk records, cow details, breeding dates, feed, buyers and money in one place, on your phone or computer.',
      },
      {
        q: 'Can I try it before I sign up?',
        a: 'Yes. Tap “Launch live demo” to look around a demo farm for a while, without creating an account.',
      },
      {
        q: 'Does it work without internet?',
        a: 'Yes. You can record milk and other daily work when the network is down. Maziwa Smart saves the entries on your phone and sends them automatically once you are back online.',
      },
      {
        q: 'Do I need a computer?',
        a: 'No. Maziwa Smart runs in the browser on any smartphone. You can add it to your home screen and open it like an app: on Android from the browser menu, on iPhone from Share, then Add to Home Screen.',
      },
      {
        q: 'Can my workers use it too?',
        a: 'Yes. Add your milkers, herdsmen and clerks as staff. Each person only sees the pages you give them access to.',
      },
      {
        q: 'Is it suitable for a cooperative?',
        a: 'Yes. A cooperative can onboard its member farmers, and each farm keeps its own private records.',
      },
      {
        q: 'Can I give buyers a receipt?',
        a: 'Yes. Every payment you record in the Ledger has a receipt you can preview, download as a PDF, or share from your phone, for example on WhatsApp.',
      },
      {
        q: 'Is my farm data safe?',
        a: 'Every farm’s records are kept separate, and only the people you add to your farm can see them. Each person signs in with their own phone number or email and password, or with Google.',
      },
      {
        q: 'Is it available in Kiswahili?',
        a: 'Yes. Switch between English and Kiswahili on the sign-in screen or from your profile menu. Your phone remembers the choice.',
      },
      {
        q: 'How much does it cost?',
        a: 'You can start free today. We are finalising our paid plans, and we will tell you before any of them begins. Call or WhatsApp us if you want to ask about pricing.',
      },
      {
        q: 'How do I get started?',
        a: 'Create an account, add your cows, and start recording milk the same day. If you need help setting up, call or WhatsApp us.',
      },
    ],
  },
};
