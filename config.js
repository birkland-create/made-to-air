// Made to Air settings. Nothing secret goes in this file: it is public.
window.MTA_CONFIG = {
  // Test mode: "Create my spot" skips payment and shows the order as placed.
  // Set to false once Stripe Payment Links are added below.
  testMode: true,

  // The AI writer. Leave as is; it's the server file in api/. Set to "" to use the built-in templates only.
  aiEndpoint: 'api/write.php',

  // Storyboard sketches (Google image model). Needs GEMINI_API_KEY in mta-secret.php.
  storyboardEndpoint: 'api/storyboard.php',
  // AI scene key frames for the rough cut (same Gemini key as storyboards), and how many scene changes before checkout.
  keyframeEndpoint: 'api/keyframe.php',
  keyframeRedos: 3,
  // Records created spots so the AI never writes the same idea for another business in that market.
  claimEndpoint: 'api/claim.php',
  // Saves progress under an emailed link and emails scripts and storyboards.
  saveEndpoint: 'api/save.php',

  // Add-on prices (dollars). Every package makes the spot for TV or for social; the other one is an add-on.
  otherFormatPrice: 49,
  spanishPrice: 99,
  subtitlesPrice: 49,

  // Stripe Payment Links (public URLs from the Stripe dashboard). Leave blank until set up.
  paymentLinks: {
    screentest: "",
    onair: "",
    onair_installments: "",
    directors: "",
    directors_installments: ""
  },

  // Demo only: concepts already claimed in a market. The live version reads these from the shared database.
  claimed: [
    { concept: 'Every Driveway', market: 'Columbia, TN' },
    { concept: 'Movie Trailer', market: 'Columbia, TN' }
  ]
};
