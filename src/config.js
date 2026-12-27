// The switches for saving anything outside the player's own device.
// Nothing is sent when API is empty.
export const CONFIG = {
  SITE: 'rundifare.com', // the address in every shared message
  FIRST_DAY: '2026-12-24', // the day of game #1, for the number in shared messages
  CREWS: false, // private crews. Turn on only after deploying the new backend/Code.gs.
  API: 'https://script.google.com/macros/s/AKfycbxBw0llk5YmqCBfCa07tCfM-77_bEszDpGz9I3k7OkGpb7GQPmsyDEXSlKlPjme0QrV7Q/exec', // the web app address from backend/Code.gs
  EMAILS: false, // the "tell me about new features" form. Needs API, a contact in privacy.html, and OIC registration.
};
