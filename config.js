// ====== SETTINGS ======
// Ilagay dito ang galing sa iyong Google AdSense account (adsense.google.com).
// Habang blangko ang ADSENSE_CLIENT, walang ads na lalabas.
window.SITE_CONFIG = {
  siteName: "Lumang Sine",

  // Publisher ID mo, hal. "ca-pub-1234567890123456"
  ADSENSE_CLIENT: "",

  // Ad unit slot IDs (AdSense > Ads > By ad unit > Display ads). Puwedeng iisa lang.
  ADSENSE_SLOTS: {
    banner: "",   // sa pagitan ng mga row ng pelikula
    player: ""    // sa ilalim ng video player
  },

  // Dagdag na mga row: sarili mong video o YouTube video na may pahintulot/opisyal.
  // Lalabas lang ang isang row kung may laman ang "items".
  // YouTube: ilagay ang 11-character ID (ang nasa dulo ng youtube.com/watch?v=XXXXXXXXXXX).
  // Sariling video: ilagay ang .mp4 file sa folder na "videos" at isulat ang path.
  EXTRA_ROWS: [
    {
      title: "Mga sarili kong video",
      items: [
        // { title: "Unang maikling pelikula ko", year: 2026, desc: "Kuha sa Batangas.", video: "videos/unang-pelikula.mp4", poster: "videos/unang-pelikula.jpg" },
      ]
    },
    {
      title: "Mula sa YouTube",
      items: [
        // { title: "Pamagat ng video", desc: "Opisyal na upload ng may-ari.", youtube: "XXXXXXXXXXX" },
      ]
    }
  ]
};
