// What to wear at each level of warmth. Bands are keyed by how warm it
// *feels to her* in °F, after wind, sun, activity and her personal setting.

export type ItemIcon =
  | 'tank'
  | 'tee'
  | 'longsleeve'
  | 'sweater'
  | 'dress'
  | 'shorts'
  | 'pants'
  | 'skirt'
  | 'cardigan'
  | 'jacket'
  | 'coat'
  | 'raincoat'
  | 'sneaker'
  | 'boot'
  | 'sandal'
  | 'rainboot'
  | 'umbrella'
  | 'sunglasses'
  | 'sunhat'
  | 'beanie'
  | 'scarf'
  | 'gloves'
  | 'sunscreen'
  | 'water'
  | 'lipbalm'
  | 'hairtie'
  | 'socks'

export type BandId = 'freezing' | 'cold' | 'chilly' | 'cool' | 'mild' | 'warm' | 'hot' | 'scorching'
export type Mood = 'hot' | 'sunny' | 'mild' | 'chilly' | 'cold' | 'rainy' | 'snowy'

export interface Band {
  id: BandId
  /** lowest felt °F that still counts as this band */
  from: number
  word: string
  headline: string
  mood: Mood
  top: { icon: ItemIcon; options: string[] }
  bottom: { icon: ItemIcon; options: string[] }
  onePiece: string[]
  layer: { icon: ItemIcon; options: string[] } | null
  shoes: { icon: ItemIcon; options: string[] }
  extras: ExtraId[]
}

export type ExtraId =
  | 'umbrella'
  | 'compactUmbrella'
  | 'sunglasses'
  | 'sunscreen'
  | 'sunhat'
  | 'water'
  | 'scarf'
  | 'gloves'
  | 'beanie'
  | 'lipbalm'
  | 'hairtie'
  | 'cardigan'
  | 'socks'

export const EXTRAS: Record<ExtraId, { label: string; icon: ItemIcon }> = {
  umbrella: { label: 'Umbrella', icon: 'umbrella' },
  compactUmbrella: { label: 'Little umbrella, just in case', icon: 'umbrella' },
  sunglasses: { label: 'Sunglasses', icon: 'sunglasses' },
  sunscreen: { label: 'Sunscreen', icon: 'sunscreen' },
  sunhat: { label: 'A sun hat', icon: 'sunhat' },
  water: { label: 'Water bottle', icon: 'water' },
  scarf: { label: 'A cozy scarf', icon: 'scarf' },
  gloves: { label: 'Gloves', icon: 'gloves' },
  beanie: { label: 'A beanie', icon: 'beanie' },
  lipbalm: { label: 'Lip balm', icon: 'lipbalm' },
  hairtie: { label: 'A hair tie', icon: 'hairtie' },
  cardigan: { label: 'A cardigan for the AC', icon: 'cardigan' },
  socks: { label: 'Warm socks', icon: 'socks' },
}

// Ordered warmest first so lookup is "first band whose floor we're above".
export const BANDS: Band[] = [
  {
    id: 'scorching',
    from: 90,
    word: 'really hot',
    headline: 'Hot, hot, hot!',
    mood: 'hot',
    top: { icon: 'tank', options: ['a loose tank top', 'a linen cami', 'a thin cotton tee'] },
    bottom: { icon: 'shorts', options: ['linen shorts', 'a flowy cotton skirt', 'airy wide-leg linen pants'] },
    onePiece: ['a light sundress', 'a loose linen jumpsuit'],
    layer: null,
    shoes: { icon: 'sandal', options: ['sandals', 'slides', 'mesh sneakers'] },
    extras: ['sunhat', 'sunglasses', 'water'],
  },
  {
    id: 'hot',
    from: 80,
    word: 'hot',
    headline: 'Sundress weather',
    mood: 'hot',
    top: { icon: 'tank', options: ['a tank top', 'a sleeveless blouse', 'a breezy tee'] },
    bottom: { icon: 'shorts', options: ['shorts', 'a flowy skirt', 'linen pants'] },
    onePiece: ['a sundress', 'a romper'],
    layer: null,
    shoes: { icon: 'sandal', options: ['sandals', 'espadrilles', 'canvas sneakers'] },
    extras: ['sunglasses', 'water'],
  },
  {
    id: 'warm',
    from: 71,
    word: 'warm',
    headline: 'T-shirt weather',
    mood: 'sunny',
    top: { icon: 'tee', options: ['a t-shirt', 'a short-sleeve blouse', 'a light button-up'] },
    bottom: { icon: 'skirt', options: ['jeans', 'a midi skirt', 'chino shorts'] },
    onePiece: ['a shirt dress', 'a cotton sundress'],
    layer: null,
    shoes: { icon: 'sneaker', options: ['sneakers', 'sandals', 'ballet flats'] },
    extras: ['sunglasses'],
  },
  {
    id: 'mild',
    from: 63,
    word: 'pleasant',
    headline: 'Light-layer weather',
    mood: 'mild',
    top: { icon: 'longsleeve', options: ['a long-sleeve tee', 'a blouse', 'a light knit top'] },
    bottom: { icon: 'pants', options: ['jeans', 'trousers', 'a midi skirt'] },
    onePiece: ['a long-sleeve dress', 'a jumpsuit'],
    layer: { icon: 'cardigan', options: ['a light cardigan', 'a denim jacket', 'a shacket'] },
    shoes: { icon: 'sneaker', options: ['sneakers', 'loafers', 'flats'] },
    extras: [],
  },
  {
    id: 'cool',
    from: 55,
    word: 'cool',
    headline: 'Sweater weather',
    mood: 'chilly',
    top: { icon: 'sweater', options: ['a light sweater', 'a long-sleeve tee under a cardigan', 'a button-down'] },
    bottom: { icon: 'pants', options: ['jeans', 'corduroys', 'a skirt with tights'] },
    onePiece: ['a sweater dress', 'a long dress with tights'],
    layer: { icon: 'jacket', options: ['a denim jacket', 'a leather jacket', 'a trench coat'] },
    shoes: { icon: 'sneaker', options: ['sneakers', 'ankle boots', 'loafers'] },
    extras: [],
  },
  {
    id: 'chilly',
    from: 46,
    word: 'chilly',
    headline: 'Scarf weather',
    mood: 'chilly',
    top: { icon: 'sweater', options: ['a cozy sweater', 'a turtleneck', 'a thermal under a flannel'] },
    bottom: { icon: 'pants', options: ['jeans', 'thick leggings', 'wool trousers'] },
    onePiece: ['a sweater dress with thick tights'],
    layer: { icon: 'coat', options: ['a wool coat', 'a quilted jacket', 'a lined trench'] },
    shoes: { icon: 'boot', options: ['ankle boots', 'closed-toe sneakers', 'loafers with socks'] },
    extras: ['scarf'],
  },
  {
    id: 'cold',
    from: 36,
    word: 'cold',
    headline: 'Big-coat weather',
    mood: 'cold',
    top: { icon: 'sweater', options: ['a chunky sweater over a thermal', 'a fleece', 'a turtleneck and cardigan'] },
    bottom: { icon: 'pants', options: ['lined jeans', 'fleece-lined leggings', 'wool trousers'] },
    onePiece: ['a knit dress with fleece-lined tights'],
    layer: { icon: 'coat', options: ['a puffer', 'a long wool coat', 'a parka'] },
    shoes: { icon: 'boot', options: ['boots with warm socks', 'lined sneakers'] },
    extras: ['scarf', 'gloves', 'beanie'],
  },
  {
    id: 'freezing',
    from: -Infinity,
    word: 'freezing',
    headline: 'Bundle-up weather',
    mood: 'cold',
    top: { icon: 'sweater', options: ['a thermal base layer under a thick sweater', 'thermal + fleece'] },
    bottom: { icon: 'pants', options: ['thermal leggings under jeans', 'lined winter pants'] },
    onePiece: [],
    layer: { icon: 'coat', options: ['a long puffer', 'an insulated parka'] },
    shoes: { icon: 'boot', options: ['insulated waterproof boots'] },
    extras: ['beanie', 'gloves', 'scarf', 'socks'],
  },
]

export function bandFor(felt: number): Band {
  return BANDS.find((b) => felt >= b.from) ?? BANDS[BANDS.length - 1]
}

/** Positive when `a` is warmer than `b`, in band steps. */
export function bandSteps(a: Band, b: Band): number {
  return BANDS.indexOf(b) - BANDS.indexOf(a)
}

export const RAIN_SHOES = ['rain boots', 'waterproof sneakers', 'leather boots']
export const RAIN_LAYER_WARM = ['a light rain jacket', 'a packable shell']
export const RAIN_LAYER_COLD = ['a waterproof coat with a hood', 'a lined rain jacket']
export const SNOW_SHOES = ['waterproof snow boots with grip']
