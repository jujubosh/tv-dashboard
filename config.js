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

  // Seasonal skins for the main and archived v1 dashboards, on and off by date.
  // from/to are 'MM-DD' and both days are included; on any other day the pages
  // wear their normal look. Remove a line to drop a skin. Preview one early
  // by adding ?season=newyear to the address (?season=off for none).
  // The drawings live in seasons/.
  // For a one-time run use full dates ('2026-12-27'). The first match wins.
  seasons: [
    { id: 'newyear',   from: '2026-12-27', to: '2026-12-29' },  // early start, this year only
    { id: 'christmas', from: '12-01', to: '12-29' },
    { id: 'newyear',   from: '12-30', to: '01-01' },
  ],

  // Slides, in order, with how long each stays up (seconds).
  // Remove a line to drop a slide; data-driven slides (calendar,
  // photos, alerts) hide themselves until their data arrives.
  slides: [
    { id: 'current',  secs: 12 },  // live station conditions
    { id: 'station',  secs: 10 },  // rain totals, indoor, solar, gusts
    { id: 'trends',   secs: 12 },  // 24-hour station graphs
    { id: 'month',    secs: 25 },  // Google Calendar month view
    { id: 'photos',   secs: 16 },  // photo album — first of two visits
    { id: 'extended', secs: 10 },  // 5-day forecast cards
    { id: 'local',    secs: 12 },  // NWS forecast text
    { id: 'upcoming', secs: 15 },  // next 7 days, agenda style
    { id: 'radar',    secs: 12 },  // animated radar
    { id: 'photos',   secs: 16 },  // photo album — second of two visits
    { id: 'almanac',  secs: 8  },  // sun & moon
    { id: 'alerts',   secs: 15 },  // NWS alerts (only when active)
  ],
  // Exactly two photos entries above. Each visit shows this many pictures.
  photosPerVisit: 2,
  photoSecs: 8,                 // each photo inside a photos slide

  // Night mode: dims to a quiet clock + temperature. Tap to wake.
  night: { enabled: true, start: '22:00', end: '06:00', wakeMins: 2 },

  // Touch: tap right third = next, left third = back, middle = pause.
  pauseMins: 5,                 // a paused slide resumes after this

  // If the station's last report is older than this, say so and fall
  // back to Open-Meteo for current conditions.
  stationStaleMins: 20,

  // Wind compass: centred on the station's coordinates from Ambient. If the
  // house isn't in the middle, set its exact lat/lon here (from Google Maps:
  // right-click the roof > copy the numbers). zoom 18 ≈ 240 m across, 19 ≈ 120 m.
  home: { lat: 35.11090, lon: -81.05274, zoom: 19 },

  // Background music. Files live in music/. By default each screen starts on
  // a random track and then plays through the others ('shuffle'); set track
  // to 1, 2 or 3 to always use one. Any screen can override with ?music=2 or
  // ?music=off. Browsers block sound until a first tap unless the kiosk
  // allows autoplay (Fully Kiosk: Web Content Settings > Autoplay Audio).
  music: {
    enabled: true,
    track: 'shuffle',
    volume: 0.35,
    tracks: [
      { name: 'Weather Channel Jazz', file: 'track1.mp3' },
      { name: 'Rainy Night Jazz-Hop', file: 'track2.mp3' },
      { name: 'Miami 1987 Synthwave', file: 'track3.mp3' },
    ],
  },
};
