/* Camera stations. [position, target, field of view] */
export const HERO = { from: [[112, 16, 178], [-92, -54, -130], 38], to: [[44, 2, 146], [-124, -52, -140], 38] };
export const WINDOW = [[250, 70, 150], [-60, -45, -120], 42];
export const LAND = [[-60, 24, 560], [-170, -2, 410], 44];

export const STORY = [
  [[430, 66, -120], [215, -48, -215], 44],     // survey: the cut face
  [[104, 6, -190], [36, -12, -268], 42],       // overburden wheel
  [[62, -58, 42], [-34, -67, -36], 42],        // lignite wheel
  [[-196, -44, 74], [-420, -38, 14], 46],      // trench conveyor
  [[-545, 52, -210], [-830, 52, -560], 44],    // power station
  [[-30, 36, 392], [36, -12, 240], 44]         // backfill and trees
];
export const STORY_CUT = 230;

export const ZONES = {
  overview: { name: 'Whole mine', view: [[330, 150, 330], [-20, -45, -60]] },
  overburden: { name: 'Overburden bench', view: [[120, 14, -178], [34, -12, -262]], machine: 'bucket-wheel-excavator' },
  lignite: { name: 'Lignite face', view: [[66, -52, 52], [-24, -68, -30]], machine: 'bucket-wheel-excavator' },
  haul: { name: 'Haul route', view: [[300, 6, -60], [382, -40, -170]], machine: 'mining-truck' },
  transport: { name: 'Conveyor trench', view: [[-190, -34, 84], [-370, -50, 18]], machine: 'conveyor-system' },
  stockyard: { name: 'Stockyard', view: [[-590, 40, -60], [-694, 4, -150]], machine: 'stacker-reclaimer' },
  power: { name: 'Power station', view: [[-520, 90, -230], [-830, 45, -560]] },
  reclaim: { name: 'Backfill and new land', view: [[90, 40, 350], [-40, -20, 230]], machine: 'overburden-spreader' },
  // reached with the Geology switch, so it has no name and no button of its own
  geology: { view: [[455, 34, -10], [110, -62, -130]] }
};
/* Where the clickable markers float. */
export const SPOTS = [
  { zone: 'overburden', machine: 'bucket-wheel-excavator', label: 'Bucket-wheel excavator', at: [40, 18, -245] },
  { zone: 'lignite', machine: 'bucket-wheel-excavator', label: 'Excavator on the seam', at: [-20, -40, -5] },
  { zone: 'transport', machine: 'conveyor-system', label: 'Lignite conveyor', at: [-300, -58, 22] },
  { zone: 'reclaim', machine: 'overburden-spreader', label: 'Spreader', at: [20, 10, 246] },
  { zone: 'stockyard', machine: 'stacker-reclaimer', label: 'Stacker and reclaimer', at: [-690, 28, -150] },
  { zone: 'power', machine: null, label: 'Power station', at: [-790, 92, -520] }
];
