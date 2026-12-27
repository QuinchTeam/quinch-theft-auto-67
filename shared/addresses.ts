import { families, type Household } from "./households.js"

// Each list is one curb, ordered from the start of the named street. Keep
// neighbors together and leave the rest of the frontage unbuilt. Right, then left.
export const addresses: Record<string, [Household[], Household[]]> = {}
function street(name: string, right: string, left: string) {
  function residents(line: string) {
    if (!line) return []
    return line.split(" ").map((family) => {
      if (!Object.hasOwn(families, family)) throw new Error("Unknown household on " + name + ": " + family)
      return family as Household
    })
  }
  addresses[name] = [residents(right), residents(left)]
}

// Growers at the gate. The garland makers buy from the nursery behind them.
street("Sampaguita", "garland orchids bread patio seeds", "cafe retiree seeds cradle")
street(
  "Ilang-ilang",
  "class seeds rattan orchids herbs cradle retiree garland patio baskets healer",
  "garland garland scholar seeds bamboo mason herbs orchids grove carver",
)
street("Gumamela", "grove mason joiner herbs clay", "seeds bamboo potter mason patio")
street("Dapithapon", "rattan healer seeds", "cradle herbs grove rattan garland")
street("Puso", "patio scholar wash retiree garland", "mason seeds herbs garland")
street("Pugad", "mason rattan garland", "herbs cradle")
street("Rosas", "snacks signs seeds scholar", "orchids baskets herbs cradle")
street("Dahon", "bamboo seeds", "herbs")

// The old families face the plaza. Taller rented rooms line the commercial approach.
street(
  "Real",
  "glaze carver retiree cafe rooms signs captain choir retiree patio bread barber flats kitchen radio rooms drugstore signs lodgers class scholar wifi",
  "mason potter class portrait patio choir retiree drugstore tailor rooms barber ukay flats captain cafe retiree choir rice lodgers",
)
street("Kampana", "choir garland", "")
street(
  "Taklobo",
  "tailor class patio choir",
  "cafe scholar parol frames bread choir lodgers captain radio parol garland",
)
street("Kuwintas", "tailor", "cradle")
street("Suklay", "dye wash scholar", "")
street("Sacristan", "retiree orchids choir class patio scholar bread", "choir herbs scholar mason")

// Frames come in on Kawayan, paper through the rear lanes, stars go out via Pag-asa.
street(
  "Pag-asa",
  "cafe frames signs parol mason bamboo scholar parol",
  "tapsi rooms parol ukay frames garland signs baskets",
)
street(
  "Pasko",
  "class scholar garland parol wash bamboo signs rattan patio frames parol cradle signs mason garland lodgers baskets",
  "seeds mason herbs bamboo frames carver bamboo rattan loom cradle parol rattan signs frames radio wash",
)
street(
  "Liwanag",
  "garland frames scholar parol loom signs parol wash scholar baskets",
  "cradle rattan bamboo frames frames paint signs garland",
)
street("Papel", "signs baskets scholar tailor", "parol dye loom garland")
street(
  "Kawayan",
  "carver bamboo rattan frames signs parol garland paint lodgers cradle",
  "wash scholar bamboo carver joiner frames frames parol bamboo tide",
)
street(
  "Parol",
  "garland loom parol frames paint signs",
  "scholar signs parol parol garland dye bamboo frames",
)
street("Sindí", "cradle scholar", "baskets parol rattan diver")
street("Tala", "wash parol", "")

// Along the water, adjoining households share nets, pump and landing steps.
street(
  "Kanluran",
  "tide wash cold diver pump crab baskets lodgers nets diver scholar nena baskets tide wash",
  "nets crab diver wash nets pump tide baskets fish crab diver nets nets salt pump crab wash diver baskets nets catch tide nets crab diver",
)
street(
  "Dampa",
  "scholar tide crab diver wash baskets pump nets repair fish tide rattan lodgers baskets water nets wash crab tide diver salt pump wash nets scholar tide",
  "diver nets crab nets wash baskets pump tide crab diver nets wash salt nets baskets tide diver crab pump nets diver tide crab wash nets diver nets crab tide",
)
street(
  "Silangan",
  "wash tide diver nets baskets crab pump wash nets salt nets diver baskets crab nets tide pump nets crab wash diver tide crab nets nets diver wash crab",
  "baskets tailor scholar wash dye",
)
street(
  "Salambaw",
  "crab baskets wash nets diver nets tide crab nets diver baskets pump wash tide nets crab diver nets wash pump salt baskets nets tide diver crab wash nets",
  "scholar radio lodgers diver baskets pump",
)
street(
  "Baklad",
  "rattan scholar tide nets pump dye wash lodgers diver mason salt bamboo tide wash",
  "nets diver baskets wash salt crab repair tide",
)
street("Lambat", "crab baskets nets tide", "tide diver wash pump nets")
street("Balsa", "pump crab", "nets baskets")

// The school band, court and the families who feed the students.
street(
  "Liga",
  "class drums team coach kitchen scholar rooms tapsi wifi snacks team lodgers pedals",
  "patio retiree orchids team barber class scholar drums water lodgers scholar flats",
)
street(
  "Pasukan",
  "class garland drums patio scholar team lodgers pedals wash coach",
  "cradle mason team class scholar team drums baskets coach",
)
street("Bola", "team wash coach scholar", "drums pedals snacks")
street("Palaro", "coach team scholar signs", "cradle scholar wash")
street("Tambol", "drums drums scholar repair", "")
street("Sikad", "pedals wash", "coach")
street("Lima", "cradle team mason pedals bamboo drums class patio", "team scholar lodgers")
street("Piso", "wifi wash scholar", "class team")
street("Kendi", "tapsi scholar drums baskets team", "coach wash kitchen pedals fish tide")

// Workshop yards face the kiln, finished pieces travel down Greda.
street(
  "Greda",
  "glaze potter mason clay carver potter baskets repair glaze potter bamboo patio retiree class carver potter",
  "retiree mason frames glaze baskets potter clay rattan bamboo joiner carver kitchen potter glaze",
)
street("Tapayan", "", "potter mason clay baskets potter glaze carver rattan")
street("Banga", "clay", "")
street("Paso", "rattan potter mason glaze", "carver clay potter baskets glaze")
street("Luwad", "clay", "")
street("Ladrilyo", "potter", "bamboo carver")
street("Palayok", "glaze", "signs baskets")
street(
  "Dibuho",
  "class mason paint signs glaze potter",
  "grove clay rattan potter patio glaze mason cradle bamboo herbs",
)

// Painted slopes. Above the lookout are painters' studios and the sign shop.
street(
  "Makulay",
  "paint signs patio mason portrait scholar paint rooms wash radio mason signs paint cradle wifi drums lodgers paint patio class kitchen mason paint signs radio wash scholar",
  "carver paint mason signs scholar paint radio patio cradle rattan drums mason garland paint class signs herbs loom paint scholar lodgers wash patio radio dye mason patio",
)
street("Tuktok", "grove paint mason", "signs paint scholar wash herbs portrait paint class garland cradle")
street(
  "Bahaghari",
  "paint wash drums scholar rooms mason signs cradle bamboo paint radio",
  "class signs patio paint ukay drums wash team paint mason",
)
street("Indigo", "paint", "dye")
street(
  "Silong ng Burol",
  "cradle paint pedals bamboo mason team signs paint drums lodgers scholar",
  "signs rattan herbs garland scholar mason paint cradle",
)
street("Bugha", "wash scholar signs paint drums", "mason patio cradle")
street("Tulay na Lupa", "retiree herbs paint signs bamboo rattan", "herbs cradle carver paint seeds")

// The boatwrights keep the big sheds. Rigging and engine work fit on the back lanes.
street(
  "Astillero",
  "boatwright sail repair motors kitchen joiner carver boatwright cold captain wheels nets fish repair",
  "mason patio signs paint joiner boatwright repair bamboo baskets diver carver sail captain nets crab salt repair lodgers",
)
street(
  "Timon",
  "carver repair pump mason pedals nets sail bamboo joiner",
  "joiner bamboo boatwright nets diver repair cradle",
)
street("Kilya", "bamboo repair", "nets")
street("Batikán", "crab repair", "pump")
street("Kumpuni", "pump wheels repair diver", "pedals")
street("Layag", "sail tailor", "nets")
street(
  "Daungan",
  "nets crab diver repair sail tide baskets pump",
  "bamboo boatwright carver nets sail pump repair joiner boatwright nets catch baskets salt diver",
)
street("Katig", "sail", "joiner")
street("Bangka", "pump", "diver")
street("Martilyo", "rattan nets", "repair carver sail mason")

// The rack yard has no frontage on its windward side.
street("Asin", "fish salt baskets nets pump tide water", "diver rice nets mason baskets")
street("Bilad", "bamboo baskets fish salt nets salt fish", "crab pump fish baskets salt fish tide nets")
street("Danggit", "fish salt", "baskets")
street("Dilis", "nets crab baskets rattan", "salt fish")
street(
  "Tuyo",
  "pump fish salt bamboo baskets diver nets",
  "salt cradle scholar baskets fish tide nets wheels",
)
street("Patis", "salt baskets tide crab", "fish nets salt")

// Ice delivery trucks turn up Yelo. Overnight porters rent above the eateries.
street(
  "Pantalan",
  "nets tide pump baskets diver sail crab salt catch nets",
  "cold tapsi rooms captain kitchen lodgers cafe water flats rice radio diver nets pump",
)
street(
  "Yelo",
  "motors cold wheels pump repair rice water nets baskets",
  "lodgers rooms wifi cold kitchen scholar flats diver lodgers pump nets crab",
)
street("Huli", "repair wash diver nets", "tide pump")
street("Timbangan", "wheels baskets", "lodgers wash nets")
street("Banyera", "bamboo wash", "nets pump scholar")
street("Palayag", "nets", "tide crab")
street("Kargador", "pump", "lodgers diver")
street("Banig", "", "wash diver nets")

// Each side of the market feeds a different aisle.
street(
  "Bayan",
  "drugstore barber flats signs ukay water rooms bread lodgers wifi cafe flats tapsi kitchen lodgers motors",
  "rooms cakes kitchen radio flats rice ukay drugstore lodgers cafe water",
)
street("Palengke", "rice baskets signs cold catch", "kitchen wifi ukay loom tailor rooms water signs")
street("Sukî", "baskets crab diver cold", "lodgers salt tide water baskets cold wash nets rice")
street("Bigasan", "luz scholar barber rice wheels", "rice kitchen water baskets repair wash lodgers pedals")
street("Kape", "cafe scholar class tailor team bread", "lodgers kitchen drums scholar pedals")
street(
  "Lamesa",
  "choir scholar cradle garland class lodgers baskets rice radio wheels wash",
  "drums class paint signs loom wash",
)
street("Tingi", "snacks wash scholar cradle rattan lodgers", "team pedals scholar baskets wash kitchen mason")
street("Kakanin", "cakes baskets fish cold salt", "loom tailor lodgers rice kitchen repair")
street("Sago", "baskets dye garland ukay tailor loom", "signs scholar cafe")
street("Mangga", "class patio loom dye kitchen garland water rooms", "tailor dye lodgers wash scholar")
street("Sukat", "signs dye loom tailor baskets scholar", "tailor lodgers wifi")
street("Palay", "", "baskets wash dye rattan")

// Rebuilt homes sit behind the old flood line. The last turn is still closed to vehicles.
street(
  "Bagong Daan",
  "mason drugstore captain water rooms repair scholar mason pedals radio lodgers bamboo",
  "wheels motors kitchen flats scholar nets mason tide joiner",
)
street("Lumang Daan", "tide repair mason signs", "pump tide radio wash")
street("Tanda", "pump bamboo wash", "mason diver rattan tide")
street("Himpilan", "radio mason patio team", "scholar wash pump tide")
street("Ligtas", "repair pump", "scholar")
street("Baha", "crab tide", "tide salt wash diver")
street("Alon", "diver wash mason pump tide nets repair", "mason tide scholar cradle baskets wash nets crab")
street("Kanlungan", "healer", "cradle")
street("Agos", "", "baskets diver")

// Bolts come up Habi, the dyed cloth dries between the workshops on Burda.
street(
  "Habi",
  "tailor dye wash scholar loom ukay rooms radio barber class tailor signs flats lodgers kitchen",
  "baskets loom tailor patio loom wash scholar dye tailor kitchen signs radio class bread cafe",
)
street(
  "Tahi",
  "dye loom wash tailor scholar bamboo signs class",
  "baskets tailor herbs cradle rattan loom dye wash tailor garland seeds",
)
street(
  "Abaka",
  "loom wash rattan dye frames kitchen tailor",
  "baskets loom lodgers dye patio wash tailor scholar mason paint class",
)
street("Seda", "nets", "wash")
street("Tina", "dye baskets scholar loom", "wash dye rattan")
street("Renda", "loom scholar", "tailor baskets tide")
street(
  "Sastre",
  "wifi lodgers barber tailor signs cafe wash kitchen rooms",
  "tide loom dye bread class patio tailor ukay",
)
street("Gunting", "rattan loom tailor scholar", "dye")
street("Sinulid", "tailor garland dye rattan herbs", "dye scholar wash")
street("Baro", "loom class paint signs tailor dye", "baskets wash")
street("Kuskos", "dye loom", "scholar baskets wash herbs")
street("Tapis", "tailor rattan", "wash loom")

// The last picture house, late shift kitchens and a single line of motor repair stalls.
street(
  "Rizal",
  "flats barber cafe signs rooms drugstore radio ukay flats",
  "radio class lodgers wifi cafe signs rooms tapsi wheels",
)
street("Rotonda", "kitchen radio", "")
street(
  "Takilya",
  "tailor signs wifi scholar rooms radio class patio barber",
  "flats ukay portrait lodgers kitchen team",
)
street("Barker", "cradle pedals barber lodgers", "radio scholar wheels signs")
street(
  "Mekaniko",
  "tide wheels repair pump kitchen",
  "motors repair signs wheels water pedals radio lodgers kitchen",
)
street("Piyesa", "pump", "pedals")
street("Gulong", "wheels", "repair pump")
street("Diesel", "lodgers wheels repair pedals", "motors mason scholar")
street("Repaso", "", "pedals")
street("Bukas", "cradle", "lodgers")

// The last herb garden hides the spring behind a dogleg.
street(
  "Balete",
  "garland grove retiree herbs cradle orchids healer seeds rattan herbs patio bamboo carver",
  "herbs healer grove patio class scholar seeds mason garland herbs rattan orchids",
)
street("Hilot", "herbs orchids rattan scholar", "retiree herbs grove garland class healer cradle")
street("Duhat", "bamboo seeds garland herbs", "orchids grove scholar rattan")
street("Bakod", "healer", "")
street("Sibol", "seeds", "grove patio cradle")
street("Kamias", "orchids", "")
street("Mangostan", "grove baskets rattan", "seeds herbs cradle")

// Houses give way to open grass on the windward point.
street(
  "Amihan",
  "radio rooms sail captain kitchen patio class signs garland retiree kite scholar",
  "healer seeds herbs grove retiree sail bamboo captain cafe kite",
)
street(
  "Saranggola",
  "rattan sail kite bamboo frames paint signs kite",
  "herbs garland rattan bamboo kite frames scholar cradle paint",
)
street("Huni", "loom sail frames rattan kite scholar", "baskets herbs bamboo garland kite sail")
street("Pisi", "kite rattan bamboo", "seeds garland sail scholar")
street(
  "Sulyap",
  "sail nets crab kite repair baskets bamboo fish nets tide diver crab",
  "grove kite frames garland rattan sail signs captain herbs kitchen retiree cradle nets sail carver patio loom kite scholar",
)
street("Ulap", "bamboo scholar cradle kite", "sail rattan")
street("Ihip", "cradle sail carver kite scholar class patio", "retiree grove")
street("Papel de Hapon", "signs scholar", "dye kite")
street("Kiling", "frames carver bamboo", "sail")
street("Silip", "cafe captain patio class", "herbs garland retiree")
street("Simoy", "bamboo herbs sail", "rattan sail cradle scholar")
street("Bato", "sail baskets kite", "nets cradle tide")

// The linked houses on the veranda have fixed party walls and a through alley.
street("Azotea", "cafe tailor class lodgers patio choir scholar retiree", "retiree mason captain")
street("Likod", "repair tide wash diver mason", "nets pump scholar loom tide")
street("Bantay", "retiree orchids", "carver garland patio")
street("Bituing-dagat", "nets crab sail fish", "baskets scholar tide cafe captain")
street(
  "Pangpang",
  "bamboo nets salt crab diver sail nets tide fish baskets sail",
  "tide diver captain retiree scholar nets",
)
street("Silid", "garland", "cradle loom herbs")
street("Kabibe", "cradle scholar carver", "patio herbs loom")
street("Mutya", "", "retiree sail nets")
street("Tanaw", "nets", "scholar")
street("Daplis", "herbs", "nets")
