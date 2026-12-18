// ════════════════════════════════════════════════════════════════════
//  Dashboard settings. Nothing secret goes here: this file is public.
//  Keys, calendar links and album links live in GitHub secrets / .env
//  and reach the page inside the encrypted data/bundle.json.
// ════════════════════════════════════════════════════════════════════
window.DASH_CONFIG = {
  // Used until the weather station reports its own coordinates
  // (Ambient sends them with the device info), and for the forecast.
  lat: 35.1113,
  lon: -81.2265,
  locationName: 'Clover, SC',

  // Text in the blue logo box, top-left. "\n" = new line.
  logoText: 'THE\nWEATHER\nSTATION',

  // Slides, in order, with how long each stays up (seconds).
  // Remove a line to drop a slide; data-driven slides (calendar,
  // photos, alerts) hide themselves until their data arrives.
  slides: [
    { id: 'current',  secs: 12 },  // live station conditions
    { id: 'station',  secs: 10 },  // rain totals, indoor, solar, gusts
    { id: 'trends',   secs: 12 },  // 24-hour station graphs
    { id: 'month',    secs: 25 },  // Google Calendar month view
    { id: 'photos',   secs: 24 },  // photo album (several photos per visit)
    { id: 'extended', secs: 10 },  // 5-day forecast cards
    { id: 'local',    secs: 12 },  // NWS forecast text
    { id: 'upcoming', secs: 15 },  // next 7 days, agenda style
    { id: 'radar',    secs: 12 },  // animated radar
    { id: 'photos',   secs: 24 },  // photos again: they're the fun part
    { id: 'almanac',  secs: 8  },  // sun & moon
    { id: 'alerts',   secs: 15 },  // NWS alerts (only when active)
  ],
  photoSecs: 8,                 // each photo inside a photos slide

  // Night mode: dims to a quiet clock + temperature. Tap to wake.
  night: { enabled: true, start: '22:00', end: '06:00', wakeMins: 2 },

  // Touch: tap right third = next, left third = back, middle = pause.
  pauseMins: 5,                 // a paused slide resumes after this

  // If the station's last report is older than this, say so and fall
  // back to Open-Meteo for current conditions.
  stationStaleMins: 20,

  // Background music (drop a music.mp3 next to index.html). In Fully
  // Kiosk, also enable Web Content Settings > Autoplay Audio.
  music: false,
};
