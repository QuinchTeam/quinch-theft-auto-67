import { plot } from "../plots.js"

// Each deed is a surveyed footprint. Frontage faces south at zero, east at 90 degrees.
export type Trade =
  | "coffee"
  | "bakery"
  | "noodles"
  | "books"
  | "wool"
  | "flower"
  | "photo"
  | "music"
  | "produce"
  | "artist"
  | "hotel"
  | "pharmacy"
  | "grocery"
  | "hardware"
  | "tailor"
  | "tea"
  | "radio"
  | "cinema"
  | "jewels"
  | "bike"
  | "school"
  | "clinic"
  | "diner"
  | "furniture"
  | "post"
  | "library"
  | "studio"
  | "home"
  | "inn"
  | "craft"
  | "farm"
  | "gallery"
export type Facade =
  | "streamline"
  | "steps"
  | "halfTimber"
  | "fin"
  | "log"
  | "ribbon"
  | "bay"
  | "terrace"
  | "mansard"
  | "portico"
  | "mill"
  | "atrium"
  | "tower"
  | "arcade"
  | "sawtooth"
  | "chalet"
type Deed = [
  name: string,
  specialty: string,
  trade: Trade,
  facade: Facade,
  x: number,
  z: number,
  width: number,
  depth: number,
  front: number,
  floors: number,
  paint: number,
  trim: number,
  open?: boolean,
]

// The storefronts face each other across Session. Each block leaves a cross street
// or an uphill passage to Harrison, Malcolm Square or the cathedral stairs.
// prettier-ignore
const session: Deed[] = [
  ["North Star", "Transient rooms", "hotel", "streamline", 1188, 216, 35, 28, 90, 6, 0xffe7ac, 0x176664],
  ["Montaña", "Music & vinyl", "music", "fin", 1189, 161, 30, 26, 90, 4, 0xf6a66b, 0x284158, true],
  ["The Reading Room", "Old books · maps", "books", "bay", 1190, 106, 34, 24, 90, 3, 0xb7cbbc, 0x903942, true],
  ["Silver Screen", "Matinée at three", "cinema", "steps", 1185, 38, 49, 34, 90, 4, 0xffe1a0, 0xa92a35],
  ["Atelier Nila", "Tailor & textiles", "tailor", "arcade", 1190, -25, 31, 25, 90, 5, 0xe89076, 0x274668, true],
  ["Solibao", "Hot mami · siopao", "noodles", "ribbon", 1187, -77, 26, 29, 90, 3, 0xfbcc69, 0xa73322],
  ["Dapithapon", "Oil & watercolour", "artist", "atrium", 1191, -108, 23, 22, 90, 4, 0xb9d8da, 0x274773, true],
  ["Alpenglow", "Roastery & café", "coffee", "halfTimber", 1186, -137, 27, 32, 90, 3, 0xf5d5a1, 0x56332b, true],
  ["Crown Hotel", "The roof garden", "hotel", "tower", 1185, -193, 34, 33, 90, 8, 0xede4cd, 0x405964],
  ["Kulay", "Handknit sweaters", "wool", "mansard", 1190, -229, 23, 24, 90, 4, 0xdf9293, 0x553d5d],
  ["The Blue Hour", "Portrait studio", "photo", "portico", 1189, -260, 26, 25, 90, 3, 0x83b3c3, 0x223950, true],
  ["Pine & Pearl", "Silverwork", "jewels", "fin", 1179, -309, 24, 21, 90, 6, 0xeee0ab, 0x2b625c],
  ["Maharlika", "Highland co-op", "craft", "terrace", 1246, 205, 16, 15, -90, 5, 0xe5a676, 0x634244],
  ["Luntian", "Farmers’ pantry", "grocery", "arcade", 1254, 162, 27, 31, -90, 4, 0xd1d984, 0x375341, true],
  ["Radio 91", "Mountain air", "radio", "tower", 1250, 130, 30, 23, -90, 6, 0xe9d7b0, 0xd1573c],
  ["The Marigold", "Flowers by Tess", "flower", "bay", 1252, 100, 23, 27, -90, 3, 0xf2b380, 0x714060],
  ["Ube House", "Butter bread · jam", "bakery", "streamline", 1255, 51, 30, 33, -90, 4, 0xe4b4c9, 0x77436f, true],
  ["Benguet Optical", "Camera repairs", "photo", "ribbon", 1250, 14, 28, 24, -90, 3, 0x91c3c6, 0x204a61],
  ["Bell & Bell", "Bell tower inn", "inn", "chalet", 1254, -21, 33, 29, -90, 5, 0xcc9266, 0x493127],
  ["Calle de Té", "Highland infusions", "tea", "steps", 1251, -83, 33, 25, -90, 4, 0xfdf2cb, 0x3a7862, true],
  ["Pines Drug", "Open daily", "pharmacy", "fin", 1250, -113, 18, 23, -90, 3, 0xc5dfd6, 0x166562],
  ["Lakbay", "Bicycle works", "bike", "mill", 1253, -139, 22, 29, -90, 2, 0xd37350, 0x334457],
  ["Highland Press", "Prints & paper", "books", "sawtooth", 1256, -194, 36, 34, -90, 3, 0xe8d5a3, 0x3d6279],
  ["Rosario’s", "Strawberry cake", "bakery", "mansard", 1251, -232, 31, 26, -90, 4, 0xfcddd2, 0x983e43],
  ["Bamboo Brass", "Guitars & strings", "music", "halfTimber", 1253, -271, 36, 29, -90, 3, 0xf3be80, 0x5a4036, true],
  ["The Outlook", "Balcony rooms", "hotel", "terrace", 1269, -307, 29, 31, -90, 7, 0xeecf9e, 0x446174],
]
// prettier-ignore
const harrison: Deed[] = [
  ["Baguio Post", "Letters & parcels", "post", "portico", 1146, 215, 34, 36, -90, 3, 0xe6c298, 0x883937],
  ["Patchwork", "Ukay · jackets", "wool", "mill", 1143, 158, 28, 29, -90, 2, 0x97aaa1, 0x433951],
  ["Harrison Bakehouse", "Pan de sal", "bakery", "steps", 1141, 105, 30, 27, -90, 3, 0xffdc8c, 0x974127],
  ["Balcony 7", "Pension house", "inn", "terrace", 1140, 38, 43, 23, -90, 5, 0xa8c4c6, 0x2e4654],
  ["Balangay", "Studio & gallery", "gallery", "bay", 1142, -27, 26, 27, -90, 3, 0xf1d8bd, 0x904034],
  ["The Needle", "Dressmaker", "tailor", "ribbon", 1141, -78, 28, 26, -90, 3, 0xc7abb9, 0x5b4668],
  ["Grandstand Grill", "Sisig · rice meals", "diner", "log", 1140, -130, 36, 24, -90, 2, 0xcb8a59, 0x62372c, true],
  ["Dangwa", "Travel services", "hotel", "streamline", 1143, -197, 37, 28, -90, 6, 0xf1ce90, 0x226065],
  ["Mandala", "Mountain weaves", "craft", "halfTimber", 1142, -246, 44, 26, -90, 3, 0xd5af88, 0x793c3b],
  ["Lakandula", "Rooms by the day", "inn", "arcade", 1143, -316, 36, 30, -90, 4, 0xdecb8d, 0x4f644b],
]

// Pine lodges, a hillside campus, a lane of studios and a working kitchen garden.
// prettier-ignore
const west: Deed[] = [
  ["Balay ng Pino", "Forest lodge", "inn", "chalet", 635, 151, 43, 34, 180, 4, 0xd9b18a, 0x5e3729],
  ["Ember", "Fireside dining", "diner", "log", 592, 154, 28, 25, 180, 2, 0xc78850, 0x403c30],
  ["Silong", "Weaving hall", "craft", "sawtooth", 495, 168, 28, 23, 143, 2, 0xd49a6f, 0x6c3035],
  ["Kisad Manor", "Lake view suites", "hotel", "mansard", 643, 78, 61, 36, 90, 6, 0xf8dfb0, 0x355666],
  ["Pinecrest", "Music academy", "school", "portico", 599, 80, 55, 32, -90, 3, 0xd4b180, 0x714136],
  ["The Conservatory", "Recital hall", "music", "atrium", 531, 78, 41, 23, 90, 3, 0xe6cab2, 0x516779],
  ["Acorn", "Writing cottage", "home", "chalet", 498, 58, 21, 16, -72, 2, 0xeea585, 0x803c3e],
  ["Treetop", "Roof terrace", "home", "terrace", 455, 103, 24, 21, 68, 3, 0x9ab29c, 0x284f4c],
  ["Pilak", "Silver & stone", "jewels", "fin", 648, 4, 34, 30, 90, 4, 0xdbd4bd, 0x32585c],
  ["Pukpok", "Benches & beds", "furniture", "mill", 602, 5, 37, 39, 180, 2, 0xd5926f, 0x42555b],
  ["Legarda House", "Climbing club", "inn", "log", 534, 0, 34, 35, 90, 3, 0xe5ad6a, 0x68412e],
  ["Seven Peaks", "Ridge villa", "home", "mansard", 492, 1, 27, 24, -90, 3, 0xc6a08d, 0x423858],
  ["Birdsong", "Sun porch", "home", "bay", 501, -38, 26, 22, 15, 2, 0xd5ca9a, 0x356961],
  ["The Kiln", "Ceramics studio", "studio", "sawtooth", 536, -41, 33, 24, 90, 2, 0xb97553, 0x444852, true],
  ["Tamaraw", "Guide service", "inn", "halfTimber", 596, -42, 32, 26, -90, 3, 0xead1a2, 0x5d3826],
  ["Garden Ward", "Family clinic", "clinic", "ribbon", 643, -47, 52, 35, 90, 4, 0xc9dfd0, 0x376f6d],
  ["Mint", "Herbal tea room", "tea", "chalet", 649, -102, 33, 27, 90, 2, 0xd6cd98, 0x3e5441],
  ["Camote", "Daily vegetables", "produce", "arcade", 599, -97, 46, 28, -90, 2, 0xc6b570, 0x73563c, true],
  ["Old Surveyor", "Mapmaker’s home", "home", "halfTimber", 491, -88, 38, 22, -90, 3, 0xd3c299, 0x604035],
  ["Twin Peaks", "Bed & breakfast", "inn", "bay", 530, -94, 37, 33, 90, 4, 0xf4ab91, 0x864353],
  ["Sunbird", "Terraced home", "home", "steps", 502, -168, 28, 24, -76, 2, 0xe5ad74, 0x6d4e38],
  ["Bittersweet", "Chocolate house", "bakery", "log", 540, -161, 28, 20, 82, 2, 0xc28150, 0x512d27],
  ["Museo ng Bundok", "Trail archives", "gallery", "atrium", 625, -165, 74, 34, 0, 3, 0xe8c391, 0x604037, true],
  ["Lakeview", "Country club", "hotel", "terrace", 640, -235, 42, 37, 90, 5, 0xe9ceae, 0x576049],
  ["Canopy", "Cedar chalet", "home", "chalet", 595, -228, 31, 23, -81, 3, 0xd9906c, 0x4d3230],
  ["Candle Cabin", "Winter house", "home", "log", 529, -209, 25, 27, -25, 2, 0xcb9a6a, 0x65442c],
  ["North Ridge", "Pine villa", "home", "portico", 628, 209, 37, 24, 6, 3, 0xcce0d4, 0x334b4d],
  ["Artists’ House", "Guest studios", "studio", "mill", 684, 238, 35, 32, -34, 3, 0xe9aa85, 0x604237],
  ["Azure", "Gabled cottage", "home", "chalet", 702, 263, 21, 18, -40, 2, 0x93becc, 0x2b4962],
]

// prettier-ignore
const north: Deed[] = [
  ["Lions’ Club", "Assembly hall", "gallery", "portico", 769, 206, 32, 19, 0, 3, 0xf2dcb4, 0x8d4632],
  ["City Library", "Open reading room", "library", "arcade", 828, 215, 55, 29, 0, 4, 0xf1ca9c, 0x64412f, true],
  ["Café Rizal", "Garden breakfast", "coffee", "bay", 936, 214, 38, 27, 0, 2, 0xf4bf7e, 0x59443b, true],
  ["Highland Gazette", "Local paper", "books", "steps", 987, 212, 49, 27, 0, 3, 0xb2d2dc, 0x274458],
  ["Stone & Thread", "Cooperative", "wool", "fin", 1042, 215, 36, 33, 0, 4, 0xe2b1b9, 0x732f44],
  ["Carinderia", "Hot meals", "diner", "halfTimber", 1082, 214, 32, 27, 0, 2, 0xfcd78d, 0x8b342e],
  ["Dayap", "Kitchen garden", "home", "log", 812, 282, 37, 26, 10, 2, 0xd78561, 0x4b4436],
  ["Cordillera", "Textile archive", "gallery", "mansard", 841, 325, 42, 24, -4, 3, 0xe2b596, 0x704336],
  ["Laurel", "Civic offices", "post", "ribbon", 988, 286, 38, 26, 90, 4, 0xede2c8, 0x466765],
  ["Cypress", "Pine apartments", "home", "terrace", 984, 341, 40, 28, 90, 5, 0x9aab93, 0x414839],
  ["Morning Star", "Trading post", "produce", "sawtooth", 1045, 345, 39, 27, -90, 2, 0xd18b68, 0x5c4d3b],
  ["Mountain Rice", "Heirloom grains", "grocery", "mill", 1086, 344, 26, 27, 0, 2, 0xf5d38c, 0x743934],
  ["Kalinga", "House of baskets", "craft", "halfTimber", 1143, 339, 32, 28, 0, 3, 0xd4a577, 0x52332d, true],
  ["Calderon’s", "Hardware & tools", "hardware", "steps", 1180, 333, 16, 15, -90, 3, 0xb6c2ba, 0x9b3626],
]

// prettier-ignore
const south: Deed[] = [
  ["The Glass Farm", "Plant nursery", "farm", "atrium", 764, -315, 46, 26, 180, 2, 0xadcabb, 0x2f5d4d],
  ["Benguet Dairy", "Milk & cheese", "farm", "mill", 836, -324, 64, 40, 180, 3, 0xffddac, 0x89342b],
  ["The Red Barn", "Strawberry jam", "produce", "log", 918, -323, 32, 29, 180, 2, 0xcf5b48, 0x513327, true],
  ["Strawberry Fields", "Farm stay", "inn", "chalet", 969, -323, 43, 36, 180, 3, 0xf5ceb0, 0x6f3032],
  ["Bamboo House", "Hiking lodge", "inn", "halfTimber", 1043, -314, 32, 29, 180, 4, 0xe6c38b, 0x415040],
  ["Trail Stop", "Repairs & parts", "hardware", "sawtooth", 1085, -318, 28, 18, 90, 2, 0xde8d5b, 0x354853],
  ["Stone Cottage", "Dairy cottage", "home", "chalet", 850, -372, 31, 18, 0, 2, 0xe9bc76, 0x443a2c],
  ["Rosal", "Grower’s cottage", "home", "log", 931, -369, 27, 18, 4, 2, 0xdd8c76, 0x603936],
  ["The Orchard", "Pick & pack", "farm", "sawtooth", 792, -423, 36, 18, 160, 2, 0xe3c890, 0x586e39],
  ["First Light", "Sunrise diner", "diner", "streamline", 897, -427, 47, 26, 180, 2, 0xabe4dc, 0x963a2e, true],
  ["Bus Garage", "Mountain service", "hardware", "mill", 993, -418, 45, 22, 156, 2, 0xc6ccc0, 0x486577],
  ["Victory Hotel", "Coach stop", "hotel", "tower", 1149, -383, 41, 32, 180, 7, 0xf7d595, 0x33506a],
  ["Gatehouse", "Tourist office", "post", "bay", 1276, -387, 37, 30, 180, 3, 0xe6cc9a, 0x395346],
  ["Bella Rosa", "Ridge guesthouse", "inn", "mansard", 1333, -388, 46, 28, 175, 4, 0xe8ad9c, 0x833d55],
  ["Balete", "Writers’ retreat", "home", "chalet", 1403, -377, 39, 27, 174, 3, 0xc8a277, 0x453730],
]
// prettier-ignore
const east: Deed[] = [
  ["Evergreen", "Park cottage", "home", "chalet", 1336, -312, 32, 29, 3, 3, 0xd7aa7f, 0x405641],
  ["Stonegate", "Park stables", "farm", "halfTimber", 1384, -307, 51, 24, 176, 2, 0xedc690, 0x773f32],
  ["The Keeper", "Garden bungalow", "home", "log", 1446, -305, 31, 18, 176, 2, 0xc89064, 0x533c2e],
  ["Brookside", "Bridle shop", "craft", "bay", 1328, -195, 28, 23, -90, 2, 0xb3d5bc, 0x374f45],
  ["Gossamer", "Riding lodge", "inn", "terrace", 1383, -191, 45, 28, 180, 4, 0xf1d9ac, 0x703e35],
  ["Lime Tree", "Tea garden", "tea", "chalet", 1447, -193, 48, 25, 180, 3, 0xeaaf91, 0x5d4439, true],
  ["Mission House", "Clergy residence", "home", "portico", 1359, -91, 39, 22, 180, 3, 0xf4cfac, 0x924e46],
  ["Mount Mary", "Convent library", "library", "arcade", 1357, -10, 43, 25, 0, 3, 0xffdcc4, 0x905955],
  ["Choir House", "Choir school", "school", "halfTimber", 1367, 72, 35, 22, 180, 3, 0xd5bb9e, 0x3f4448],
  ["Magnolia", "Hillside home", "home", "log", 1448, -110, 31, 25, 84, 2, 0xcd9873, 0x533c32],
  ["Mirasol", "Sun room", "home", "bay", 1448, -20, 29, 23, 88, 3, 0xf2c47d, 0x89603a],
  ["The Old Mill", "Rest house", "home", "mill", 1453, 52, 44, 28, 80, 3, 0xbfa883, 0x445143],
  ["Upper Campus", "College of arts", "school", "portico", 1363, 129, 47, 19, 180, 4, 0xf4d69f, 0x6b3240],
  ["Balay Kultura", "Sculpture school", "school", "sawtooth", 1417, 130, 43, 21, 0, 3, 0xce8a61, 0x4b3840],
  ["Acacia", "Reading veranda", "library", "bay", 1320, 118, 23, 16, -90, 3, 0x96bbc3, 0x274855],
  ["Botanical House", "Seed exchange", "flower", "atrium", 1390, 180, 38, 21, 0, 2, 0xf2c389, 0x496948, true],
  ["Fern", "Garden studio", "studio", "halfTimber", 1369, 257, 36, 25, 11, 2, 0xe5d3b4, 0x46533d],
  ["Sun & Clay", "Clay workshop", "studio", "mill", 1412, 245, 29, 20, 7, 2, 0xe58768, 0x5b483b],
  ["The Landing", "Hiking maps", "gallery", "chalet", 1529, 189, 28, 24, -68, 2, 0xd0aa79, 0x2f494b],
  ["Woodcarvers", "Hand carved signs", "craft", "sawtooth", 1284, 239, 28, 18, 23, 2, 0xdaad77, 0x6c3f2f],
  ["Cloud Nine", "Hotel & café", "hotel", "terrace", 1363, 330, 58, 36, -15, 6, 0xf2d9b0, 0x355468],
  ["Tam-awan", "Art house", "studio", "log", 1434, 311, 39, 25, -22, 3, 0xcd9269, 0x563631],
  ["Copper Room", "Smithy", "craft", "mill", 1266, 322, 34, 30, -90, 2, 0xc7875b, 0x364b53],
  ["Beacon House", "Pine villa", "home", "mansard", 1310, 360, 33, 33, -21, 4, 0xe4c6a0, 0x4a5660],
]

// Three streets climb the north ridge. Gaps align with the two lanes and central stair.
// prettier-ignore
const hillside: Deed[] = [
  ["Pag-asa", "Garden steps", "home", "steps", 855, 393, 21, 17, 9, 2, 0xe88349, 0x723b43],
  ["Dalampasig", "Veranda", "home", "bay", 880, 396, 19, 16, 9, 3, 0x44aca8, 0x214d74],
  ["Honeysuckle", "Climbing roses", "home", "halfTimber", 905, 401, 21, 16, 6, 2, 0xffd180, 0x8b4534],
  ["Saffron", "Breakfast terrace", "home", "streamline", 931, 402, 22, 18, 0, 3, 0xe88089, 0x6f3759],
  ["Pigmento", "Painters’ supplies", "artist", "mill", 962, 402, 26, 18, 0, 2, 0x72afcb, 0x193f65, true],
  ["Milagros", "Tailor’s porch", "home", "arcade", 991, 402, 21, 18, 0, 3, 0xe6b953, 0xad4534],
  ["Apo", "Blue balcony", "home", "ribbon", 1014, 403, 16, 16, 0, 2, 0x7480c3, 0x2d416a],
  ["Jade Vine", "Family kitchen", "home", "bay", 1049, 403, 18, 19, 0, 2, 0x5fb483, 0x145654],
  ["Angelica", "Scarlet shutters", "home", "chalet", 1073, 402, 21, 18, 0, 3, 0xf49972, 0x893734],
  ["Cloudbreak", "Roof garden", "home", "terrace", 1101, 401, 24, 16, 0, 2, 0xecbb59, 0x37674b],
  ["Kahel", "Morning bread", "bakery", "steps", 1129, 400, 22, 17, -4, 3, 0xd86439, 0x76333c, true],
  ["Vista Azul", "Picture windows", "home", "streamline", 1158, 398, 22, 16, -6, 3, 0x538eac, 0x2d3862],
  ["Lavender", "Corner garden", "home", "mansard", 1187, 396, 24, 20, -16, 2, 0xb47fb0, 0x413050],

  ["Sinag", "Sun porch", "home", "chalet", 846, 439, 23, 18, 12, 3, 0xffae47, 0x984c34],
  ["The Aviary", "Canary porch", "home", "terrace", 874, 443, 21, 17, 5, 3, 0x53b6ad, 0x3a627b],
  ["Gumamela", "Rose balcony", "home", "arcade", 902, 445, 23, 17, 1, 4, 0xdb5a76, 0x86294e],
  ["Heirloom", "Reading room", "home", "log", 931, 444, 23, 16, 0, 2, 0xd97c42, 0x704631],
  ["Maple", "Weavers’ loft", "home", "mansard", 960, 444, 22, 16, 0, 4, 0x8587c9, 0x41496c],
  ["Miras", "Sunset deck", "home", "ribbon", 989, 445, 24, 18, 0, 3, 0xfcba70, 0x973436],
  ["Luz", "Sewing room", "home", "steps", 1013, 444, 16, 18, 0, 3, 0x58b280, 0x305e55],
  ["Amihan Cottage", "Reading porch", "home", "halfTimber", 1049, 445, 19, 17, 0, 2, 0xe6ac54, 0x82422f],
  ["Magnolia Blue", "Orchids", "home", "bay", 1075, 444, 22, 18, 0, 4, 0x4197b2, 0x2e4262],
  ["Chico", "Potter’s house", "home", "mill", 1102, 445, 21, 16, 0, 3, 0xdb7453, 0x674458],
  ["Carmine", "Winter garden", "home", "atrium", 1131, 444, 26, 17, 0, 2, 0xed958e, 0x9a3750],
  ["Primavera", "Schoolhouse", "school", "portico", 1165, 443, 31, 15, -2, 3, 0x61bba8, 0x2d5560],
  ["Candela", "Sunlit loft", "home", "chalet", 1202, 437, 23, 17, -13, 3, 0xf7ca60, 0x9a4d2b],

  ["Casa Rosa", "Ridge cottage", "home", "log", 853, 486, 25, 20, 9, 2, 0xd45453, 0x722e45],
  ["Cobalt", "Observatory", "home", "tower", 886, 488, 27, 21, 3, 4, 0x5092ce, 0x293d61],
  ["Daybreak", "Glass studio", "home", "sawtooth", 917, 489, 24, 21, 0, 3, 0xf0b743, 0x904738],
  ["Tamarind", "Pine lodge", "home", "halfTimber", 950, 488, 30, 18, 0, 3, 0xf3af97, 0x813f42],
  ["Harvest Moon", "Tea & rice cakes", "tea", "chalet", 987, 489, 29, 23, 0, 2, 0x79ac8c, 0x3b5942, true],
  ["Sunrise House", "Walking club", "inn", "terrace", 1077, 489, 36, 23, 0, 3, 0xe76145, 0x773845],
  ["Maya", "Rooftop aviary", "home", "bay", 1117, 488, 28, 19, 0, 3, 0x7895cc, 0x174560],
  ["Wild Mint", "Herb terrace", "home", "steps", 1152, 487, 29, 19, -3, 2, 0x50ba9b, 0x215855],
  ["Tala Lodge", "Stargazing", "inn", "mansard", 1192, 480, 34, 18, -12, 4, 0xf4ac6e, 0x904531],
]

export const deeds = [...session, ...harrison, ...west, ...north, ...south, ...east, ...hillside].map(
  ([name, specialty, trade, facade, x, z, width, depth, degrees, floors, paint, trim, open = false]) => {
    const angle = (degrees * Math.PI) / 180
    const height = 5.3 + (floors - 1) * 4.15
    return {
      ...plot(x, z, width, depth, angle),
      name,
      specialty,
      trade,
      facade,
      angle,
      floors,
      height,
      paint,
      trim,
      open,
    }
  },
)
export type DeedSite = (typeof deeds)[number]
