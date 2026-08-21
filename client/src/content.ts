export type PersonalMemory = {
  photoUrl: string;
};

/**
 * PERSONALIZATION FILE
 * Replace only these values. Add a public audio URL and up to five public photo URLs.
 */
export const BIRTHDAY_CONTENT = {
  recipientName: "Sanele",
  petName: "Baby Love",
  birthdayDate: "1 September",
  introMessage: "Happy Birthday, Baby Love.\n1 September is your day, Sanele ♥️",
  loveLetter: "My Baby Love,\n\nEvery picture here reminds me how lucky I am to have you. You make ordinary moments feel like magic, and I hope this new year brings you every beautiful thing your heart is hoping for.\n\nHappy Birthday, Sanele. I love you always. ♥️",
  musicUrl: "/assets/sanele-birthday-song.mp3",
  wishes: [
    "Happy Birthday, Baby Love. ♥️",
    "1 September is brighter because you were born.",
    "Sanele, you are my favorite kind of magic. ✨",
    "Thank you for the love, laughs, and beautiful memories.",
    "May this new year give you everything your heart is hoping for. 🤍",
  ],
  memories: [
    { photoUrl: "/assets/sanele-01.png" },
    { photoUrl: "/assets/sanele-02.png" },
    { photoUrl: "/assets/sanele-03.png" },
    { photoUrl: "/assets/sanele-04.png" },
    { photoUrl: "/assets/sanele-05.png" },
    { photoUrl: "/assets/sanele-06.png" },
    { photoUrl: "/assets/sanele-07.png" },
  ] satisfies PersonalMemory[],
};
