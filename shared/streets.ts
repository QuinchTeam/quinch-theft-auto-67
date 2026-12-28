import { eastBankExtension, inland, riverX, villageEntry } from "./geography.js"
import { segments, type Segment } from "./paths.js"

export type Site = { x: number; z: number }
export const neighborhoods = {
  nursery: "Sampaguita",
  plaza: "Poblacion",
  lantern: "Parol",
  river: "Tabing-Ilog",
  court: "Liga",
  kilns: "Hurno",
  hill: "Makulay",
  yard: "Gawaan",
  drying: "Daingan",
  port: "Bagsakan",
  market: "Palengke",
  storm: "Anod",
  cloth: "Habi",
  cinema: "Rotonda",
  tree: "Balete",
  kites: "Amihan",
  terrace: "Azotea",
} as const
export type Area = keyof typeof neighborhoods
export type Road = Segment & {
  width: number
  sidewalk: number
  type: "avenue" | "lane" | "alley" | "bridge"
  id: number
  name: string
  area: Area
  pedestrian: boolean
}

export const northWest = { x: -461, z: -558 }
export const southEast = { x: 775 + eastBankExtension, z: -1154 }
export const harbor = { x: 28, z: -1133 }
export const crossings = [-790, -992].map((z, i) => ({
  x: riverX(z),
  z,
  width: i ? 4.4 : 8.4,
  reach: 33 + eastBankExtension / 2,
}))

export function shoreAt(x: number) {
  let lo = -1170,
    hi = -570
  for (let i = 0; i < 16; i++) {
    const z = (lo + hi) / 2
    if (inland(x, z) < 0) lo = z
    else hi = z
  }
  return hi
}

export const roads: Road[] = []
// Survey coordinates count south from camp. Shared corners are actual junctions.
// Sidewalk bits are right (1) and left (2) in the direction of the survey.
type Corner = [east: number, south: number]
function street(
  area: Area,
  name: string,
  width: number,
  sides: 0 | 1 | 2 | 3 | "foot" | "bridge",
  ...corners: Corner[]
) {
  // Keep the original curb surveys together on each bank. Bridgeheads
  // are already measured from the centre of the widened channel.
  const eastBank = area === "cloth" || area === "cinema" || area === "tree" ||
    area === "kites" || area === "terrace" || name === "Salambaw" || name === "Silangan"
  const line = corners.map((corner) => ({
    x: corner[0] + (eastBank && corner !== east && corner !== strand ? eastBankExtension : 0),
    z: -corner[1],
  }))
  const type = sides === "bridge" ? "bridge" : width >= 6 ? "avenue" : width >= 3.3 ? "lane" : "alley"
  for (const s of segments([line])) {
    roads.push({
      ...s,
      width,
      type,
      name,
      area,
      sidewalk: typeof sides === "number" ? sides : 0,
      pedestrian: sides === "foot",
      id: roads.length,
    })
  }
}

const gate: Corner = [villageEntry.x, -villageEntry.z]
const [high, low] = crossings
const west: Corner = [high.x - high.reach, -high.z]
const east: Corner = [high.x + high.reach, -high.z]
const wharf: Corner = [low.x - low.reach, -low.z]
const strand: Corner = [low.x + low.reach, -low.z]
street("river", "Tulay na Bato", high.width, "bridge", west, east)
street("river", "Tulay na Kahoy", low.width, "bridge", wharf, strand)

// Entry funnel and the growers' lanes. Plant stalls back onto a common garden.
street("nursery", "Sampaguita", 7.2, 3, gate, [51, 624], [65, 657], [65, 689], [42, 724])
street(
  "nursery",
  "Ilang-ilang",
  4.6,
  1,
  [51, 624],
  [11, 631],
  [-29, 625],
  [-64, 638],
  [-103, 672],
  [-128, 711],
)
street("nursery", "Gumamela", 3.6, 0, [-103, 672], [-158, 664], [-184, 682], [-191, 707])
street("nursery", "Dapithapon", 1.9, 0, [-158, 664], [-133, 634], [-117, 609], [-122, 590])
street("nursery", "Puso", 2.1, 0, [-64, 638], [-48, 661], [-52, 686], [-26, 716], [11, 724])
street("nursery", "Pugad", 2.7, 0, [-52, 686], [-82, 699], [-98, 722])
street("nursery", "Rosas", 3.4, 0, [11, 631], [17, 661], [6, 682], [11, 724])
street("nursery", "Pamilihan ng Bulaklak", 2.6, "foot", [-48, 661], [-21, 665], [17, 661])
street("nursery", "Punlaan", 1.8, "foot", [-21, 665], [-20, 688], [-26, 716])
street("nursery", "Dahon", 2.3, 0, [17, 661], [42, 671], [45, 689])

// A barangay plaza on the old bell axis. Traffic skirts the lawn and bandstand.
street(
  "plaza",
  "Real",
  8.5,
  3,
  [-191, 707],
  [-166, 729],
  [-128, 711],
  [-98, 722],
  [-83, 745],
  [-36, 756],
  [11, 754],
  [11, 724],
  [42, 724],
  [73, 724],
  [73, 754],
  [73, 782],
  [110, 791],
  [154, 802],
  [201, 800],
  west,
)
street("plaza", "Kampana", 5.2, 3, [11, 754], [11, 782], [42, 782], [73, 782])
street("plaza", "Misa", 2.7, "foot", [42, 724], [42, 754], [42, 782])
street("plaza", "Liwasan", 2.6, "foot", [11, 754], [42, 754], [73, 754])
street("plaza", "Taklobo", 4.7, 1, [73, 754], [109, 751], [132, 739], [170, 745], [204, 769], west)
street("plaza", "Koral", 1.8, 0, [109, 751], [110, 791])
street("plaza", "Kuwintas", 2.5, 0, [132, 739], [145, 771], [136, 783])
street("plaza", "Suklay", 1.6, 0, [145, 771], [172, 766], [204, 769])
street("plaza", "Sacristan", 3.7, 2, [11, 782], [5, 814], [25, 839], [53, 841], [82, 822], [110, 791])
street("plaza", "Kumbento", 1.8, 0, [5, 814], [39, 818], [65, 814], [73, 782])
street("plaza", "Panata", 1.5, 0, [39, 818], [53, 841])

// Lantern frames travel down the wide lane. The finished stars hang over the kink.
street("lantern", "Pag-asa", 5.6, 1, [65, 657], [102, 642], [143, 653], [176, 642], [211, 642])
street("lantern", "Pasko", 4.4, 0, [51, 624], [94, 601], [132, 596], [171, 604], [193, 586], [232, 586])
street("lantern", "Liwanag", 2.1, 0, [94, 601], [102, 642], [92, 678], [111, 707], [132, 739])
street("lantern", "Papel", 1.75, 0, [132, 596], [143, 653], [132, 677], [150, 695], [143, 711])
street("lantern", "Kawayan", 2.65, 0, [171, 604], [176, 642], [171, 669], [184, 695], [170, 745])
street("lantern", "Bituin", 2.45, "foot", [92, 678], [122, 684], [132, 677], [151, 668], [171, 669])
street("lantern", "Parol", 1.8, 0, [73, 724], [111, 707], [143, 711], [184, 695], [208, 691])
street("lantern", "Sindí", 2.3, 0, [170, 745], [202, 733], [224, 729])
street("lantern", "Tala", 1.9, 0, [211, 642], [191, 663], [194, 679])

// Trace the water's edge, not a line between bridgeheads. The two banks have
// different access points and different setbacks from the changing tide.
street(
  "river",
  "Kanluran",
  2.6,
  0,
  [232, 586],
  [222, 615],
  [211, 642],
  [208, 691],
  [224, 729],
  [238, 754],
  west,
)
street(
  "river",
  "Dampa",
  2.3,
  0,
  west,
  [267, 823],
  [278, 856],
  [283, 886],
  [292, 923],
  [305, 957],
  wharf,
  [323, 1018],
)
street(
  "river",
  "Silangan",
  2.65,
  0,
  [284, 592],
  [272, 622],
  [266, 655],
  [272, 689],
  [286, 733],
  [301, 763],
  east,
)
street(
  "river",
  "Salambaw",
  2.25,
  0,
  east,
  [322, 816],
  [327, 844],
  [333, 870],
  [342, 898],
  [353, 933],
  [366, 969],
  strand,
  [386, 1019],
)
street(
  "river",
  "Baklad",
  1.85,
  0,
  [238, 754],
  [204, 769],
  [201, 800],
  [212, 824],
  [224, 853],
  [244, 882],
  [283, 886],
)
street("river", "Lambat", 2.5, 0, [212, 824], [244, 837], [267, 823])
street("river", "Balsa", 1.55, 0, [244, 837], [249, 859], [260, 863])

// School streets converge behind the league court. Only foot traffic cuts through.
street(
  "court",
  "Liga",
  6.4,
  2,
  [-166, 729],
  [-155, 775],
  [-127, 808],
  [-97, 825],
  [-66, 845],
  [-40, 845],
  [5, 814],
)
street(
  "court",
  "Pasukan",
  4.2,
  0,
  [-83, 745],
  [-95, 774],
  [-97, 825],
  [-84, 861],
  [-84, 901],
  [-65, 923],
  [-32, 934],
)
street("court", "Bola", 3.8, 0, [-40, 845], [-37, 882], [-49, 901], [-84, 901])
street("court", "Banda", 2, "foot", [-66, 845], [-64, 858])
street("court", "Takbo", 2.15, "foot", [-84, 861], [-64, 858], [-40, 845])
street("court", "Palaro", 2.55, 0, [-36, 756], [-49, 783], [-39, 806], [-40, 845])
street("court", "Tambol", 1.8, 0, [-95, 774], [-65, 772], [-49, 783], [-24, 789], [11, 782])
street("court", "Sikad", 2.5, 0, [-39, 806], [-66, 816], [-73, 803])
street("court", "Lima", 3.5, 0, [-127, 808], [-130, 857], [-113, 879], [-84, 901])
street("court", "Piso", 1.75, 0, [-84, 861], [-112, 858], [-130, 857], [-170, 868])
street("court", "Kendi", 2.1, 0, [-113, 879], [-136, 906], [-115, 928], [-65, 923])

// Clay arrives from the hills. Wagons turn around the long brick kiln.
street(
  "kilns",
  "Greda",
  6.3,
  1,
  [-191, 707],
  [-223, 688],
  [-259, 690],
  [-286, 715],
  [-308, 750],
  [-303, 791],
  [-273, 820],
  [-228, 836],
  [-189, 826],
  [-155, 775],
)
street(
  "kilns",
  "Tapayan",
  4.6,
  0,
  [-191, 707],
  [-187, 741],
  [-191, 763],
  [-210, 783],
  [-243, 770],
  [-251, 737],
  [-223, 717],
  [-191, 707],
)
street("kilns", "Pugon", 2.4, "foot", [-251, 737], [-229, 739], [-210, 757], [-191, 763])
street("kilns", "Banga", 1.86, 0, [-223, 688], [-223, 717])
street("kilns", "Paso", 2.25, 0, [-286, 715], [-269, 752], [-243, 770], [-263, 795], [-273, 820])
street("kilns", "Luwad", 1.7, 0, [-308, 750], [-269, 752])
street("kilns", "Ladrilyo", 2.75, 0, [-210, 783], [-219, 804], [-238, 812])
street("kilns", "Palayok", 1.65, 0, [-189, 826], [-187, 798], [-191, 763])
street("kilns", "Dibuho", 3.3, 0, [-259, 690], [-247, 656], [-215, 638], [-158, 664])

// The west edge climbs in switchbacks. A sharp stair cuts the return journey.
street(
  "hill",
  "Makulay",
  4.8,
  0,
  [-286, 715],
  [-325, 693],
  [-357, 694],
  [-384, 717],
  [-411, 727],
  [-424, 718],
  [-404, 691],
  [-367, 674],
  [-341, 638],
  [-324, 624],
  [-308, 632],
  [-306, 662],
  [-325, 693],
)
street("hill", "Hagdán", 2.15, "foot", [-367, 674], [-357, 694], [-352, 739], [-345, 768], [-351, 799])
street("hill", "Tuktok", 2.9, 0, [-404, 691], [-401, 662], [-373, 643], [-341, 638])
street(
  "hill",
  "Bahaghari",
  3.65,
  0,
  [-424, 718],
  [-436, 735],
  [-418, 756],
  [-375, 749],
  [-352, 739],
  [-308, 750],
)
street("hill", "Indigo", 2.4, 0, [-375, 749], [-384, 717])
street("hill", "Silong ng Burol", 2.5, 0, [-418, 756], [-381, 789], [-351, 799], [-303, 791])
street("hill", "Bugha", 1.86, 0, [-308, 750], [-345, 768], [-381, 789])
street("hill", "Tulay na Lupa", 2.5, 0, [-306, 662], [-279, 653], [-270, 632], [-279, 611])

// Slipways fan out to the beach. One yard stays open to move the hulls.
street(
  "yard",
  "Astillero",
  7.4,
  2,
  [-351, 799],
  [-322, 839],
  [-282, 869],
  [-240, 888],
  [-208, 923],
  [-178, 961],
  [-156, 1004],
  [-122, 1034],
)
street("yard", "Timon", 4.4, 0, [-228, 836], [-212, 863], [-170, 868], [-136, 906], [-147, 941], [-178, 961])
street("yard", "Kilya", 1.9, 0, [-273, 820], [-282, 869], [-301, 882])
street("yard", "Batikán", 3.8, 0, [-240, 888], [-212, 863], [-189, 826], [-174, 846])
street("yard", "Kumpuni", 2.45, 0, [-170, 868], [-168, 897], [-177, 912], [-208, 923])
street("yard", "Layag", 1.7, 0, [-177, 912], [-147, 941])
street(
  "yard",
  "Daungan",
  3.45,
  0,
  [-322, 839],
  [-301, 882],
  [-270, 923],
  [-247, 951],
  [-214, 991],
  [-183, 1028],
  [-147, 1056],
  [-116, 1075],
)
street("yard", "Katig", 2.6, 0, [-247, 951], [-208, 923])
street("yard", "Sagwan", 2.3, "foot", [-240, 888], [-259, 906], [-270, 923])
street("yard", "Bangka", 2.9, 0, [-214, 991], [-200, 979], [-201, 964])
street("yard", "Martilyo", 1.95, 0, [-183, 1028], [-156, 1004], [-121, 986], [-123, 966])

// Drying screens need wind and sun. The lanes here serve long open plots.
street("drying", "Asin", 5.5, 1, [-147, 941], [-115, 928], [-97, 953], [-59, 972], [-21, 976], [7, 954])
street("drying", "Bilad", 4.1, 0, [-121, 986], [-97, 1011], [-74, 1045], [-69, 1072], [-36, 1090], [0, 1083])
street("drying", "Danggit", 2.35, 0, [-122, 1034], [-97, 1011], [-87, 985], [-103, 976])
street("drying", "Dilis", 1.9, 0, [-69, 1072], [-116, 1075], [-122, 1034])
street("drying", "Tuyo", 3.5, 0, [-74, 1045], [-35, 1042], [-15, 1020], [-21, 976], [-32, 934], [-37, 882])
street("drying", "Patis", 1.8, 0, [-36, 1090], [-35, 1042], [12, 1052])

// Two halls share a cool, narrow passage. A cross aisle opens onto the loading bay.
street(
  "market",
  "Bayan",
  8.8,
  3,
  [53, 841],
  [59, 878],
  [76, 913],
  [76, 965],
  [76, 1008],
  [55, 1037],
  [28, 1060],
  [28, 1092],
  [28, 1117],
  [28, 1126],
)
street("market", "Palengke", 5.1, 1, [76, 913], [101, 924], [131, 916], [162, 890], [174, 847], [154, 802])
street(
  "market",
  "Sukî",
  3.6,
  0,
  [131, 916],
  [133, 951],
  [131, 965],
  [131, 981],
  [116, 1008],
  [101, 1008],
  [76, 1008],
)
street("market", "Pasilyo", 4, "foot", [101, 924], [101, 965], [101, 1008])
street("market", "Tawiran", 3.15, "foot", [76, 965], [101, 965], [131, 965])
street("market", "Bigasan", 5, 0, [76, 913], [27, 909], [-3, 918], [-32, 934])
street("market", "Kape", 3.8, 0, [-37, 882], [3, 871], [38, 866], [59, 878])
street("market", "Lamesa", 1.88, 0, [25, 839], [38, 866], [27, 909], [31, 949], [30, 986], [55, 1037])
street("market", "Tingi", 2.3, 0, [3, 871], [-3, 918], [7, 954], [31, 949], [76, 965])
street("market", "Kakanin", 2.6, 0, [-15, 1020], [30, 986], [76, 1008])
street("market", "Sago", 1.9, 0, [82, 822], [90, 853], [110, 886], [101, 924])
street("market", "Mangga", 4.2, 0, [90, 853], [126, 840], [174, 847], [212, 824])
street("market", "Sukat", 2.2, 0, [110, 791], [126, 840], [128, 870], [131, 916])
street("market", "Palay", 1.65, 0, [59, 878], [110, 886], [128, 870], [162, 890])

// A broken pre-storm alignment and a diversion leave the bow on dry land.
street(
  "storm",
  "Bagong Daan",
  6.6,
  1,
  [162, 890],
  [193, 869],
  [224, 853],
  [230, 896],
  [248, 932],
  [263, 965],
  [285, 987],
  wharf,
)
street("storm", "Lumang Daan", 4.5, 0, [131, 916], [166, 925], [194, 934], [201, 949])
street("storm", "Anod", 2.15, "foot", [201, 949], [188, 963], [194, 983], [217, 986], [234, 982], [249, 1002])
street("storm", "Tanda", 2.85, 0, [133, 951], [159, 954], [188, 963])
street("storm", "Himpilan", 3.8, 0, [174, 847], [193, 869], [194, 902], [194, 934], [230, 896], [244, 882])
street("storm", "Ligtas", 1.9, 0, [248, 932], [271, 920], [292, 923])
street("storm", "Baha", 2.3, 0, [234, 982], [263, 965], [305, 957])
street("storm", "Alon", 2.6, 0, [131, 981], [160, 990], [194, 983], [199, 1013], [204, 1048])
street("storm", "Kanlungan", 1.75, 0, [166, 925], [159, 954], [160, 990])
street("storm", "Agos", 1.85, 0, [244, 882], [271, 920])

// Follow the strand to the T pier. The ice house has its own loading street.
street(
  "port",
  "Pantalan",
  6.8,
  2,
  [-116, 1075],
  [-78, 1100],
  [-40, 1110],
  [-6, 1115],
  [28, 1117],
  [65, 1109],
  [105, 1096],
  [147, 1077],
  [204, 1048],
  [255, 1030],
  [293, 1023],
  [323, 1018],
)
street(
  "port",
  "Yelo",
  4.8,
  1,
  [55, 1037],
  [89, 1044],
  [118, 1045],
  [162, 1031],
  [199, 1013],
  [249, 1002],
  [285, 987],
)
street("port", "Huli", 2.5, 0, [65, 1109], [68, 1076], [89, 1044], [101, 1008])
street("port", "Timbangan", 1.75, 0, [105, 1096], [118, 1045], [116, 1008])
street("port", "Banyera", 2.2, 0, [147, 1077], [162, 1031], [160, 990])
street("port", "Palayag", 1.85, 0, [293, 1023], [285, 987])
street("port", "Kargador", 3.5, 0, [-6, 1115], [0, 1083], [12, 1052], [28, 1060])
street("port", "Banig", 2.1, 0, [0, 1083], [28, 1092], [38, 1102], [60, 1102], [68, 1076], [105, 1096])

// The east bank's cloth dyers cluster along the feeder to the ford.
street(
  "cloth",
  "Habi",
  5.4,
  1,
  [284, 592],
  [318, 604],
  [346, 633],
  [342, 679],
  [352, 720],
  [377, 750],
  [397, 779],
)
street("cloth", "Tahi", 4.2, 0, [272, 622], [307, 639], [346, 633], [378, 620], [403, 595], [431, 590])
street(
  "cloth",
  "Abaka",
  3.6,
  0,
  [266, 655],
  [296, 665],
  [318, 687],
  [342, 679],
  [375, 659],
  [410, 658],
  [458, 640],
  [468, 653],
)
street("cloth", "Seda", 1.8, 0, [307, 639], [296, 665], [272, 689])
street("cloth", "Burda", 2.05, "foot", [378, 620], [375, 659], [386, 694], [378, 706], [352, 720])
street("cloth", "Tina", 2.9, 0, [272, 689], [314, 710], [352, 720])
street("cloth", "Renda", 1.85, 0, [318, 687], [314, 710], [327, 745], [301, 763])
street("cloth", "Sastre", 4.1, 1, [286, 733], [327, 745], [377, 750], [401, 733], [441, 724], [481, 749])
street("cloth", "Gunting", 1.75, 0, [327, 745], [347, 766], [344, 795])
street("cloth", "Sinulid", 2.55, 0, [386, 694], [410, 658], [431, 620], [431, 590])
street("cloth", "Baro", 3.65, 0, [386, 694], [436, 684], [458, 640])
street("cloth", "Kuskos", 2.1, 0, [436, 684], [441, 724], [469, 701])
street("cloth", "Tapis", 1.8, 0, [401, 733], [378, 706])

// Old cinema and jeepney circle on the far side of the main bridge.
street(
  "cinema",
  "Rizal",
  8.4,
  3,
  east,
  [344, 795],
  [386, 806],
  [405, 806],
  [421, 790],
  [443, 790],
  [461, 806],
  [480, 809],
  [514, 797],
  [551, 797],
)
street("cinema", "Rotonda", 7.3, 1, [405, 806], [411, 825], [432, 837], [453, 829], [461, 806])
street(
  "cinema",
  "Takilya",
  4.5,
  2,
  [386, 806],
  [397, 779],
  [414, 757],
  [441, 754],
  [481, 749],
  [514, 750],
  [540, 765],
  [551, 797],
)
street("cinema", "Sine", 3, "foot", [432, 837], [432, 814], [421, 790])
street("cinema", "Radyo", 2.2, 0, [480, 809], [472, 781], [481, 749])
street("cinema", "Barker", 5.2, 1, [322, 816], [355, 837], [394, 847], [432, 837])
street("cinema", "Lona", 2.1, 0, [344, 795], [355, 837], [379, 875])
street(
  "cinema",
  "Mekaniko",
  5.8,
  2,
  [327, 844],
  [353, 862],
  [379, 875],
  [411, 881],
  [467, 881],
  [511, 860],
  [548, 835],
  [551, 797],
)
street("cinema", "Piyesa", 1.75, 0, [394, 847], [411, 881])
street("cinema", "Gulong", 3.35, 0, [453, 829], [460, 855], [467, 881])
street("cinema", "Diesel", 4, 0, [480, 809], [497, 839], [511, 860], [538, 888])
street("cinema", "Repaso", 2.1, 0, [514, 797], [529, 826], [548, 835])
street("cinema", "Bukas", 2.55, 0, [460, 855], [497, 839])

// The old spring lies inside a walled orchard. Only a dogleg leads in.
street(
  "tree",
  "Balete",
  4.5,
  0,
  [481, 749],
  [469, 701],
  [491, 671],
  [491, 630],
  [521, 616],
  [549, 634],
  [570, 669],
  [622, 683],
  [654, 718],
)
street("tree", "Hilot", 3.65, 0, [491, 671], [532, 682], [540, 715], [540, 765])
street("tree", "Baging", 1.55, "foot", [540, 715], [560, 710], [562, 722], [573, 730], [581, 728])
street("tree", "Duhat", 2.4, 0, [514, 750], [500, 717], [532, 682], [549, 634])
street("tree", "Bakod", 1.9, 0, [570, 669], [562, 694], [560, 710])
street("tree", "Sibol", 2.8, 0, [540, 765], [573, 777], [591, 764])
street("tree", "Kamias", 1.75, 0, [573, 777], [582, 807], [551, 797])
street("tree", "Mangostan", 2.55, 0, [521, 616], [501, 596], [477, 575], [483, 565])

// Windward headland. Kites launch from the high end of this coastal lane.
street(
  "kites",
  "Amihan",
  6.1,
  1,
  [551, 797],
  [590, 841],
  [630, 851],
  [663, 820],
  [683, 785],
  [694, 751],
  [683, 707],
  [696, 674],
  [729, 658],
  [755, 674],
)
street("kites", "Saranggola", 3.4, 0, [570, 669], [608, 640], [646, 645], [671, 621], [701, 602], [733, 588])
street("kites", "Huni", 2.1, 0, [646, 645], [654, 675], [683, 707], [654, 718], [624, 743])
street("kites", "Pisi", 1.85, 0, [654, 718], [658, 763], [683, 785])
street(
  "kites",
  "Sulyap",
  3.5,
  0,
  [755, 674],
  [739, 714],
  [725, 761],
  [710, 824],
  [676, 874],
  [633, 923],
  [607, 958],
  [581, 987],
)
street("kites", "Ulap", 2.5, 0, [696, 674], [739, 714])
street("kites", "Dagat", 2.15, "foot", [694, 751], [725, 761], [745, 774])
street("kites", "Ihip", 4, 0, [610, 762], [631, 788], [663, 820], [710, 824])
street("kites", "Papel de Hapon", 2.2, 0, [582, 807], [613, 797], [631, 788])
street("kites", "Kiling", 2.75, 0, [630, 851], [676, 874])
street("kites", "Silip", 3.8, 0, [538, 888], [568, 899], [599, 890], [630, 851])
street("kites", "Simoy", 1.8, 0, [548, 835], [582, 862], [599, 890], [598, 916])
street("kites", "Bato", 2.25, 0, [568, 899], [580, 936], [594, 941])

// A long shared second-storey veranda points to the arch. Keep the lee of
// the headland open and give the footbridge a separate, low coastal approach.
street(
  "terrace",
  "Azotea",
  5.4,
  1,
  [342, 898],
  [379, 918],
  [394, 918],
  [435, 918],
  [476, 918],
  [500, 918],
  [538, 888],
)
street("terrace", "Likod", 2.7, 0, [353, 862], [373, 888], [379, 918], [388, 954], [366, 969])
street("terrace", "Hapag", 2.15, 0, [411, 881], [386, 890], [381, 897], [379, 918])
street("terrace", "Silid", 2.15, 0, [394, 918], [414, 948], [433, 975], [436, 1017])
street("terrace", "Lagusan", 2.5, "foot", [435, 918], [435, 893], [467, 881])
street("terrace", "Bantay", 3.8, 0, [476, 918], [470, 958], [477, 989], [498, 1014])
street("terrace", "Bituing-dagat", 5.2, 0, strand, [408, 988], [433, 975], [477, 989], [521, 1002])
street("terrace", "Pangpang", 2.45, 0, [386, 1019], [436, 1017], [498, 1014], [521, 1002])
street("terrace", "Kabibe", 2.1, 0, [388, 954], [414, 948], [447, 943], [470, 958], [506, 959])
street("terrace", "Mutya", 1.8, 0, [500, 918], [506, 959], [494, 974])
street("terrace", "Tanaw", 1.9, 0, [408, 988], [388, 954])
street("terrace", "Daplis", 2.45, 0, [581, 987], [580, 936])

// Both the road crown and the two paving scales stop at the same edge.
// Foot lanes retain their local paving and bridges have a separate deck.
export function hasPavedBed(road: Road) {
  return !road.pedestrian && (road.type === "avenue" || road.type === "lane")
}

export function hasSidewalk(road: Road, side: number) {
  return !!(road.sidewalk & (side > 0 ? 1 : 2))
}

export function roadside(road: Road, distance: number, offset: number) {
  const length = Math.sqrt(road.length2)
  return {
    x: road.x + (road.dx * distance + road.dz * offset) / length,
    z: road.z + (road.dz * distance - road.dx * offset) / length,
  }
}
