/**
 * English text for the home page sections, top to bottom. Same keys as landing.sw.js.
 * Icons, links, photos and the sample figures' layout are in src/site/content.js; lists here
 * pair with the lists there by position.
 */
export const landingCopy = {
  hero: {
    eyebrow: 'Dairy farm management for Kenya',
    title: 'Every litre. Every cow.',
    titleHighlight: 'Every shilling.',
    intro: 'Maziwa Smart replaces the milk notebook. Record milk per cow, catch every heat, plan feed and know which buyer owes you, from one account your whole farm shares.',
    highlights: [
      'Phone, tablet or computer',
      'Keeps working without network',
      'One account for the whole team',
    ],
  },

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

  problems: {
    title: 'Sound familiar?',
    items: [
      { title: 'The notebook goes missing', text: 'It gets wet, torn or misplaced, and nobody can say how much each cow gave last month.' },
      { title: 'Payments slip through', text: 'Neighbours, hotels and the collection centre all take milk. Who has paid, and who still owes?' },
      { title: 'A heat is missed', text: 'One missed heat means weeks of lost milk and a longer wait for the next calf.' },
    ],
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

  moreFeatures: {
    title: 'Built for the real work of a farm',
    items: [
      { title: 'Works offline', text: 'No network in the shed? Keep recording. Everything sends when you reconnect.' },
      { title: 'Milk safety', text: 'Keep treatment records and see which cows’ milk must not be sold yet.' },
      { title: 'Cost per litre', text: 'Record income and expenses and find out which cows make you money.' },
      { title: 'Staff and payroll', text: 'Give each milker and herdsman the right access, plan daily tasks and run payroll.' },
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

  // Farmer stories: real quotes only, published with the farm's permission. One card per entry.
  testimonials: {
    eyebrow: 'Farmer stories',
    title: 'From farmers using Maziwa Smart',
    intro: 'More farmer stories are on the way.',
    quotesLang: 'en', // the language the quotes were given in; marked on pages in another language
    items: [
      {
        quote: 'Before Maziwa Smart, our production averaged 11 litres. Three months later, we average 18. Heat cycles are much clearer, and running the farm is no longer stressful. It is more efficient and saves us time.',
        name: 'Kamau’s Farm',
        location: 'Nakuru County',
        herd: '15 cows',
      },
      {
        quote: 'Before Maziwa Smart, we were guessing at our feed ratios and hoping for a good milk yield at the end of the month. Now we track our finances alongside the breeding records, so we know where every shilling goes and how it affects our output. It is the control centre our farm was missing.',
        name: 'Unaitas Farm',
        location: 'Kiambu County',
        herd: '25 cows',
      },
    ],
  },

  plans: [
    {
      name: 'Starter',
      period: 'month',
      audience: 'Small family farms getting off the notebook',
      features: [
        'Milk records for every cow, morning, midday and evening',
        'Herd register and cow history',
        'Heat, service and calving dates',
        'Works offline',
      ],
    },
    {
      name: 'Farm',
      period: 'month',
      audience: 'Commercial farms with workers and buyers',
      features: [
        'Everything in Starter',
        'Feed rations and feed stock',
        'Buyer accounts and statements you can share',
        'Income, expenses and cost per litre',
        'Staff records and payroll',
      ],
    },
    {
      name: 'Cooperative',
      period: 'month',
      audience: 'Dairy cooperatives and groups of farms',
      features: [
        'Everything in Farm',
        'Onboard member farmers',
        'Separate, private records per farm',
        'Member dashboards',
      ],
    },
  ],

  pricing: {
    eyebrow: 'Pricing',
    title: 'Simple pricing in Kenya shillings',
    intro: 'We are finalising our plans. Start free today, and we will tell you before any paid plan begins.',
    comingSoon: 'Price coming soon',
    start: 'Unlock free trial',
    ask: 'Ask about pricing on WhatsApp',
  },
};
