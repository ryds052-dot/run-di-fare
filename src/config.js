// The switches for saving anything outside the player's own device.
// Nothing is sent when API is empty.
export const CONFIG = {
  SITE: 'run-di-fare.vercel.app', // shared by copies that aren't on their own web address
  API: 'https://script.google.com/macros/s/AKfycbxBw0llk5YmqCBfCa07tCfM-77_bEszDpGz9I3k7OkGpb7GQPmsyDEXSlKlPjme0QrV7Q/exec', // the web app address from backend/Code.gs
  EMAILS: false, // the "tell me about new features" form. Needs API, a contact in privacy.html, and OIC registration.
};
