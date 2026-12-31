// The eight parts of the garden, in walking order. `t` is the stretch of
// scroll (in steps, see world/rail.js) during which the caption is on screen,
// `go` is where the menu takes you. In areas with `stops` the visitor passes
// the pieces one by one: [step, which side of the screen the caption takes].
export const areas = [
  { id: 'branding', name: 'Branding & Logo Design', lines: ['Branding &', 'Logo Design'], short: 'Branding', place: 'The pavilion', t: [1.5, 4.7], go: 2.9,
    text: 'Names that needed a face. Turn the wheel to see each one.',
    works: ['golden-state-retriever', 'grandlax', '2l1veave', 'shogunspudd', 'sassy-nasty', 'pointprometheus', 'starhardtrinity', 'siki-g-tv', 'dahealthygamer', 'polesinholes'] },
  { id: 'illustration', name: 'Digital Art & Illustration', short: 'Illustration', place: 'The flower field', t: [5.1, 9.8], go: 5.6, stops: [[6.2, 'left'], [6.85, 'right'], [7.5, 'left'], [8.15, 'right'], [8.8, 'left'], [9.45, 'right']],
    text: 'Characters, posters and small angry faces, grown between the flowers.',
    works: ['crowned-soldier', 'emote-rage', 'jaun', 'emote-storm', 'emote-stitches', 'where-imagination'] },
  { id: 'motion', name: 'Motion Design & Animation', short: 'Motion', place: 'The windy meadow', t: [10, 13.7], go: 10.4, stops: [[11, 'right'], [12.1, 'left'], [13.2, 'right']],
    text: 'Nothing holds still here, including the work.',
    works: ['vtuber', 'overlay', 'chibi'] },
  { id: 'film', name: 'Video Editing & Film', lines: ['Video Editing', '& Film'], short: 'Film', place: 'The night cinema', t: [14.6, 17.7], go: 16.2,
    text: 'Take a cushion. The films play until morning.',
    works: ['cola', 'runway'] },
  { id: 'products', name: 'Merchandise & Product Design', lines: ['Merchandise &', 'Product Design'], short: 'Products', place: 'The glasshouse', t: [18.7, 21.7], go: 20.2,
    text: 'Things you can hold. Drag the mug and the shirt to turn them.',
    works: ['mucho', 'etc-menu', 'seals', 'saral-chai', 'night-gardener'] },
  { id: 'selected', name: 'Selected Projects', short: 'Selected', place: 'The long pool', t: [22.1, 27.5], go: 22.6, stops: [[23.4, 'left'], [24.5, 'right'], [25.7, 'left'], [26.9, 'right']],
    text: 'Four pieces, looked at slowly.',
    works: ['grandlax', 'crowned-soldier', 'jaun', 'overlay'] },
  { id: 'about', name: 'About Me', short: 'About', place: 'The willow', t: [28.6, 31.6], go: 30.2, works: [] },
  { id: 'contact', name: 'Let’s Work Together', lines: ['Let’s Work', 'Together'], short: 'Contact', place: 'The house by the lake', t: [33, 36.1], go: 35.6, works: [] },
]
