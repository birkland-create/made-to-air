// Made to Air settings. Nothing secret goes in this file: it is public.
window.MTA_CONFIG = {
  // Test mode: "Create my spot" skips payment and shows the order as placed.
  // Set to false once Stripe Payment Links are added below.
  testMode: true,

  // Stripe Payment Links (public URLs from the Stripe dashboard). Leave blank until set up.
  paymentLinks: {
    screentest: "",
    onair: "",
    onair_installments: "",
    directors: "",
    directors_installments: ""
  }
};
