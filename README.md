Travgen
=======

**web v0.3.2** — A Mongoose Traveller generator suite. The primary interface is
a browser app; the legacy Python CLI is deprecated.

**https://gruevyhat.github.io/travgen/**

---

Features
--------

**Character generation**
- Full career system with terms, aging, advancement, and muster-out benefits
- Career planning mode: pin a sequence of careers before rolling
- Psionics with Core and expanded Psion career support
- Human and non-human race selection with racial stats, skills, career modifiers,
  and race-specific random names
- Personality generation (optional)
- Reproducible results via hex seeds — share or bookmark a character exactly
- Build transcript: every career event, skill gain, and benefit roll logged

**Interactive character sheet**
- Click any skill or attribute to roll a Mongoose Traveller task check (2d6 +
  skill + characteristic DM); unskilled rolls apply −3 DM automatically
- Weapon attack rolls with damage display
- Extended-hex characteristic display for high non-human attribute values
- Psi Strength tracker for psionic characters
- Homeworld tech levels include compact era labels, such as TL10 — Early Stellar
- Default characteristic per skill follows RAW (e.g. Pilot → Dex, Persuade → Soc)

**Health tracker**
- Track Str/Dex/End damage across a session
- Damage applied to Endurance first per RAW; remaining to Str/Dex at player choice
- Stat boxes colour amber (wounded) or red (zero)

**Other generators**
- Interactive character build flow
- Spacecraft, world, and adventure generators
- World profiles include trade codes, background skills, psi tech, and tech-level
  era labels

**Expansion careers** (optional, enable per-character)
- Chthonian Stars (with ethnicity support)
- Dilettante, Agent, Scoundrel, Mercenary, High Guard, and Psion options

**Save and load**
- Download a character as a Markdown file
- Upload a `.md` file to reload the character by seed
- Shareable URL per character/tool/seed

---

Running locally
---------------

    cd app
    npm install
    npm run dev        # development server
    npm run build      # output to docs/ for GitHub Pages
    npm test           # test suite

---

Legacy Python CLI (deprecated)
-------------------------------

The original command-line generator is no longer maintained. Python 3.11+ required.

    Usage: travgen char [--name NAME] [--homeworld WORLD]
                        [--ethnicity ETHNICITY] [--gender GENDER]
                        [--upp UPP] [--method METHOD] [--psi PSI]
                        [--terms TERMS] [--path PATH]
                        [--rand-age] [--max-careers CAREERS]
                        [--personality] [--random-seed SEED]
                        [--show-hist]
           travgen UPP [--method METHOD] [--psi PSI]

    git clone http://github.org/gruevyhat/travgen.git
    cd travgen
    python setup.py install
    python -m unittest discover -s tests -v

Dependencies: docopt>=0.6.1

---

Changelog
---------

**0.3.2**
- Added non-human race selection, racial stat/career modifiers, and race-specific
  random name pools
- Improved Psion rules support, including Core fallback behavior, expanded Psion
  skills, random unresolved skill resolution, and Psi Strength tracking
- Switched characteristics to Traveller extended hex so high racial bonuses remain
  fixed-width in UPP displays
- Added random psi tech ratings and compact tech-level era labels to worlds and
  homeworld displays
- Cleaned up Psion display text, psionic skill lists, and character-sheet sections

**2.0.0**
- Interactive task check rolls: click any skill, attribute, or weapon
- Health tracker with Mongoose Traveller damage rules
- Markdown upload to reload a character by seed
- Spacecraft section for ship-benefit characters
- Individual benefit roll steps in build transcript
- RAW specialty rules: level-0 specialties collapse to base skill (0)
- Fixed GitHub Pages deployment (asset base path)

**0.1.0**
- React/Vite browser app with full character sheet, build transcripts, health
  tracker, and .md upload
- Completed Python 3 migration and test suite

**0.0.10**
- Psionics support and Core Rules benefit rolls

**0.0.9–0.0.8**
- Career listing, commission failure reporting, personalities, reproducible seeds,
  Chthonian Stars expansion careers, void terrain
