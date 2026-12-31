// Turns the original artwork into the sizes the garden needs.
//   node scripts/prepare-images.mjs "C:/path/to/Samples"
// public/work/full   the untouched original file, shown in the viewer
// public/work/world  a lighter copy for the 3D scene (longest side 1024 px)
import sharp from 'sharp'
import { copyFile, mkdir } from 'node:fs/promises'
import path from 'node:path'

const src = process.argv[2]
if (!src) throw new Error('Give the folder that holds the originals')

// original file -> name used in src/content/works.js
const FILES = {
  'Mascot-143 (1).png': 'siki-g-tv',
  'Mascot-48.png': 'dahealthygamer',
  'Mascot-61.png': 'shogunspudd',
  'avatar.png': 'pointprometheus',
  'avatar1.png': 'starhardtrinity',
  'mascot-37.png': 'grandlax',
  'mascot-5.png': '2l1veave',
  'mascot-81.png': 'sassy-nasty',
  'image (2).png': 'golden-state-retriever',
  'IMG-20230802-WA0033.jpg': 'polesinholes',
  'nft order faiz-01.png': 'crowned-soldier',
  'image (3).png': 'jaun',
  '3-2.png': 'emote-rage',
  '5-5.png': 'emote-storm',
  'emotes1.png': 'emote-stitches',
  'KrR14Km2kN5uIYhq6VXfPhyRhLU44tDUdf-SIAqwK_omYNM9g9pZTZCgVC7ccYfv2mkQZ27TF1SmDz9QZPQ1kpV58N5q1YLaTO-NYvRno3oMHon-G5e9218MM3aGiR_vAABjGGicuUYvMyuL-NWXYcWYyBvqinTXHFRCJaKR7meHTWqbJlUIagYl7HuQpOWP.jpg': 'mucho',
  'image (1).png': 'etc-menu',
  'new/Negare-Poster-18x24in-300dpi.png': 'where-imagination',
  'new/a-sophisticated-graphic-design-presentat_jdpdAtk7WreEe8NeedJJfQ_QlwThlU7TMmIrcgcdVIhsw.jpg': 'saral-chai',
  'new/a-sophisticated-four-quadrant-streetwear_6aeUKN_aWsm-GzCw7i0HyA_hD0AnWMRRk-q_nMejrZvrg.jpg': 'night-gardener',
}
// pieces that are one part of a larger board: saved as a lossless cut-out
const CUT = { 'night-gardener': { left: 1360, top: 0, width: 1360, height: 812 } }
await mkdir('public/work/full', { recursive: true })
await mkdir('public/work/world', { recursive: true })
// The originals of these still carry the old studio watermark. The versions in public/work are cleaned by hand, so leave them alone.
const CLEANED = ['polesinholes', 'emote-rage', 'emote-storm', 'emote-stitches']
await Promise.all(Object.entries(FILES).filter(([, name]) => !CLEANED.includes(name)).map(async ([file, name]) => {
  const from = path.join(src, file)
  const cut = CUT[name], part = () => (cut ? sharp(from).extract(cut) : sharp(from))
  if (cut) await part().png().toFile(`public/work/full/${name}.png`)
  else await copyFile(from, `public/work/full/${name}${path.extname(file)}`)
  const info = await part().resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86 }).toFile(`public/work/world/${name}.webp`)
  console.log(name, info.width, info.height, `${Math.round(info.size / 1024)}KB`)
}))
