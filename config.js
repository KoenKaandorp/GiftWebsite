// Everything you want to personalise lives in this file.
window.CONFIG = {
  title: "Happy Anniversary",
  subtitle: "two years of us",          // small line on the start screen and collage ("" to hide)
  startLabel: "Tap to start",

  defaultTheme: "scrapbook",            // scrapbook | valentine | christmas | ocean

  music: "music/song.mp3",              // "" for no music

  // Run `npm run photos` after changing the photos/ folder.
  photos: [
    // PHOTOS-START
    "photos/placeholder-01.png",
    "photos/placeholder-02.png",
    "photos/placeholder-03.png",
    "photos/placeholder-04.png",
    "photos/placeholder-05.png",
    "photos/placeholder-06.png",
    "photos/placeholder-07.png",
    "photos/placeholder-08.png",
    "photos/placeholder-09.png",
    "photos/placeholder-10.png",
    "photos/placeholder-11.png",
    "photos/placeholder-12.png",
    "photos/placeholder-13.png",
    "photos/placeholder-14.png",
    "photos/placeholder-15.png",
    "photos/placeholder-16.png",
    "photos/placeholder-17.png",
    "photos/placeholder-18.png",
    "photos/placeholder-19.png",
    "photos/placeholder-20.png",
    // PHOTOS-END
  ],

  // Shown as a full-screen card after that many kept photos (1-12).
  // Use \n for a line break.
  messages: [
    { after: 3, text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit." },
    { after: 6, text: "Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua." },
    { after: 9, text: "Ut enim ad minim veniam, quis nostrud exercitation ullamco." },
    { after: 12, text: "Duis aute irure dolor in reprehenderit.\nNow look what you made..." },
  ],

  // Optional image files that replace a theme's drawn background, e.g. "images/paper.jpg".
  // Collage images look best at 2160x2700.
  themes: {
    scrapbook: { gameBackground: "", collageBackground: "" },
    valentine: { gameBackground: "", collageBackground: "" },
    christmas: { gameBackground: "", collageBackground: "" },
    ocean:     { gameBackground: "", collageBackground: "" },
  },
};
