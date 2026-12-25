// The switches for saving anything outside the player's own device.
// Nothing is sent when API is empty.
export const CONFIG = {
  SITE: 'run-di-fare.vercel.app', // shared by copies that aren't on their own web address
  API: 'https://script.google.com/macros/s/AKfycbxBw0llk5YmqCBfCa07tCfM-77_bEszDpGz9I3k7OkGpb7GQPmsyDEXSlKlPjme0QrV7Q/exec', // the web app address from backend/Code.gs
  // Player accounts. Off while URL and KEY are empty. Read accounts/README.md before filling them in.
  ACCOUNTS: {
    URL: 'https://ztdrpsojpzkywdasejox.supabase.co', // https://yourproject.supabase.co
    KEY: 'sb_publishable_K0tjHoShzM3WRhFYG-GwiQ_uxvUDcnh', // the publishable key. Never put a secret key here.
    GOOGLE: false, // true once Google sign-in is set up in Supabase
    POLICY: '2026-12-25', // the date on privacy.html, saved with each sign-up
  },
  EMAILS: false, // the "tell me about new features" form. Needs API, a contact in privacy.html, and OIC registration.
};
