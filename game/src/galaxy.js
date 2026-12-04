// EMBERLIGHT SURVEY — the galaxy: three systems, fourteen named sites,
// twenty-four discoveries, six contracts, and Ilya Voss on the radio.
// All fiction is original; no commercial game is copied.

export const SYSTEMS = [
  { id: 'kestrel', name: 'Kestrel Reach', x: 1700, y: 1500, color: '#ffd27d', blurb: 'Home waters. Port Meridian keeps the lamps lit.' },
  { id: 'vireo', name: 'Vireo Deep', x: 7300, y: 1700, color: '#7dff9e', blurb: 'Green and strange. The garden grows where it should not.' },
  { id: 'pale', name: 'Pale Belt', x: 4700, y: 5100, color: '#b9a7ff', blurb: 'Cold dust, one far beacon, and something pale that listens.' },
];

// kind: station | planet | gas | rock | ice | ruin | beacon | anomaly | comet | ring
export const SITES = [
  { id: 'port-meridian', name: 'Port Meridian', system: 'kestrel', kind: 'station', x: 1700, y: 1500, resource: null, richness: 0, blurb: 'Meridian Chart Office home port. Stationmaster Okafor sells fuel and patch kits.' },
  { id: 'thale', name: 'Thale', system: 'kestrel', kind: 'planet', x: 1150, y: 2100, resource: 'FERRUM', richness: 2, blurb: 'A tide-locked world. Its dark side never stops raining iron.' },
  { id: 'brume', name: 'Brume', system: 'kestrel', kind: 'gas', x: 2400, y: 2200, resource: 'HELIUM3', richness: 3, blurb: 'A banded gas giant. Lightning walks its storm eye day and night.' },
  { id: 'ferrum-rock', name: 'Ferrum Rock', system: 'kestrel', kind: 'rock', x: 900, y: 900, resource: 'FERRUM', richness: 4, blurb: 'A cracked asteroid. Old drill rigs still hum in its shadow.' },
  { id: 'cinder-flats', name: 'Cinder Flats', system: 'kestrel', kind: 'rock', x: 2900, y: 900, resource: 'DATA', richness: 2, blurb: 'Glass plains where a surveyor burned up on re-entry. Its recorder survived.' },
  { id: 'lantern-anchorage', name: 'Lantern Anchorage', system: 'vireo', kind: 'station', x: 7300, y: 1700, resource: null, richness: 0, blurb: 'A lantern hung on nothing. Stationmaster Sen trades fuel for stories.' },
  { id: 'vireo-prime', name: 'Vireo Prime', system: 'vireo', kind: 'planet', x: 6700, y: 2400, resource: 'XENOFLORA', richness: 3, blurb: 'A green world that blooms in rings, one ring per year, on schedule.' },
  { id: 'xeno-garden', name: 'Xeno Garden', system: 'vireo', kind: 'planet', x: 7900, y: 2400, resource: 'XENOFLORA', richness: 4, blurb: 'Spore forests that sing when the wind changes. Bring a sealed hold.' },
  { id: 'relic-field', name: 'Relic Field', system: 'vireo', kind: 'ruin', x: 6400, y: 900, resource: 'RELIC', richness: 3, blurb: 'Dead ships in a slow orbit, older than the Chart Office itself.' },
  { id: 'ice-shelf', name: 'Ice Shelf', system: 'vireo', kind: 'ice', x: 8100, y: 900, resource: 'ICE', richness: 3, blurb: 'Blue ice, a kilometre thick, with lights moving underneath it.' },
  { id: 'far-beacon', name: 'Far Beacon', system: 'pale', kind: 'beacon', x: 4700, y: 5100, resource: 'DATA', richness: 3, blurb: 'The last light of the Reach. It has blinked the same code for forty years.' },
  { id: 'pale-anomaly', name: 'Pale Anomaly', system: 'pale', kind: 'anomaly', x: 4100, y: 5600, resource: 'RELIC', richness: 4, blurb: 'A pale smear in the dark that is not a star and is not a hole.' },
  { id: 'hollow-comet', name: 'Hollow Comet', system: 'pale', kind: 'comet', x: 5400, y: 5700, resource: 'ICE', richness: 2, blurb: 'A comet with a hollow heart. Something nested inside it, once.' },
  { id: 'dust-ring', name: 'Dust Ring', system: 'pale', kind: 'ring', x: 4800, y: 4400, resource: 'HELIUM3', richness: 2, blurb: 'A ring of dust that hums in chorus when the solar wind rises.' },
];

// 24 discoveries: two per site except Cinder Flats, Ice Shelf,
// Hollow Comet and Dust Ring, which hold one each (10x2 + 4x1 = 24).
// effect: { kind, ... } — applied once when the discovery is granted.
export const DISCOVERIES = [
  { id: 'd-charter', site: 'port-meridian', name: 'Meridian Charter', text: 'Your contract, stamped twice. The Office pays a signing bonus.', effect: { kind: 'credits', amount: 40 } },
  { id: 'd-ledger', site: 'port-meridian', name: "Okafor's Ledger", text: 'Okafor shows you his fuel ledger. From now on fuel here costs less.', effect: { kind: 'fuel-discount' } },
  { id: 'd-tides', site: 'thale', name: 'Thale Tides', text: 'The tides sort the iron for you. Ferrum yields double on Thale.', effect: { kind: 'rich', resource: 'FERRUM', site: 'thale', amount: 2 } },
  { id: 'd-footfall', site: 'thale', name: 'First Footfall', text: 'Nobody has set foot on Thale in eleven years. Your bootprint is the news.', effect: { kind: 'score', amount: 60 } },
  { id: 'd-storm-eye', site: 'brume', name: 'Storm Eye of Brume', text: 'Inside the eye it is calm, and the helium is thick as soup.', effect: { kind: 'rich', resource: 'HELIUM3', site: 'brume', amount: 2 } },
  { id: 'd-lightning', site: 'brume', name: 'Brume Lightning', text: 'You chart the lightning lanes. The next solar flare will not catch you blind.', effect: { kind: 'flare-warning' } },
  { id: 'd-vein', site: 'ferrum-rock', name: 'Ferrum Vein', text: 'A vein of pure ferrum runs the length of the rock like a spine.', effect: { kind: 'rich', resource: 'FERRUM', site: 'ferrum-rock', amount: 2 } },
  { id: 'd-rig', site: 'ferrum-rock', name: 'Old Drill Rig', text: 'The rig still has a full tank, and nobody left alive to claim it.', effect: { kind: 'fuel', amount: 30 } },
  { id: 'd-glass', site: 'cinder-flats', name: 'Cinder Glass', text: 'The recorder survived the burn. Forty years of survey data, intact.', effect: { kind: 'credits', amount: 90 } },
  { id: 'd-lantern', site: 'lantern-anchorage', name: "Sen's Lantern", text: 'Sen hangs a lantern for every ship that docks. Yours is the forty-first.', effect: { kind: 'repair-discount' } },
  { id: 'd-logs', site: 'lantern-anchorage', name: 'Anchorage Logs', text: 'A century of dock logs. Three wrecks, two mutinies, one love story.', effect: { kind: 'score', amount: 60 } },
  { id: 'd-bloom', site: 'vireo-prime', name: 'Vireo Bloom', text: 'The bloom opens as you watch. Spores worth a fortune drift past the skiff.', effect: { kind: 'rich', resource: 'XENOFLORA', site: 'vireo-prime', amount: 2 } },
  { id: 'd-rings', site: 'vireo-prime', name: 'Prime Rings', text: 'The rings are not stone. They are seeds, waiting for rain.', effect: { kind: 'score', amount: 60 } },
  { id: 'd-spores', site: 'xeno-garden', name: 'Singing Spores', text: 'The spores sing in harmony. Your recorder catches the whole chorus.', effect: { kind: 'credits', amount: 90 } },
  { id: 'd-keeper', site: 'xeno-garden', name: 'Garden Keeper', text: 'Something tends this garden. It leaves a gift at the airlock and is gone.', effect: { kind: 'fuel', amount: 25 } },
  { id: 'd-relic-bed', site: 'relic-field', name: 'Relic Bed', text: 'Relic shards lie in rows, as if someone laid them out to dry.', effect: { kind: 'rich', resource: 'RELIC', site: 'relic-field', amount: 2 } },
  { id: 'd-signal', site: 'relic-field', name: 'Dead Signal', text: 'A dead signal, still transmitting its own eulogy on loop.', effect: { kind: 'credits', amount: 90 } },
  { id: 'd-blue-ice', site: 'ice-shelf', name: 'Blue Ice', text: 'The ice is blue all the way down. Pure water, pure profit.', effect: { kind: 'rich', resource: 'ICE', site: 'ice-shelf', amount: 2 } },
  { id: 'd-far-light', site: 'far-beacon', name: 'Far Light', text: 'The beacon code, finally read: "STILL HERE. STILL LIT. COME HOME."', effect: { kind: 'score', amount: 120 } },
  { id: 'd-beacon-code', site: 'far-beacon', name: 'Beacon Code', text: 'Forty years of blink-code, decoded in one pass. The Office will pay well.', effect: { kind: 'credits', amount: 120 } },
  { id: 'd-long-door', site: 'pale-anomaly', name: 'The Long Door', text: 'The anomaly is a door, and it is open. The burn to the Far Beacon is now forty seconds.', effect: { kind: 'wormhole' } },
  { id: 'd-whisper', site: 'pale-anomaly', name: 'Pale Whisper', text: 'The anomaly whispers your name in a voice like static. You write it down anyway.', effect: { kind: 'score', amount: 120 } },
  { id: 'd-comet-heart', site: 'hollow-comet', name: 'Comet Heart', text: 'The hollow heart holds a frozen ocean. Enough ice for a season of runs.', effect: { kind: 'rich', resource: 'ICE', site: 'hollow-comet', amount: 2 } },
  { id: 'd-choir', site: 'dust-ring', name: 'Dust Choir', text: 'The dust sings when the wind rises. Your hull sings back.', effect: { kind: 'credits', amount: 90 } },
];

// Six contracts. In Contract Run they must be done in order; in Survey
// they are all open at once. check(world, id) reads live progress.
export const CONTRACTS = [
  { id: 'first-light', name: 'FIRST LIGHT', text: 'Scan any 3 sites.', reward: 150, check: (w) => w.scanned.length >= 3 },
  { id: 'ferrum-run', name: 'FERRUM RUN', text: 'Sell 6 Ferrum at any station.', reward: 200, check: (w) => (w.sold.FERRUM || 0) >= 6 },
  { id: 'pale-anomaly', name: 'PALE ANOMALY', text: 'Scan the Pale Anomaly in the Pale Belt.', reward: 300, check: (w) => w.scanned.includes('pale-anomaly') },
  { id: 'far-beacon', name: 'FAR BEACON', text: 'Scan the Far Beacon before Sol 12 ends.', reward: 350, check: (w) => w.scanned.includes('far-beacon') },
  { id: 'relic-haul', name: 'RELIC HAUL', text: 'Hold 4 Relic shards in your cargo at once.', reward: 400, check: (w) => (w.cargo.RELIC || 0) >= 4 },
  { id: 'chart-complete', name: 'CHART COMPLETE', text: 'Scan 10 of the 14 sites.', reward: 500, check: (w) => w.scanned.length >= 10 },
];

// Radio dispatcher Ilya Voss. Lines are picked by event, never at random
// for the same event twice in a row.
export const RADIO = {
  start: [
    'Rook, this is Voss. Three systems, fourteen sites, twelve sols. Chart them.',
    'Emberlight, you are clear to burn. Mind the belts between the systems.',
    'Voss here. The Far Beacon pays best, but it is a long dark burn. Your call.',
  ],
  discovery: [
    'Voss: that one goes straight into the chart. Nice work, Rook.',
    'Voss: the Office just sat up. Keep scanning, whatever that was.',
    'Voss: logged and stamped. You are making the Reach smaller, Rook.',
  ],
  contract: [
    'Voss: contract closed. Credits are on their way to your account.',
    'Voss: the Office approves. One more off the board.',
  ],
  lowFuel: ['Voss: your fuel gauge is lying to you, Rook — it is worse than it looks. Dock soon.'],
  lowHull: ['Voss: your hull is singing, and not in a good way. Get to a station.'],
  flare: ['Voss: solar flare incoming. Get behind something, or just take it on the chin.'],
  wormhole: ['Voss: ...Rook, did the anomaly just open? Say again. The Long Door is OPEN?'],
  race: ['Voss: beacon race! Far Beacon, ninety seconds, glory on the line. Burn!'],
  dock: ['Docked. Okafor has the coffee on. Sell what you can carry.'],
  end: ['Voss: survey closed. Bring the Emberlight home, Rook. The chart is yours.'],
};

// Two asteroid belts sit on the lanes between the systems.
export const BELTS = [
  { x: 4500, y: 1600, r: 700, name: 'Kestrel Gap Belt' },
  { x: 6000, y: 3400, r: 800, name: 'Vireo Crossing Belt' },
];

// The wormhole gate appears beside the Pale Anomaly once it is scanned.
export const WORMHOLE_GATE = { x: 4400, y: 5350 };
export const WORMHOLE_EXIT = { x: 4700, y: 4780 }; // just short of the Far Beacon

export const EVENT_TYPES = [
  'solar-flare', 'pirate-cache', 'comet-pass', 'fuel-scarcity',
  'derelict-rescue', 'hull-breach', 'beacon-race', 'belt-warning',
];

export function siteById(id) {
  return SITES.find((s) => s.id === id) || null;
}

export function discoveriesForSite(siteId) {
  return DISCOVERIES.filter((d) => d.site === siteId);
}

export function contractById(id) {
  return CONTRACTS.find((c) => c.id === id) || null;
}

export function systemById(id) {
  return SYSTEMS.find((s) => s.id === id) || null;
}
