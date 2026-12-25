// The switches for saving anything outside the player's own device.
// Nothing is sent when API is empty.
export const CONFIG = {
  SITE: 'run-di-fare.vercel.app', // shared by copies that aren't on their own web address
  API: '', // the web app address from backend/Code.gs
  // This branch is a sponsor pitch. It must never be merged into main.
  DEMO: { NAME: 'Knutsford Express', PRIZE: 'a free round trip' },
  EMAILS: false, // the "tell me about new features" form. Needs API, a contact in privacy.html, and OIC registration.
};
