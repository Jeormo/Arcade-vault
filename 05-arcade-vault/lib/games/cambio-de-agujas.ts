export const DESTINATIONS = [0, 2, 1, 3, 2, 0, 3, 1, 0, 3, 2, 1, 3, 0, 1, 2, 1, 3, 2, 0] as const;
export const ARRIVAL_X = 714;
export const SWITCHES = [[230, 300], [455, 178], [455, 422]] as const;
export const PLATFORMS = [88, 240, 360, 512] as const;
export const RAIL_START = { score: 0, arrived: 0, streak: 0 };
export type RailStats = typeof RAIL_START;
type Train = { destination: number; x: number; branch: number; platform: number };

export function createStation() {
  const switches = [false, false, false];
  const stats = { ...RAIL_START };
  let trains: Train[] = [];
  let elapsed = 0;
  let nextDeparture = 0;
  let dispatched = 0;

  function advance(seconds: number) {
    elapsed += seconds;
    while (dispatched < DESTINATIONS.length && nextDeparture <= elapsed) {
      trains.push({
        destination: DESTINATIONS[dispatched], branch: -1, platform: -1,
        x: 32 - (nextDeparture - (elapsed - seconds)) * 64,
      });
      dispatched++;
      nextDeparture += 5 - Math.floor(dispatched / 5);
    }
    for (const train of trains) {
      train.x += seconds * 64;
      if (train.branch < 0 && train.x >= SWITCHES[0][0]) train.branch = Number(switches[0]);
      if (train.platform < 0 && train.x >= SWITCHES[1][0]) {
        train.platform = train.branch * 2 + Number(switches[1 + train.branch]);
      }
      if (train.x >= ARRIVAL_X) {
        stats.arrived++;
        if (train.platform === train.destination) {
          stats.score += stats.streak ? 125 : 100;
          stats.streak++;
        } else {
          stats.streak = 0;
        }
      }
    }
    trains = trains.filter(train => train.x < ARRIVAL_X);
  }
  return { switches, stats, advance, get trains() { return trains; } };
}

export type Station = ReturnType<typeof createStation>;

export function trainY(train: Train) {
  const [first, second] = SWITCHES;
  if (train.branch < 0) return first[1];
  const middleY = SWITCHES[1 + train.branch][1];
  if (train.platform < 0) {
    return first[1] + (middleY - first[1]) * (train.x - first[0]) / (second[0] - first[0]);
  }
  return middleY + (PLATFORMS[train.platform] - middleY) * (train.x - second[0]) / (ARRIVAL_X - second[0]);
}
