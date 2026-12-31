// The work on show. Titles and descriptions only say what can be seen in the
// piece itself. Fields set to null show a "To write" note in npm run dev, and nothing on the live site.
//
// ai: the AI tool recorded inside the file itself. These pieces say so in their
// `kind`, wherever they appear. Keep that label while the artwork is AI-made.

const image = (slug, ext, w, h) => ({
  type: 'image', src: `/work/world/${slug}.webp`, full: `/work/full/${slug}.${ext}`, ratio: w / h,
})
const video = (slug, w, h, sound = false) => ({
  type: 'video', src: `/work/video/${slug}.mp4`, full: `/work/full/${slug}.mp4`,
  poster: `/work/full/${slug}-poster.jpg`, ratio: w / h, sound,
})

export const works = {
  'golden-state-retriever': { title: 'Golden State Retriever', kind: 'Mascot logo', ...image('golden-state-retriever', 'png', 1600, 1163),
    note: 'A retriever with a bat in its jaws, tied into a baseball script and tail.' },
  grandlax: { title: 'Grandlax', kind: 'Mascot logo', ...image('grandlax', 'png', 16, 9),
    note: 'Three fighters and a fox share one badge, each with their own light.' },
  '2l1veave': { title: '2L1VEAVE', kind: 'Mascot logo', ...image('2l1veave', 'png', 16, 9),
    note: 'A portrait in front of the New York skyline, signed in graffiti lettering.' },
  shogunspudd: { title: 'ShogunSpudd Gaming', kind: 'Mascot logo', ...image('shogunspudd', 'png', 16, 9),
    note: 'A tattooed swordsman breaking out of a red shield.' },
  'sassy-nasty': { title: 'Sassy Nasty', kind: 'Mascot logo', ...image('sassy-nasty', 'png', 16, 9),
    note: 'A rider and her horse, kept to leather browns and steel.' },
  pointprometheus: { title: 'PointPrometheus', kind: 'Mascot logo', ...image('pointprometheus', 'png', 16, 9),
    note: 'White suit, dark glasses, and a drill where the hand should be.' },
  starhardtrinity: { title: 'StarHardTrinity', kind: 'Mascot logo', ...image('starhardtrinity', 'png', 16, 9),
    note: 'Heavy armour, a hammer, and a split red and blue outline.' },
  'siki-g-tv': { title: 'Siki_G_TV', kind: 'Mascot logo', ...image('siki-g-tv', 'png', 16, 9),
    note: 'The streamer mid-reveal, shirt open on his own emblem.' },
  dahealthygamer: { title: 'DaHealthyGamer', kind: 'Mascot logo', ...image('dahealthygamer', 'png', 16, 9),
    note: 'Cap, stethoscope and controller, held in a cold blue crest.' },
  polesinholes: { title: 'Poles in Holes', kind: 'Mascot logo', ...image('polesinholes', 'jpg', 1, 1),
    note: 'A portrait, a kangaroo and a gum tree stacked above chrome lettering.' },

  'crowned-soldier': { title: 'The Crowned Soldier', kind: 'Character illustration', ...image('crowned-soldier', 'png', 2000, 1510),
    note: 'Half man, half ruin, one crown. Drawn in flat shapes with hard red rim light.' },
  jaun: { title: 'Jaun', kind: 'Theatre poster', ...image('jaun', 'png', 1131, 1600),
    note: 'Poster for a play based on the poetry of Jaun Elia: two figures and a sun in rings.' },
  'emote-rage': { title: 'Rage', kind: 'Fan-art emote', ...image('emote-rage', 'png', 1, 1),
    note: 'One feeling, readable at 28 pixels.' },
  'emote-storm': { title: 'Storm', kind: 'Fan-art emote', ...image('emote-storm', 'png', 1, 1),
    note: 'Clenched fists and a wall of lightning.' },
  'emote-stitches': { title: 'Stitches', kind: 'Fan-art emote', ...image('emote-stitches', 'png', 1, 1),
    note: 'Big eyes, bad intentions.' },
  'where-imagination': { title: 'Where Imagination Takes Form', kind: 'Lettering poster concept, made with AI', ...image('where-imagination', 'png', 5400, 7200), ai: 'Claude',
    note: 'The studio’s tagline as a night garden. The longest word is the wall everything grows from.' },

  vtuber: { title: 'Rainbow Idle', kind: '2D character animation', ...video('vtuber', 16, 9),
    note: 'A character who breathes, blinks and sways while a small friend walks past.' },
  overlay: { title: 'Afterlife1533', kind: 'Animated stream package', ...video('overlay', 848, 480),
    note: 'Camera frame, alerts, panels and screens that switch on like one machine.' },
  chibi: { title: 'Chibi Emotes & Badges', kind: 'Animated emote set', ...video('chibi', 640, 448, true),
    note: 'Eight moods and three badges built from one face.' },

  cola: { title: 'Cold Can', kind: 'Vertical product film', ...video('cola', 9, 16, true),
    note: 'Ice, condensation and one red can, cut to its sounds.' },
  runway: { title: 'New York Fashion Week 2025', kind: 'Vertical event film', ...video('runway', 9, 16, true),
    note: 'Twenty seconds from the empty hall to the runway.' },

  mucho: { title: 'Mucho', kind: 'Cup design', ...image('mucho', 'jpg', 3840, 2702),
    note: 'Takeaway cups in one deep purple, name running up the side.' },
  'etc-menu': { title: 'Etc.', kind: 'Menu design', ...image('etc-menu', 'png', 700, 1050),
    note: 'A clipboard menu with drawn ingredients and bold bands.' },
  seals: { title: 'Seven Seals', kind: 'Packaging film', ...video('seals', 9, 16),
    note: 'A black box opens on five small bottles.' },
  'saral-chai': { title: 'Saral Chai', kind: 'Packaging concept, made with AI', ...image('saral-chai', 'jpg', 2720, 1536), ai: 'Ideogram',
    note: 'Three tins for an imagined tea brand: morning, midday and night.' },
  'night-gardener': { title: 'The Night Gardener', kind: 'T-shirt concept, made with AI', ...image('night-gardener', 'png', 1360, 812), ai: 'Ideogram',
    note: 'A gardener who waters the tulips by moonlight, on navy and on white.' },
}
for (const [id, w] of Object.entries(works)) w.id = id

// Case studies for the selected projects. "seen" is taken from the artwork.
// objective, process, tools and result can only come from you.
export const cases = {
  grandlax: {
    seen: 'Four characters, one badge, and nobody gets to be the background.',
    objective: 'Give Grandlax a mark people recognise at a glance, with room for the whole crew.',
    process: 'We tried different directions and kept refining the one that held together. A single red outline binds the group, while each figure keeps a colour of its own: violet, electric blue, wine and acid green.',
    tools: 'Adobe Illustrator, Adobe Photoshop',
    result: 'A crest that reads as one team, with chrome lettering that stays calm under all that colour.',
  },
  'crowned-soldier': {
    seen: 'Half man, half ruin. Only the crown came through whole.',
    objective: 'Make a character you remember after a single look.',
    process: 'We explored the character, tested shapes and details, and split the face down the middle. Everything is built from flat shapes, with one hard red light along the coat, the rifle and the cheekbone.',
    tools: 'Adobe Illustrator, Adobe Photoshop, Procreate',
    result: 'A king, a soldier and what the war left of him, all in one frame.',
  },
  jaun: {
    seen: 'A play built on the poetry of Jaun Elia, told with one sunset and two figures.',
    objective: 'Give the play a face of its own, one that feels like the poetry before the curtain goes up.',
    process: 'We moved lettering, shapes and composition around until they balanced. The sun spreads in plain rings, so the eye lands on the two figures at the waterline, and the title rests in the dark ground below.',
    tools: 'Adobe Illustrator, Adobe Photoshop',
    result: 'One quiet image that holds the wall as a poster, and could travel to tickets, banners and screens.',
  },
  overlay: {
    seen: 'One reaper, one shade of green, a whole broadcast.',
    objective: 'Give the stream a bold look that still keeps the screen easy to read.',
    process: 'We worked through layout, type and composition piece by piece: camera frame, alerts, chat, panels and every waiting screen. Each one carries the same emblem, and light runs along the edges when the package switches on.',
    tools: 'Adobe After Effects, Illustrator, Photoshop, Premiere Pro, Media Encoder, Lottie',
    result: 'It feels like the same channel from “Starting Soon” to the last goodbye.',
  },
}

// Notes for the personal projects, shown under the piece in the viewer.
export const notes = {
  'where-imagination': [
    ['Purpose', 'To show that Negaré is more than logos and mascots, and that lettering can be the artwork instead of a caption on it.'],
    ['Idea', 'Three layouts were compared: words inside a tulip, words riding a river, and words as a garden wall. The wall won because “Imagination” can span the whole sheet. Vines climb inside the letters, tulips dot each “i”, and the tail of the “g” runs off as a stream.'],
    ['The balance', 'Plenty of decoration, but still readable at a glance: pale letters on deep navy, and only four colours.'],
    ['Made with', 'Claude, an AI tool. A concept piece, not client work.'],
  ],
  'saral-chai': [
    ['Purpose', 'To plan a whole product line instead of one attractive label, so three different teas clearly belong to the same brand.'],
    ['Idea', 'Each tin takes a time of day. Subah is a sunrise over hills with cardamom, Dopahar a high sun with mint and ginger, Raat a crescent moon with spiced kahwa.'],
    ['The system', 'Name, flavour, story and weight stay in the same order on every tin. Colour and ingredients do the telling apart.'],
    ['Made with', 'Ideogram, an AI image generator. Saral is an imagined brand, and this is a concept, not a finished product.'],
  ],
  'night-gardener': [
    ['Purpose', 'To take character design beyond the mascot badge and onto something people would enjoy wearing.'],
    ['Idea', 'One gardener, two scenes: tulips under a round window on navy, cypress trees under a crescent moon on white. A small lantern and tulip go on the chest.'],
    ['The limit', 'A short palette of navy, cream, red and gold, chosen with screen printing in mind.'],
    ['Made with', 'Ideogram, an AI image generator. A concept, not a printed shirt.'],
  ],
}
