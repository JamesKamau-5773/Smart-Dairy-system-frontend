/**
 * English text for the home page sections, top to bottom. Same keys as landing.sw.js.
 * Icons, links, photos and the sample figures' layout are in src/site/content.js; lists here
 * pair with the lists there by position.
 */
export const landingCopy = {
  hero: {
    title: 'Know what every cow earns you.',
    intro: 'Stop guessing and stop worrying. See which cows pay, who owes you and what needs attention today. On your phone, even without network.',
    // Under the call to action, only while subscriptions are live (SUBSCRIPTIONS_LIVE); the
    // lowest monthly price and the standard trial days come from PRICING (the founding offer
    // stays on the pricing page, with its conditions).
    liveNote: ({ fromMonthly, trialDays }) => `Plans from KES ${fromMonthly}/month. Try it free for ${trialDays} days, full access.`,
    // Under the note (or the buttons), always.
    proof: 'Trusted by commercial dairy farms across Nakuru and Kiambu.',
  },

  // The outcome strip under the hero (#features): one card per outcome page, in the order of
  // OUTCOME_PAGES in src/site/content.js.
  outcomes: [
    { title: 'Know which cows pay you', text: 'See every cow’s litres and how today compares with her last 7 days.' },
    { title: 'Catch a sick cow before you lose more milk', text: 'A sudden drop in milk is flagged so you can call the vet sooner.' },
    { title: 'Never sell held-back milk', text: 'Milk from a cow on hold stays locked until it’s released.' },
    { title: 'Get paid every shilling', text: 'Every buyer’s balance, up to date, with statements to share.' },
    { title: 'Never miss a heat or calving', text: 'Heat, service, pregnancy checks and calving in one place.' },
    { title: 'Travel without worrying about the farm', text: 'See who milked, who recorded, and what each worker can open.' },
  ],

  // A drawing of the app with fixed sample figures; it never calls the API.
  dashboardPreview: {
    eyebrow: 'The dashboard',
    title: 'See your whole farm at a glance. Run it from wherever you are.',
    intro: 'Open Maziwa Smart on a computer in the office or a phone in the shed. Everyone on the farm sees the same real-time records, so you stay in control even when you are away.',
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
        headline: 'Track every shilling and build a bankable farm',
        benefits: [
          'See daily revenue, feed costs, and profit per litre in real time.',
          'Keep every buyer’s balance up to date and share clean, professional statements.',
          'Build structured financial and production reports you can share with banks and SACCOs to prove your farm’s performance.',
        ],
        // One supporting line under the benefits (only this tab has one).
        note: 'Catching one missed heat cycle or recovering one forgotten buyer balance pays for your subscription.',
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

  // The FAQ: `items`, then `subscriptionItems` only while SUBSCRIPTIONS_LIVE (their answers
  // receive the prices from PRICING, formatted), then `moreItems`. The FAQPage JSON-LD mirrors
  // exactly what is shown.
  faq: {
    title: 'Frequently asked questions',
    items: [
      { q: 'Does it work without network?', a: 'Yes. Record milk and other work offline; it saves to your account when your phone connects.' },
      { q: 'Is it in Kiswahili?', a: 'Yes. Every screen works in English and Kiswahili.' },
      { q: 'Can my workers use it?', a: 'Yes. Each worker gets their own login and sees only the pages you allow.' },
      { q: 'Is my farm’s data private?', a: 'Your records are visible only to the people added to your farm’s account.' },
    ],
    subscriptionItems: [
      { q: 'How much does it cost?', a: ({ monthly }) => `It depends on your herd: KES ${monthly[0]}, ${monthly[1]} or ${monthly[2]} a month for small, growing and large herds. Every feature is included.` },
      { q: 'Do I need to pay to start?', a: ({ trialDays }) => `No. You get ${trialDays} days free, with no card or M-Pesa needed.` },
      { q: 'What happens if I don’t renew?', a: () => 'Your farm becomes read-only. You can still see your records and download their PDFs; nothing is deleted. Paying unlocks everything at once.' },
      { q: 'How do I pay?', a: () => 'With M-Pesa.' },
    ],
    moreItems: [
      {
        q: 'Can I use these records to apply for a bank or SACCO loan?',
        a: 'Yes. Every milking, feed and sales entry builds clean, organized production and cash-flow records you can share with lenders. Banks and SACCOs make the final lending decision, but Maziwa Smart gives you the consistent, dated track record they look for.',
      },
      {
        q: 'What is Maziwa Smart?',
        a: 'Maziwa Smart is dairy farm management software made for Kenyan farmers. It keeps your milk records, cow details, breeding dates, feed, buyers and money in one place, on your phone or computer.',
      },
      {
        q: 'Can I try it before I sign up?',
        a: 'Yes. Tap “Launch live demo” to look around a demo farm for a while, without creating an account.',
      },
      {
        q: 'Do I need a computer?',
        a: 'No. Maziwa Smart runs in the browser on any smartphone. You can add it to your home screen and open it like an app: on Android from the browser menu, on iPhone from Share, then Add to Home Screen.',
      },
      {
        q: 'Can I give buyers a receipt?',
        a: 'Yes. Every payment you record in the Ledger has a receipt you can preview, download as a PDF, or share from your phone, for example on WhatsApp.',
      },
    ],
  },
  // Consent: quotes and photo used with the farmers' permission, confirmed by Mau, 2026-11-30.
  testimonials: {
    eyebrow: 'Farmer stories',
    title: 'From farmers using Maziwa Smart',
    intro: 'More farmer stories are on the way.',
    quotesLang: 'en', // the language the quotes were given in; marked on pages in another language
    items: [
      {
        lead: 'Running the farm is no longer stressful.', // large text above the quote, from the farmer's own words; optional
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
};
