import nameData from '../data/nameData.json';
import { choice, titleCase } from './helpers.js';

const { NAMES, CTHUVIAN } = nameData;

export const ETHNICITIES = Object.keys(NAMES).sort();
export const GENDERS = ['female', 'male', 'non-binary'];

export const ALIEN_RACE_NAMES = {
  Aslan: {
    given: [
      'Aokha', 'Eakhte', 'Ftaeih', 'Hrekhau', 'Iyalra', 'Khaeas', 'Khtaea', 'Oifta',
      'Raohea', 'Syois', 'Takhou', 'Teahra', 'Uirle', 'Weahk', 'Yaei', 'Aihktye',
      'Eiraol', 'Hlyuei', 'Iykhau', 'Khtoi', 'Oakhfe', 'Tleai', 'Uakhea', 'Yehte',
    ],
    family: [
      'Aokhteao', 'Eahktyei', 'Fteahrao', 'Hleahkoi', 'Iyalrih', 'Khaorle',
      'Khtaeiha', 'Oifakh', 'Raolkhau', 'Syaoih', 'Takhoua', 'Teahle',
      'Uirleakh', 'Weakhtei', 'Yaeikhte', 'Aihktyao',
    ],
  },
  Droyne: {
    given: [
      'Ayoy', 'Chokh', 'Driyo', 'Epru', 'Foyn', 'Ghyu', 'Isho', 'Kriye',
      'Loyt', 'Moysh', 'Niyu', 'Othi', 'Pryo', 'Riyn', 'Soye', 'Thri',
      'Uyo', 'Vrih', 'Woyn', 'Yith', 'Zoyu', 'Chiya', 'Droyu', 'Oynri',
    ],
    family: [
      'oytrip', 'chiikh', 'dripr', 'epriy', 'foyrn', 'ghuyu', 'ishoy',
      'kriyeh', 'loyth', 'moyshp', 'niyuth', 'othip', 'pryoy', 'riynth',
      'soyen', 'thriy', 'uyoth', 'vriyh',
    ],
  },
  Hiver: {
    given: [
      'Amber Spiral', 'Blue Contact', 'Bright Index', 'Calm Vector', 'Clear Motive',
      'Copper Query', 'Deep Pattern', 'Dry Gesture', 'Fifth Loom', 'Glass Inquiry',
      'Green Measure', 'Hidden Thesis', 'Kind Motion', 'Low Signal', 'Mirror Proof',
      'Open Method', 'Patient Angle', 'Quiet Solver', 'Red Syntax', 'Soft Leverage',
      'True Device', 'Wide Premise',
    ],
    family: [
      'Nest Twelve', 'Concordance Five', 'Tactile Archive', 'Measured Hand',
      'Patient Exchange', 'Open Circuit', 'Quiet Assembly', 'Green Workshop',
      'Third Consensus', 'Glass Loom', 'Amber Faculty', 'Cautious Design',
    ],
  },
  "K'kree": {
    given: [
      "Aak'rr", "Dra'kek", "Eek'kar", "Ghar'ek", "Kaa'tor", "Kek'raa", "Khar'ru",
      "Kra'tak", "Oor'kek", "Raa'kha", "Rok'tar", "Taa'kru", "Tor'kha", "Uuk're",
      "Vra'kar", "Yek'roo", "Aar'ket", "Dor'kaa", "Kru'ek", "Ruk'taa",
    ],
    family: [
      "Herd Akra", "Herd Doruk", "Herd Eekor", "Herd Gakru", "Herd Karrok",
      "Herd Khaaru", "Herd Krutar", "Herd Oorrak", "Herd Rektar", "Herd Takkor",
      "Herd Uuruk", "Herd Vrakka",
    ],
  },
  Vargr: {
    given: [
      'Aekhs', 'Dzaeg', 'Eghz', 'Gnaez', 'Kfaerr', 'Khag', 'Oekh', 'Rraeg',
      'Rroks', 'Saghz', 'Uerra', 'Vaekh', 'Vraeg', 'Zokh', 'Aekorr', 'Dhokhs',
      'Gzueg', 'Knoerr', 'Orrva', 'Rraegz', 'Udzokh', 'Vokhs', 'Zarrg', 'Zuek',
    ],
    family: [
      'Aekhokh', 'Dzaerra', 'Eghzorr', 'Gnaekhs', 'Kfaerrg', 'Khagzokh',
      'Oekhva', 'Rraegorr', 'Rroksag', 'Saghzae', 'Uerrakh', 'Vaekhg',
      'Vraegz', 'Zokharr', 'Dhokhsue', 'Gzuegrr',
    ],
  },
  Zhodani: {
    given: [
      'Alezha', 'Brzhepl', 'Chiadle', 'Dlezhdi', 'Erdlanz', 'Fraldia', 'Iadri',
      'Jdanzh', 'Kriavl', 'Llezh', 'Mavrzi', 'Nebrzh', 'Otranzh', 'Pliav',
      'Qrevl', 'Renzh', 'Shtavl', 'Tlianz', 'Vlezhdi', 'Zhdav',
    ],
    family: [
      'Aplabr', 'Brzhedl', 'Chiadanzh', 'Dlezhavl', 'Erdlabr', 'Fralzhdi',
      'Iadrish', 'Jdanzhpr', 'Kriavlen', 'Llezhpre', 'Mavrzhi', 'Nebrzhdi',
      'Otranzhavl', 'Pliavre',
    ],
  },
  'Uplifted Ape': {
    given: [
      'Arbor', 'Banto', 'Branch', 'Clever Hands', 'Copperback', 'Crate',
      'Daru', 'Ferro', 'Grey Knuckle', 'Hanno', 'Jaro', 'Kanto', 'Latch',
      'Moro', 'Niko', 'Old Grip', 'Palla', 'Rook', 'Santo', 'Tava',
      'Toolmark', 'Vero', 'Wrench', 'Yaro',
    ],
    family: [
      'Canopy', 'Foundry', 'Greyback', 'Hammerhand', 'Highbranch', 'Iron Troop',
      'Latchkey', 'Lowbranch', 'Mainspring', 'Redridge', 'Shiptroop', 'Stonehand',
      'Toolmaker', 'Wiregrip',
    ],
  },
  'Uplifted Dolphin': {
    given: [
      'Bluewake', 'Bright Echo', 'Coral Click', 'Deep Current', 'Far Sound',
      'Foamline', 'Glasswave', 'Grey Echo', 'Harbor Song', 'Long Dive',
      'Moonwake', 'Open Channel', 'Pearl Tone', 'Quick Fin', 'Reefcall',
      'Signal Blue', 'Silver Wake', 'Soft Pulse', 'Star Tide', 'Sunlit Click',
      'True Bearing', 'Wide Sound',
    ],
    family: [
      'Benthic Chorus', 'Blue Pod', 'Clearwater Line', 'Current Kin',
      'Deep Chart', 'Far Reef', 'Harbor Pod', 'Longwave School',
      'Pearl Shoal', 'Signal Pod', 'Silver Channel', 'Starwater Line',
    ],
  },
};

export function generateName(rng, { ethnicity = 'american', gender = 'female', race = 'Human', cthuvian = false } = {}) {
  if (cthuvian) {
    return titleCase(buildCthuvianWord(rng));
  }

  const alienName = buildAlienName(rng, race);
  if (alienName) return alienName;

  const eth = NAMES[ethnicity] ? ethnicity : 'american';
  const gen = gender === 'male' || gender === 'female' ? gender : choice(rng, ['female', 'male']);
  const familyEthnicity = eth === 'american' ? choice(rng, ETHNICITIES) : eth;
  const givenEthnicity = eth === 'american' ? choice(rng, ETHNICITIES) : eth;
  let family = choice(rng, NAMES[familyEthnicity].family);
  const given = choice(rng, NAMES[givenEthnicity][gen]);

  if (eth === 'russian' && gen === 'female') {
    family += 'a';
  }

  return `${family}, ${given}`;
}

function buildAlienName(rng, race) {
  const data = ALIEN_RACE_NAMES[race];
  if (!data) return null;
  const given = choice(rng, data.given);
  const family = choice(rng, data.family);
  if (race === 'Droyne') return `${given}-${family}`;
  if (race === 'Hiver') return `${given} of ${family}`;
  if (race === "K'kree" || race === 'Uplifted Ape' || race === 'Uplifted Dolphin') return `${given}, ${family}`;
  return `${family}, ${given}`;
}

function buildCthuvianWord(rng) {
  const parts = [
    maybe(rng, CTHUVIAN['pfx-pro']),
    maybe(rng, CTHUVIAN['pfx-neg']),
    maybe(rng, CTHUVIAN.VB),
    maybe(rng, CTHUVIAN.AA),
    choice(rng, CTHUVIAN.NN),
    maybe(rng, CTHUVIAN.NN),
    maybe(rng, CTHUVIAN['sfx-deriv']),
  ];
  return parts.filter(Boolean).map((part) => part[0]).join('').replaceAll('-', '');
}

function maybe(rng, items) {
  return rng() < 0.5 ? choice(rng, items) : '';
}
