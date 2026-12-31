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

  // Seasonal skins, on and off by date. The first match wins, so holidays are
  // listed above the longer seasons; on any other day the page wears its normal
  // look. Remove a line to drop a skin. Both from and to are included. Dates:
  //   '02-14' every year · '2027-02-14' once · 'easter-10' · '11/thu/4+1' (day
  //   after the 4th Thursday of November) · '05/mon/-1' (last Monday of May)
  // Preview any of them with ?season=<id> (?season=off for none).
  // The drawings live in seasons/. The v1 archive has christmas and newyear only.
  seasons: [
    { id: 'birthday',     from: '01-05', to: '01-05' },
    { id: 'birthday',     from: '02-19', to: '02-19' },
    { id: 'birthday',     from: '07-20', to: '07-20' },
    { id: 'auburn',       days: 'games' },                   // the list below
    { id: 'newyear',      from: '12-27', to: '01-03' },
    { id: 'valentines',   from: '02-05', to: '02-14' },
    { id: 'stpatricks',   from: '03-10', to: '03-17' },
    { id: 'easter',       from: 'easter-10', to: 'easter' },
    { id: 'mothersday',   from: '05/sun/2-2', to: '05/sun/2' },
    { id: 'memorial',     from: '05/mon/-1-3', to: '05/mon/-1' },
    { id: 'fathersday',   from: '06/sun/3-2', to: '06/sun/3' },
    { id: 'july4',        from: '06-28', to: '07-05' },
    { id: 'halloween',    from: '10-15', to: '10-31' },
    { id: 'veterans',     from: '11-10', to: '11-11' },
    { id: 'thanksgiving', from: '11/thu/4-12', to: '11/thu/4' },
    { id: 'christmas',    from: '11/thu/4+1', to: '12-26' },
    { id: 'spring',       from: '03-20', to: '05-31' },
    { id: 'summer',       from: '06-01', to: '08-31' },
    { id: 'fall',         from: '09-22', to: '11-30' },
  ],

  // Auburn football. Times are Eastern; leave time out until it's announced.
  games: [
    { date: '2026-12-30', vs: 'vs. Louisville', where: 'Gator Bowl, Jacksonville', time: '11:30 AM' },
    { date: '2027-08-28', vs: 'vs. Middle Tennessee', where: 'Jordan-Hare Stadium' },
    { date: '2027-09-04', vs: 'vs. Vanderbilt', where: 'Nissan Stadium, Nashville' },
    { date: '2027-09-11', vs: 'vs. Georgia', where: 'Jordan-Hare Stadium' },
    { date: '2027-09-18', vs: 'vs. Austin Peay', where: 'Jordan-Hare Stadium' },
    { date: '2027-09-25', vs: 'at Notre Dame', where: 'South Bend' },
    { date: '2027-10-09', vs: 'vs. Texas A&M', where: 'Jordan-Hare Stadium' },
    { date: '2027-10-16', vs: 'at Texas', where: 'Austin' },
    { date: '2027-10-23', vs: 'at Kentucky', where: 'Lexington' },
    { date: '2027-11-06', vs: 'vs. Oklahoma', where: 'Jordan-Hare Stadium' },
    { date: '2027-11-13', vs: 'vs. South Carolina', where: 'Jordan-Hare Stadium' },
    { date: '2027-11-20', vs: 'at Missouri', where: 'Columbia' },
    { date: '2027-11-27', vs: 'vs. Alabama', where: 'Iron Bowl, Jordan-Hare Stadium' },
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

  // Background music: three long mixes cut into 12 parts of about 30 minutes,
  // in music/. Every page load starts on a random part and then plays through
  // the others ('shuffle'); set track to 1-12 to always use one. Any screen can
  // override with ?music=2 or ?music=off. Browsers block sound until a first tap
  // unless the kiosk allows autoplay (Fully Kiosk: Web Content Settings >
  // Autoplay Audio).
  music: {
    enabled: true,
    track: 'shuffle',
    volume: 0.35,
    tracks: [
      { name: 'Weather Channel Jazz 1', file: 'jazz-1.mp3' },
      { name: 'Weather Channel Jazz 2', file: 'jazz-2.mp3' },
      { name: 'Weather Channel Jazz 3', file: 'jazz-3.mp3' },
      { name: 'Rainy Night Jazz-Hop 1', file: 'rainy-night-1.mp3' },
      { name: 'Rainy Night Jazz-Hop 2', file: 'rainy-night-2.mp3' },
      { name: 'Rainy Night Jazz-Hop 3', file: 'rainy-night-3.mp3' },
      { name: 'Rainy Night Jazz-Hop 4', file: 'rainy-night-4.mp3' },
      { name: 'Rainy Night Jazz-Hop 5', file: 'rainy-night-5.mp3' },
      { name: 'Rainy Night Jazz-Hop 6', file: 'rainy-night-6.mp3' },
      { name: 'Miami 1987 Synthwave 1', file: 'synthwave-1.mp3' },
      { name: 'Miami 1987 Synthwave 2', file: 'synthwave-2.mp3' },
      { name: 'Miami 1987 Synthwave 3', file: 'synthwave-3.mp3' },
    ],
  },
};
