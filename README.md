# Nik's Vision 5e

[![Foundry VTT](https://img.shields.io/badge/Foundry%20VTT-V14-orange.svg)](https://foundryvtt.com)
[![DnD5e System](https://img.shields.io/badge/DnD5e-6.1.2%2B-blue.svg)](https://github.com/foundryvtt/dnd5e)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Latest Release](https://img.shields.io/github/v/release/nschoenwald/niks-vision-5e?color=purple)](https://github.com/nschoenwald/niks-vision-5e/releases/latest)
[![Latest Downloads](https://img.shields.io/github/downloads/nschoenwald/niks-vision-5e/latest/module.zip?label=latest%20downloads)](https://github.com/nschoenwald/niks-vision-5e/releases/latest)
[![Total Downloads](https://img.shields.io/github/downloads/nschoenwald/niks-vision-5e/module.zip?label=total%20downloads)](https://github.com/nschoenwald/niks-vision-5e/releases)

A [Foundry VTT](https://foundryvtt.com/) module that brings the senses of D&D 5e to the canvas: Darkvision, Blindsight, Truesight, Tremorsense, Hearing, Detect Magic, Divine Sense, and more. Vision is configured automatically from each actor's senses, feats, and active effects. In most games, no setup is needed.

> A fork of [Vision 5e](https://github.com/dev7355608/vision-5e) by **dev7355608**, maintained for Foundry VTT V14 and D&D 5e 6.x.

---

## Installation

In Foundry's **Install Module** dialog, paste this manifest URL:

```text
https://github.com/nschoenwald/niks-vision-5e/releases/latest/download/module.json
```

**Switching from Vision 5e?** This module has its own module ID (`niks-vision-5e`). Disable the original Vision 5e module, then set the [module settings](#settings) again. You are prompted for them the first time you load a world as GM. Closing that prompt keeps the defaults.

---

## Compatibility

- **Foundry VTT:** V14, build 14.371 or newer
- **Game System:** D&D 5e 6.1.2 or newer, both the 2024 rules and the legacy (2014) rules
- **Module integrations:**
  - [Item Piles](https://foundryvtt.com/packages/item-piles): piles, containers, and vaults are treated as inaudible objects.
  - [Ember](https://foundryvtt.com/packages/ember): the actor flag `flags.ember.warmBlooded` decides whether Thermal Vision sees a creature.
  - [Limits](https://foundryvtt.com/packages/limits): vision sources tell Limits which sense they represent.

---

## Features

- **Automatic vision.** A token's senses and vision range come from the actor's senses (Darkvision, Blindsight, Tremorsense, Truesight), feats (e.g. _Devil's Sight_, _Blood Sense_), and active effects (e.g. _Detect Magic_, _See Invisibility_). The vision range in Token Config is locked, because the module manages it. The module replaces the system's own _Sync Senses to Token Vision_, so that setting has no effect.
- **18 detection modes** for D&D 5e senses, spells, and features. See [Detection Modes](#detection-modes).
- **Conditions matter.** Blinded, deafened, sleeping, unconscious, petrified, burrowing, flying, ethereal, invisible, and more affect what a creature can perceive and how it can be perceived.
- **Imprecise senses.** Senses like Hearing and Tremorsense show _that_ something is there without revealing what it is.
- **Vision mode picker.** Tokens with more than one sight-like sense can switch between them from the Token HUD.
- **Spectator Mode.** Players whose character is down can watch through their allies' eyes, and GMs can preview what a player sees.
- **The Ethereal Plane.** Ethereal creatures see and are seen as the rules describe.
- **Feats and effects are recognized by identifier**, so they work in every language, with the English name as a fallback. See [Feat & Effect Names](#feat--effect-names).

---

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| **Default Hearing Range** | `15 + 2.5 * (@skills.prc.passive - 10)` | How far tokens can hear, in feet. Accepts a number or a formula using the actor's roll data. The default gives 15 ft at Passive Perception 10, plus 2.5 ft per point above that. Set it to `0` to turn hearing off by default. Requires a reload. |
| **Spectator Mode** | Enabled | Lets players and GMs see through other tokens when their own tokens can't perceive anything. See [Spectator Mode](#spectator-mode). |
| **Umbral Sight Effect** | Enabled | Shows an effect on the token of a Gloom Stalker while Darkvision can't see it. See [Darkvision](#darkvision). |

---

## Detection Modes

### At a glance

- **Precise:** you see the token as it is.
- **Imprecise:** you only see a generic marker in its place, without its identity.
- **Overlay:** highlights a target that you can already see precisely with another sense.

| Mode | Kind | Walls | Darkness | Configured from |
| --- | --- | --- | --- | --- |
| [Blindsense](#blindsense-legacy) _(legacy)_ | Imprecise | Blocked | Ignored | PC feat, 10 ft |
| [Blindsight](#blindsight) | Precise | Blocked | Ignored | Actor senses |
| [Blood Sense](#blood-sense) | Imprecise | Ignored | Ignored | NPC feat (range from description) |
| [Darkvision](#darkvision) | Precise | Blocked | Blocked | Actor senses |
| [Detect Evil and Good](#detect-evil-and-good) | Imprecise | Blocked | Ignored | Effect, 30 ft |
| [Detect Magic](#detect-magic) | Overlay | Blocked | Ignored | Effect 30 ft · PC effect 60 ft · NPC feat |
| [Detect Poison and Disease](#detect-poison-and-disease) | Imprecise | Blocked | Ignored | Effect, 30 ft |
| [Detect Thoughts](#detect-thoughts) | Imprecise | Blocked | Ignored | Effect, 30 ft |
| [Devil's Sight](#devils-sight) | Precise | Blocked | Priority ≥ 100 only | PC feat, 120 ft |
| [Divine Sense](#divine-sense) | Imprecise | Legacy rules only | Ignored | PC effect, 60 ft |
| [Ethereal Sight](#ethereal-sight) | Overlay | Ignored | Ignored | NPC feat · PC effect (legacy), 60 ft |
| [Eyes of the Grave](#eyes-of-the-grave) | Imprecise | Blocked | Ignored | PC effect, 60 ft |
| [Hearing](#hearing) | Imprecise | Sound walls | Ignored | [Setting](#settings) |
| [Life Sense](#life-sense) | Imprecise | Ignored | Ignored | NPC feat (range from description) |
| [Light Perception](#light-perception) | Precise | Blocked | Blocked | Always, unlimited range |
| [See Invisibility](#see-invisibility) | Overlay | Ignored | Ignored | Effect, unlimited · PC effect (legacy), 10 ft |
| [Thermal Vision](#thermal-vision) | Precise | Blocked | Blocked | Feat, 60 ft |
| [Tremorsense](#tremorsense) | Imprecise | Ignored | Ignored | Actor senses |
| [Truesight](#truesight) | Precise | Blocked | Priority ≥ 100 only | Actor senses |
| [Witch Sight](#witch-sight-legacy) _(legacy)_ | Overlay | Ignored | Ignored | PC feat, 30 ft |

_Legacy_ modes and features are only available when the D&D 5e system uses the legacy (2014) rules.

### Rules shared by all modes

- **Losing your senses.** A creature that is _defeated_ (dead), _petrified_, or _unconscious_ perceives nothing. _Sleeping_ and _burrowing_ creatures lose all sight-based senses. _Blinded_ creatures keep only Blindsight and non-visual senses. A blinded token with Blindsight switches to its Blindsight vision until it can see again. _Deafened_ creatures can't hear.
- **Echolocation and Blind Senses.** Blindsight stops working while _deafened_ if the NPC has the `Echolocation` or `Blind Senses` feat.
- **Burrowing targets** can't be perceived by sight-based senses or Detect spells. Tremorsense, Hearing, Blood Sense, and Life Sense still work.
- **Invisible targets** can't be seen by Darkvision, Devil's Sight, or Light Perception. Truesight, Blindsight, Thermal Vision, and See Invisibility can still perceive them.
- **Mind Blank and Nondetection** effects hide a creature from Detect Evil and Good, Detect Magic, Detect Poison and Disease, and Detect Thoughts. Nondetection also hides it from Eyes of the Grave. The `Sequester` effect counts as Nondetection.
- **Objects.** Vehicles and [Item Piles](https://foundryvtt.com/packages/item-piles) piles, containers, and vaults are objects. Blindsense, Detect Evil and Good, Detect Thoughts, Divine Sense, Eyes of the Grave, Life Sense, Thermal Vision, and Tremorsense never detect them. Detect Magic still finds the magic items they hold.
- **Inaudible.** Tokens with the _Inaudible_ condition (added by this module) can't be heard. Item piles are inaudible automatically.
- **Darkness sources.** Darkvision, Thermal Vision, and Light Perception are blocked by darkness. The Darkvision of monsters with Devil's Sight is an exception, see [Darkvision](#darkvision). Devil's Sight and Truesight are only blocked by darkness sources with a priority of at least 100. Everything else ignores darkness.
- **Ethereal creatures.** See [The Ethereal Plane](#the-ethereal-plane).

### Details

<a name="blindsense-legacy"></a>
<details>
<summary><b>Blindsense</b> <i>(Legacy, Rogue feature, PHB'14 94)</i></summary>

- Detects tokens that are not objects. It can't detect creatures that are _burrowing_, _defeated_, or _petrified_.
- Disabled while _burrowing_ or _deafened_.
- Configured for PC actors with the `Blindsense` feat (10 ft).

</details>

<a name="blindsight"></a>
<details>
<summary><b>Blindsight</b> <i>(Sense, SRD 5.1 / PHB'14 183 / PHB'24 361)</i></summary>

- Detects tokens, notes, and door controls.
- Works while _blinded_: a blinded token that uses another vision mode switches to Blindsight until it can see again. Disabled while _deafened_ for NPCs with the `Echolocation` or `Blind Senses` feat.
- Configured from the actor's Blindsight.

</details>

<a name="blood-sense"></a>
<details>
<summary><b>Blood Sense</b> <i>(Homebrew)</i></summary>

- Detects creatures that are _bleeding_, and creatures that have blood. That excludes constructs, elementals, oozes, plants, undead, objects, _petrified_ creatures, and creatures immune to _bleeding_.
- Configured for NPC actors with the `Blood Sense` feat. The range is read from the feat description.

</details>

<a name="darkvision"></a>
<details>
<summary><b>Darkvision</b> <i>(Sense, SRD 5.1 / PHB'14 183 / PHB'24 260)</i></summary>

- Detects tokens, notes, and door controls.
- Can't see creatures with the `Umbral Sight` feat (Gloom Stalker Ranger, XGE 41 / PHB'24 126), unless the viewer also has [See Invisibility](#see-invisibility).
- While a PC with `Umbral Sight` is entirely in darkness, its token shows the effect _Unseen by Darkvision_. It disappears as soon as light touches the token or the creature is _burning_. The effect is only an indicator: it doesn't add the _invisible_ condition and changes no rolls by itself. [Nik's DnD5e Tweaks](https://github.com/nschoenwald/niks-dnd5e-tweaks) (14.180.0 or newer) uses it for Advantage and Disadvantage on attack rolls. It is updated while a GM or an owner of the character views the token's scene and level, and can be turned off in the [settings](#settings).
- NPCs with the `Devil's Sight` or `Devil Sight` feat, and creatures whose special senses say "unimpeded by magical Darkness", see through darkness sources with a priority below 100. The _Fiendish Spirit_'s `Devil's Sight (Devil Only)` doesn't count, because the spirit might not be a devil. Use the _Devil Spirit_, or rename the feat to `Devil's Sight`.
- Configured from the actor's Darkvision.

</details>

<a name="detect-evil-and-good"></a>
<details>
<summary><b>Detect Evil and Good</b> <i>(Spell, SRD 5.1 / PHB'14 231 / PHB'24 261)</i></summary>

- Detects aberrations, celestials, elementals, fey, fiends, and undead. It also detects PCs with the `Hollow One` feat (EGW 182), including `Supernatural Gift: Hollow One`.
- Configured for actors with the `Detect Evil and Good` effect (30 ft).

</details>

<a name="detect-magic"></a>
<details>
<summary><b>Detect Magic</b> <i>(Spell, SRD 5.1 / PHB'14 231 / PHB'24 262)</i></summary>

- Highlights creatures that carry a visible magic item, or are affected by a magical or spell effect. An item is visible if it is equipped or not inside a container.
- Only highlights creatures you can already see with another sense.
- Configured for actors with the `Detect Magic` effect (30 ft), PCs with the `Magic Awareness` effect (Wild Magic Barbarian, TCE 25, 60 ft), and NPCs with the `Sense Magic` feat (range from the description).

</details>

<a name="detect-poison-and-disease"></a>
<details>
<summary><b>Detect Poison and Disease</b> <i>(Spell, SRD 5.1 / PHB'14 231 / PHB'24 262)</i></summary>

- Detects creatures that are _poisoned_ or _diseased_, or that have a poisonous natural weapon attack.
- Configured for actors with the `Detect Poison and Disease` effect (30 ft).
- _Some poisonous creatures aren't detected because their natural weapon's versatile damage lacks the `[poison]` flavor. You need to add it yourself._

</details>

<a name="detect-thoughts"></a>
<details>
<summary><b>Detect Thoughts</b> <i>(Spell, SRD 5.1 / PHB'14 231 / PHB'24 262)</i></summary>

- Detects PC and NPC actors that speak at least one language or have telepathy, and aren't objects, _petrified_, or _defeated_. With legacy rules, they also need an Intelligence of 4 or higher.
- Configured for actors with the `Detect Thoughts` effect (30 ft).

</details>

<a name="devils-sight"></a>
<details>
<summary><b>Devil's Sight</b> <i>(Eldritch Invocation, SRD 5.1 / PHB'14 110 / PHB'24 155)</i></summary>

- Detects tokens, notes, and door controls, and sees through darkness sources with a priority below 100.
- Configured for PCs with the `Devil's Sight` feat, also written as `Eldritch Invocation: Devil's Sight` or `Eldritch Adept: Devil's Sight` (120 ft).
- _Remove any active effect from the feat that grants 120 ft Darkvision. Devil's Sight doesn't extend Darkvision._

</details>

<a name="divine-sense"></a>
<details>
<summary><b>Divine Sense</b> <i>(Paladin feature, SRD 5.1 / PHB'14 82 / PHB'24 110)</i></summary>

- Detects celestials, fiends, and undead, plus PCs with the `Hollow One` feat.
- Blocked by walls only with legacy rules.
- Configured for PCs with the `Divine Sense` effect (60 ft).

</details>

<a name="ethereal-sight"></a>
<details>
<summary><b>Ethereal Sight</b> <i>(Monster feature, e.g. SRD 5.1 / MM'14 147)</i></summary>

- Lets you see _ethereal_ creatures that you would otherwise see with another precise sense.
- Configured for NPCs with the `Ethereal Sight` feat (range from the description) and, with legacy rules, for PCs with the `The Third Eye: Ethereal Sight` effect (60 ft).

</details>

<a name="eyes-of-the-grave"></a>
<details>
<summary><b>Eyes of the Grave</b> <i>(Grave Domain Cleric feature, XGE 19)</i></summary>

- Detects undead, plus PCs with the `Hollow One` feat.
- Configured for PCs with the `Eyes of the Grave` effect (60 ft).

</details>

<a name="hearing"></a>
<details>
<summary><b>Hearing</b></summary>

- Detects any token that isn't _inaudible_, _defeated_, or _petrified_.
- Blocked by sound-blocking walls, using the walls' reversed direction.
- Every token can hear. The range comes from the [Default Hearing Range](#settings) setting.

</details>

<a name="life-sense"></a>
<details>
<summary><b>Life Sense</b> <i>(Monster feature, e.g. MPMM 250 / MTF 246)</i></summary>

- Detects living creatures, which excludes constructs, undead, objects, and _defeated_ or _petrified_ creatures.
- Configured for NPCs with the `Life Sense` feat (range from the description).

</details>

<a name="light-perception"></a>
<details>
<summary><b>Light Perception</b></summary>

- Detects tokens, notes, and door controls that are lit by a light source, and creatures that are _burning_.
- Every token has it, with unlimited range.

</details>

<a name="see-invisibility"></a>
<details>
<summary><b>See Invisibility</b> <i>(Spell, SRD 5.1 / PHB'14 274 / PHB'24 314)</i></summary>

- Lets you see _invisible_ and _ethereal_ creatures that you would otherwise see with another precise sense.
- Together with Darkvision, it also reveals creatures hidden by `Umbral Sight`.
- Configured for actors with the `See Invisibility` effect (unlimited range) and, with legacy rules, for PCs with the `The Third Eye: See Invisibility` effect (Divination Wizard, PHB'14 116, 10 ft).

</details>

<a name="thermal-vision"></a>
<details>
<summary><b>Thermal Vision</b> <i>(Ashka ancestry feature, Ember)</i></summary>

- Detects warm-blooded creatures (beasts, celestials, dragons, fey, fiends, giants, humanoids, monstrosities) and any creature that is _burning_. With [Ember](https://foundryvtt.com/packages/ember), `flags.ember.warmBlooded` overrides the creature type.
- Disabled while _incapacitated_ or _ethereal_. It never detects _ethereal_ creatures.
- Configured for actors with the `Thermal Vision` feat (60 ft).

</details>

<a name="tremorsense"></a>
<details>
<summary><b>Tremorsense</b> <i>(Sense, SRD 5.1 / MM'14 9 / PHB'24 377)</i></summary>

- Detects creatures touching the ground, including _burrowing_ ones. It can't detect creatures that are _flying_ or _hovering_, objects, or _defeated_ or _petrified_ creatures.
- Disabled while the creature itself is _flying_ or _hovering_.
- Configured from the actor's Tremorsense.

</details>

<a name="truesight"></a>
<details>
<summary><b>Truesight</b> <i>(Sense, SRD 5.1 / PHB'14 183 / PHB'24 377)</i></summary>

- Detects tokens, notes, and door controls, including _invisible_ and _ethereal_ creatures, and sees through darkness sources with a priority below 100.
- Configured from the actor's Truesight.

</details>

<a name="witch-sight-legacy"></a>
<details>
<summary><b>Witch Sight</b> <i>(Legacy, Eldritch Invocation, SRD 5.1 / PHB'14 111)</i></summary>

- Highlights shapechangers you can already see with another sense. Shapechangers are actors with the `Shapechanger` creature subtype, or NPCs with the `Shapechanger` feat.
- Configured for PCs with the `Witch Sight` feat, also written as `Eldritch Invocation: Witch Sight` or `Eldritch Adept: Witch Sight` (30 ft).

</details>

### Ghostly Gaze

PCs with the `Ghostly Gaze` effect (Eldritch Invocation, XGE 56), also written as `Eldritch Invocation: Ghostly Gaze` or `Eldritch Adept: Ghostly Gaze`, gain 30 ft Darkvision and can see through walls within 30 ft.

---

## Vision Modes

The available vision modes are **Blindsight**, **Darkvision**, **Devil's Sight**, and **Truesight**. A token keeps the vision mode selected for it as long as it has that sense. Otherwise it uses the mode with the longest range.

If a token has two or more of these senses, its owner can switch between them in the Token HUD (<img alt="glasses icon" src="https://raw.githubusercontent.com/FortAwesome/Font-Awesome/7.x/svgs/solid/glasses.svg" width="16px" height="16px" style="filter: invert(100%);">). The picker is hidden if an active effect sets the vision mode.

_Ethereal_ creatures automatically use a grayscale **Etherealness** vision mode.

---

## Spectator Mode

Some conditions make a creature unable to perceive anything: _defeated_ (dead), _petrified_, and _unconscious_. Spectator Mode keeps players from staring at a black screen while their character is out.

- **Players:** If none of the tokens a player controls can perceive anything, the player sees through every token they own or observe. If the player has no token that can perceive at all, they see through other players' tokens they have at least _limited_ permission for.
- **GMs:** When a GM controls a player's token, the GM sees what that player would see under the rules above. This makes it easy to check a downed player's view.

Spectator Mode can be turned off in the [settings](#settings). Vision then works as in core Foundry.

---

## The Ethereal Plane

While a creature has the _ethereal_ status:

- All its senses are limited to 60 ft.
- It doesn't emit light, and it sees the world in grayscale.
- It perceives other _ethereal_ creatures normally.

Creatures on the Material Plane can't perceive an _ethereal_ creature, except in these cases:

- **Truesight** sees it.
- **See Invisibility** and **Ethereal Sight** reveal it.
- An NPC whose `Etherealness` feat (e.g. SRD 5.1 / MM'14 147) says it is "visible on the Material Plane" can be perceived by most senses. Hearing, Tremorsense, Blindsense, Blood Sense, and Thermal Vision still can't perceive it.

---

## Active Effects

Change detection ranges with active effects using these attribute keys:

- Darkvision, Blindsight, Tremorsense, and Truesight use the actor's senses (`system.attributes.senses.ranges.…`). They show on the character sheet and use the actor's units. Prefer them over the `token.detectionModes.…` keys for these senses.
- The `token.detectionModes.…` keys are in the scene's units. A key for a sense the creature doesn't have yet adds it; `….enabled = true` isn't needed. On the Ethereal Plane, ranges stay limited to 60 ft.

| Detection Mode | Attribute Key |
| --- | --- |
| Blindsense | `token.detectionModes.blindsense.range` |
| Blindsight | `system.attributes.senses.ranges.blindsight` |
| Blood Sense | `token.detectionModes.bloodSense.range` |
| Darkvision | `system.attributes.senses.ranges.darkvision` |
| Detect Evil and Good | `token.detectionModes.detectEvilAndGood.range` |
| Detect Magic | `token.detectionModes.detectMagic.range` |
| Detect Poison and Disease | `token.detectionModes.detectPoisonAndDisease.range` |
| Detect Thoughts | `token.detectionModes.detectThoughts.range` |
| Devil's Sight | `token.detectionModes.devilsSight.range` |
| Divine Sense | `token.detectionModes.divineSense.range` |
| Ethereal Sight | `token.detectionModes.etherealSight.range` |
| Eyes of the Grave | `token.detectionModes.eyesOfTheGrave.range` |
| Hearing | `token.detectionModes.hearing.range` |
| Life Sense | `token.detectionModes.lifeSense.range` |
| Light Perception | `token.detectionModes.lightPerception.range` |
| See Invisibility | `token.detectionModes.seeInvisibility.range` |
| Thermal Vision | `token.detectionModes.thermalVision.range` |
| Tremorsense | `system.attributes.senses.ranges.tremorsense` |
| Truesight | `system.attributes.senses.ranges.truesight` |
| Witch Sight | `token.detectionModes.witchSight.range` |

---

## Feat & Effect Names

Feats and effects are recognized by their identifier first, which stays English in every language, so translated items work too:

- **Feats** by the feat's identifier. Items without an identifier use their name turned into one (`Blood Sense` → `blood-sense`).
- **Effects** by the identifier of the item they come from: the feature that grants them, or the spell or feature that applied them (the effect's origin). Concentrating on a spell like _Detect Magic_ counts as well.
  - Senses (Detect spells, Divine Sense, Eyes of the Grave, Ghostly Gaze, Magic Awareness, See Invisibility) only count when the creature used the item itself. A Detect Thoughts effect that another creature puts on a target doesn't give the target that sense.
  - Mind Blank, Nondetection, and Sequester protect the creature they are on, whoever cast them.
  - Effects that a spell grants just by being known (such as the _Spell Changes_ effects of PHB'24 spells) don't count.
- **English names** if the identifier doesn't match. The whole name must match, not case-sensitive. Both `'` and `’` work as apostrophes. Invocation names prefixed with `Eldritch Invocation:`, `Invocation:`, or `Eldritch Adept:` (including the plural forms) are recognized as well.

<details>
<summary><b>Show all identifiers and names</b></summary>

| Identifier | English name | _Source_ |
| --- | --- | --- |
| `blind-senses` | `Blind Senses` | _Monster feat_ |
| `blindsense` | `Blindsense` | _Rogue feat (legacy)_ |
| `blood-sense` | `Blood Sense` | _Monster feat_ |
| `detect-evil-and-good` | `Detect Evil and Good` | _Spell_ |
| `detect-magic` | `Detect Magic` | _Spell_ |
| `detect-poison-and-disease` | `Detect Poison and Disease` | _Spell_ |
| `detect-thoughts` | `Detect Thoughts` | _Spell_ |
| `devils-sight`, `devil-sight` (monsters only) | `Devil's Sight`, `Devil Sight` (monsters only) | _Warlock invocation / Monster feat_ |
| `divine-sense` | `Divine Sense` | _Paladin feat_ |
| `echolocation` | `Echolocation` | _Monster feat_ |
| `ethereal-sight` | `Ethereal Sight` | _Monster feat_ |
| `etherealness` | `Etherealness` | _Monster feat_ |
| `eyes-of-the-grave` | `Eyes of the Grave` | _Cleric (Grave Domain) feat_ |
| `ghostly-gaze` | `Ghostly Gaze` | _Warlock invocation_ |
| `hollow-one` | `Hollow One`, `Supernatural Gift: Hollow One` | _Supernatural Gift_ |
| `life-sense` | `Life Sense` | _Monster feat_ |
| `magic-awareness` | `Magic Awareness` | _Barbarian (Path of Wild Magic) feat_ |
| `mind-blank` | `Mind Blank`, `Mind Blanked` | _Spell_ |
| `nondetection` | `Nondetection`, `Hidden from Divination` | _Spell_ |
| `see-invisibility` | `See Invisibility` | _Spell_ |
| `sense-magic` | `Sense Magic` | _Monster feat_ |
| `sequester` | `Sequester`, `Sequestered` | _Spell_ |
| `shapechanger` | `Shapechanger` | _Monster feat (legacy)_ |
| – | `The Third Eye: Ethereal Sight`, `The Third Eye: See Invisibility` | _Wizard (Divination) feat (legacy), effects by name only_ |
| `thermal-vision` | `Thermal Vision` | _Ancestry (Ashka) feat_ |
| `umbral-sight` | `Umbral Sight` | _Ranger (Gloomstalker) feat_ |
| `witch-sight` | `Witch Sight` | _Warlock invocation (legacy)_ |

</details>

The `Shapechanger` subtype (legacy), the note "unimpeded by magical Darkness" in the special senses, and the range in a feat's description (`30 feet`, `9 m`) are read in English only.

---

## Languages

🇬🇧 English · 🇩🇪 Deutsch · 🇫🇷 Français (reviewed by Kameleau) · 🇪🇸 Español · 🇧🇷 Português (Brasil) · 🇵🇱 Polski · 🇨🇿 Čeština

Translations into other languages by native speakers are welcome as an issue or pull request.

---

## Credits

Nik's Vision 5e is based on [Vision 5e](https://github.com/dev7355608/vision-5e) by **dev7355608**, licensed under MIT. Thank you for the excellent original module!

---

## Modules by Nik

All modules by Nik, with what they do: **[nschoenwald.github.io](https://nschoenwald.github.io/)**
