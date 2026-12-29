/**
 * The base chart: pure data, with the cities, routes and tickets of the original US board. Cities are placed on a 1000 x 650 canvas.
 * Code names and what players read: lane = route, lantern = train, commission = destination ticket, cargo = train card colour
 * (coral red, amber yellow, kelp green, azure blue, pearl white, plum pink, copper orange, jet black), moon = locomotive.
 */
export const CARGOES = ["plum", "pearl", "azure", "amber", "copper", "jet", "coral", "kelp"] as const;
export type Cargo = (typeof CARGOES)[number];

export interface Island {
  id: string; name: string; x: number; y: number;
  /** Drawn larger, as a landmark. */
  port?: true;
  /** Routes may end here but not run through: each arrives at a stop of its own. */
  deadEnd?: true;
  /** Expansion data, such as a region name. */
  tags?: string[];
}
/** cargo null = grey (any single colour). side is set on twin lanes. */
export interface Lane {
  id: string; from: string; to: string; length: number;
  cargo: Cargo | null; side?: -1 | 1;
  /** Expansion data, such as "ferry". */
  tags?: string[];
}
/** Points for lighting a lane, by its length. */
export const LANE_POINTS: readonly number[] = [0, 1, 2, 4, 7, 10, 15];
export interface Commission {
  id: string; from: string; to: string; value: number;
  /** Other places that also satisfy it. The best one joined counts; if none is joined, value is lost. */
  options?: { to: string; value: number }[];
}
export interface Chart { islands: readonly Island[]; lanes: readonly Lane[]; commissions: readonly Commission[] }

export const ISLANDS: readonly Island[] = [
  {"id":"vancouver","name":"Vancouver","x":87,"y":83},
  {"id":"seattle","name":"Seattle","x":94,"y":151},
  {"id":"portland","name":"Portland","x":56,"y":219},
  {"id":"calgary","name":"Calgary","x":233,"y":69},
  {"id":"sanfrancisco","name":"San Francisco","x":65,"y":409},
  {"id":"losangeles","name":"Los Angeles","x":143,"y":536},
  {"id":"lasvegas","name":"Las Vegas","x":206,"y":460},
  {"id":"saltlake","name":"Salt Lake City","x":242,"y":323},
  {"id":"helena","name":"Helena","x":339,"y":195},
  {"id":"phoenix","name":"Phoenix","x":270,"y":486},
  {"id":"santafe","name":"Santa Fe","x":378,"y":447},
  {"id":"denver","name":"Denver","x":403,"y":349},
  {"id":"elpaso","name":"El Paso","x":396,"y":560},
  {"id":"winnipeg","name":"Winnipeg","x":464,"y":80},
  {"id":"duluth","name":"Duluth","x":594,"y":179},
  {"id":"omaha","name":"Omaha","x":518,"y":265},
  {"id":"kansascity","name":"Kansas City","x":570,"y":353},
  {"id":"oklahoma","name":"Oklahoma City","x":524,"y":446},
  {"id":"dallas","name":"Dallas","x":571,"y":516},
  {"id":"houston","name":"Houston","x":617,"y":601},
  {"id":"sault","name":"Sault Ste. Marie","x":697,"y":110},
  {"id":"chicago","name":"Chicago","x":695,"y":249},
  {"id":"saintlouis","name":"Saint Louis","x":683,"y":362},
  {"id":"littlerock","name":"Little Rock","x":649,"y":450},
  {"id":"neworleans","name":"New Orleans","x":737,"y":568},
  {"id":"nashville","name":"Nashville","x":774,"y":383},
  {"id":"atlanta","name":"Atlanta","x":839,"y":437},
  {"id":"toronto","name":"Toronto","x":811,"y":147},
  {"id":"montreal","name":"Montréal","x":886,"y":60},
  {"id":"boston","name":"Boston","x":967,"y":109},
  {"id":"newyork","name":"New York","x":930,"y":190},
  {"id":"pittsburgh","name":"Pittsburgh","x":835,"y":250},
  {"id":"washington","name":"Washington","x":953,"y":288},
  {"id":"raleigh","name":"Raleigh","x":883,"y":357},
  {"id":"charleston","name":"Charleston","x":930,"y":426},
  {"id":"miami","name":"Miami","x":949,"y":592},
];

export const LANES: readonly Lane[] = [
  {"id":"vancouver-calgary","from":"vancouver","to":"calgary","length":3,"cargo":null},
  {"id":"vancouver-seattle","from":"vancouver","to":"seattle","length":1,"cargo":null,"side":-1},
  {"id":"vancouver-seattle-2","from":"vancouver","to":"seattle","length":1,"cargo":null,"side":1},
  {"id":"seattle-calgary","from":"seattle","to":"calgary","length":4,"cargo":null},
  {"id":"seattle-helena","from":"seattle","to":"helena","length":6,"cargo":"amber"},
  {"id":"seattle-portland","from":"seattle","to":"portland","length":1,"cargo":null,"side":-1},
  {"id":"seattle-portland-2","from":"seattle","to":"portland","length":1,"cargo":null,"side":1},
  {"id":"portland-saltlake","from":"portland","to":"saltlake","length":6,"cargo":"azure"},
  {"id":"portland-sanfrancisco","from":"portland","to":"sanfrancisco","length":5,"cargo":"kelp","side":-1},
  {"id":"portland-sanfrancisco-2","from":"portland","to":"sanfrancisco","length":5,"cargo":"plum","side":1},
  {"id":"sanfrancisco-saltlake","from":"sanfrancisco","to":"saltlake","length":5,"cargo":"copper","side":-1},
  {"id":"sanfrancisco-saltlake-2","from":"sanfrancisco","to":"saltlake","length":5,"cargo":"pearl","side":1},
  {"id":"sanfrancisco-losangeles","from":"sanfrancisco","to":"losangeles","length":3,"cargo":"amber","side":-1},
  {"id":"sanfrancisco-losangeles-2","from":"sanfrancisco","to":"losangeles","length":3,"cargo":"plum","side":1},
  {"id":"losangeles-lasvegas","from":"losangeles","to":"lasvegas","length":2,"cargo":null},
  {"id":"losangeles-phoenix","from":"losangeles","to":"phoenix","length":3,"cargo":null},
  {"id":"losangeles-elpaso","from":"losangeles","to":"elpaso","length":6,"cargo":"jet"},
  {"id":"lasvegas-saltlake","from":"lasvegas","to":"saltlake","length":3,"cargo":"copper"},
  {"id":"saltlake-helena","from":"saltlake","to":"helena","length":3,"cargo":"plum"},
  {"id":"saltlake-denver","from":"saltlake","to":"denver","length":3,"cargo":"coral","side":-1},
  {"id":"saltlake-denver-2","from":"saltlake","to":"denver","length":3,"cargo":"amber","side":1},
  {"id":"calgary-winnipeg","from":"calgary","to":"winnipeg","length":6,"cargo":"pearl"},
  {"id":"calgary-helena","from":"calgary","to":"helena","length":4,"cargo":null},
  {"id":"helena-winnipeg","from":"helena","to":"winnipeg","length":4,"cargo":"azure"},
  {"id":"helena-duluth","from":"helena","to":"duluth","length":6,"cargo":"copper"},
  {"id":"helena-omaha","from":"helena","to":"omaha","length":5,"cargo":"coral"},
  {"id":"helena-denver","from":"helena","to":"denver","length":4,"cargo":"kelp"},
  {"id":"denver-omaha","from":"denver","to":"omaha","length":4,"cargo":"plum"},
  {"id":"denver-kansascity","from":"denver","to":"kansascity","length":4,"cargo":"jet","side":-1},
  {"id":"denver-kansascity-2","from":"denver","to":"kansascity","length":4,"cargo":"copper","side":1},
  {"id":"denver-oklahoma","from":"denver","to":"oklahoma","length":4,"cargo":"coral"},
  {"id":"denver-santafe","from":"denver","to":"santafe","length":2,"cargo":null},
  {"id":"denver-phoenix","from":"denver","to":"phoenix","length":5,"cargo":"pearl"},
  {"id":"phoenix-santafe","from":"phoenix","to":"santafe","length":3,"cargo":null},
  {"id":"phoenix-elpaso","from":"phoenix","to":"elpaso","length":3,"cargo":null},
  {"id":"santafe-elpaso","from":"santafe","to":"elpaso","length":2,"cargo":null},
  {"id":"santafe-oklahoma","from":"santafe","to":"oklahoma","length":3,"cargo":"azure"},
  {"id":"elpaso-oklahoma","from":"elpaso","to":"oklahoma","length":5,"cargo":"amber"},
  {"id":"elpaso-dallas","from":"elpaso","to":"dallas","length":4,"cargo":"coral"},
  {"id":"elpaso-houston","from":"elpaso","to":"houston","length":6,"cargo":"kelp"},
  {"id":"winnipeg-sault","from":"winnipeg","to":"sault","length":6,"cargo":null},
  {"id":"winnipeg-duluth","from":"winnipeg","to":"duluth","length":4,"cargo":"jet"},
  {"id":"duluth-sault","from":"duluth","to":"sault","length":3,"cargo":null},
  {"id":"duluth-toronto","from":"duluth","to":"toronto","length":6,"cargo":"plum"},
  {"id":"duluth-chicago","from":"duluth","to":"chicago","length":3,"cargo":"coral"},
  {"id":"duluth-omaha","from":"duluth","to":"omaha","length":2,"cargo":null,"side":-1},
  {"id":"duluth-omaha-2","from":"duluth","to":"omaha","length":2,"cargo":null,"side":1},
  {"id":"omaha-chicago","from":"omaha","to":"chicago","length":4,"cargo":"azure"},
  {"id":"omaha-kansascity","from":"omaha","to":"kansascity","length":1,"cargo":null,"side":-1},
  {"id":"omaha-kansascity-2","from":"omaha","to":"kansascity","length":1,"cargo":null,"side":1},
  {"id":"kansascity-saintlouis","from":"kansascity","to":"saintlouis","length":2,"cargo":"azure","side":-1},
  {"id":"kansascity-saintlouis-2","from":"kansascity","to":"saintlouis","length":2,"cargo":"plum","side":1},
  {"id":"kansascity-oklahoma","from":"kansascity","to":"oklahoma","length":2,"cargo":null,"side":-1},
  {"id":"kansascity-oklahoma-2","from":"kansascity","to":"oklahoma","length":2,"cargo":null,"side":1},
  {"id":"oklahoma-littlerock","from":"oklahoma","to":"littlerock","length":2,"cargo":null},
  {"id":"oklahoma-dallas","from":"oklahoma","to":"dallas","length":2,"cargo":null,"side":-1},
  {"id":"oklahoma-dallas-2","from":"oklahoma","to":"dallas","length":2,"cargo":null,"side":1},
  {"id":"dallas-littlerock","from":"dallas","to":"littlerock","length":2,"cargo":null},
  {"id":"dallas-houston","from":"dallas","to":"houston","length":1,"cargo":null,"side":-1},
  {"id":"dallas-houston-2","from":"dallas","to":"houston","length":1,"cargo":null,"side":1},
  {"id":"houston-neworleans","from":"houston","to":"neworleans","length":2,"cargo":null},
  {"id":"littlerock-neworleans","from":"littlerock","to":"neworleans","length":3,"cargo":"kelp"},
  {"id":"littlerock-nashville","from":"littlerock","to":"nashville","length":3,"cargo":"pearl"},
  {"id":"littlerock-saintlouis","from":"littlerock","to":"saintlouis","length":2,"cargo":null},
  {"id":"saintlouis-chicago","from":"saintlouis","to":"chicago","length":2,"cargo":"kelp","side":-1},
  {"id":"saintlouis-chicago-2","from":"saintlouis","to":"chicago","length":2,"cargo":"pearl","side":1},
  {"id":"saintlouis-nashville","from":"saintlouis","to":"nashville","length":2,"cargo":null},
  {"id":"saintlouis-pittsburgh","from":"saintlouis","to":"pittsburgh","length":5,"cargo":"kelp"},
  {"id":"chicago-toronto","from":"chicago","to":"toronto","length":4,"cargo":"pearl"},
  {"id":"chicago-pittsburgh","from":"chicago","to":"pittsburgh","length":3,"cargo":"copper","side":-1},
  {"id":"chicago-pittsburgh-2","from":"chicago","to":"pittsburgh","length":3,"cargo":"jet","side":1},
  {"id":"sault-toronto","from":"sault","to":"toronto","length":2,"cargo":null},
  {"id":"sault-montreal","from":"sault","to":"montreal","length":5,"cargo":"jet"},
  {"id":"toronto-montreal","from":"toronto","to":"montreal","length":3,"cargo":null},
  {"id":"toronto-pittsburgh","from":"toronto","to":"pittsburgh","length":2,"cargo":null},
  {"id":"montreal-boston","from":"montreal","to":"boston","length":2,"cargo":null,"side":-1},
  {"id":"montreal-boston-2","from":"montreal","to":"boston","length":2,"cargo":null,"side":1},
  {"id":"montreal-newyork","from":"montreal","to":"newyork","length":3,"cargo":"azure"},
  {"id":"boston-newyork","from":"boston","to":"newyork","length":2,"cargo":"amber","side":-1},
  {"id":"boston-newyork-2","from":"boston","to":"newyork","length":2,"cargo":"coral","side":1},
  {"id":"newyork-pittsburgh","from":"newyork","to":"pittsburgh","length":2,"cargo":"pearl","side":-1},
  {"id":"newyork-pittsburgh-2","from":"newyork","to":"pittsburgh","length":2,"cargo":"kelp","side":1},
  {"id":"newyork-washington","from":"newyork","to":"washington","length":2,"cargo":"copper","side":-1},
  {"id":"newyork-washington-2","from":"newyork","to":"washington","length":2,"cargo":"jet","side":1},
  {"id":"pittsburgh-washington","from":"pittsburgh","to":"washington","length":2,"cargo":null},
  {"id":"pittsburgh-raleigh","from":"pittsburgh","to":"raleigh","length":2,"cargo":null},
  {"id":"pittsburgh-nashville","from":"pittsburgh","to":"nashville","length":4,"cargo":"amber"},
  {"id":"washington-raleigh","from":"washington","to":"raleigh","length":2,"cargo":null,"side":-1},
  {"id":"washington-raleigh-2","from":"washington","to":"raleigh","length":2,"cargo":null,"side":1},
  {"id":"raleigh-nashville","from":"raleigh","to":"nashville","length":3,"cargo":"jet"},
  {"id":"raleigh-atlanta","from":"raleigh","to":"atlanta","length":2,"cargo":null,"side":-1},
  {"id":"raleigh-atlanta-2","from":"raleigh","to":"atlanta","length":2,"cargo":null,"side":1},
  {"id":"raleigh-charleston","from":"raleigh","to":"charleston","length":2,"cargo":null},
  {"id":"nashville-atlanta","from":"nashville","to":"atlanta","length":1,"cargo":null},
  {"id":"atlanta-charleston","from":"atlanta","to":"charleston","length":2,"cargo":null},
  {"id":"atlanta-neworleans","from":"atlanta","to":"neworleans","length":4,"cargo":"amber","side":-1},
  {"id":"atlanta-neworleans-2","from":"atlanta","to":"neworleans","length":4,"cargo":"copper","side":1},
  {"id":"atlanta-miami","from":"atlanta","to":"miami","length":5,"cargo":"azure"},
  {"id":"charleston-miami","from":"charleston","to":"miami","length":4,"cargo":"plum"},
  {"id":"neworleans-miami","from":"neworleans","to":"miami","length":6,"cargo":"coral"},
];

/** The values are the printed ones; a few are a little more than the shortest route. */
export const COMMISSIONS: readonly Commission[] = [
  {"id":"denver>elpaso","from":"denver","to":"elpaso","value":4},
  {"id":"kansascity>houston","from":"kansascity","to":"houston","value":5},
  {"id":"newyork>atlanta","from":"newyork","to":"atlanta","value":6},
  {"id":"chicago>neworleans","from":"chicago","to":"neworleans","value":7},
  {"id":"calgary>saltlake","from":"calgary","to":"saltlake","value":7},
  {"id":"helena>losangeles","from":"helena","to":"losangeles","value":8},
  {"id":"duluth>houston","from":"duluth","to":"houston","value":8},
  {"id":"sault>nashville","from":"sault","to":"nashville","value":8},
  {"id":"montreal>atlanta","from":"montreal","to":"atlanta","value":9},
  {"id":"sault>oklahoma","from":"sault","to":"oklahoma","value":9},
  {"id":"seattle>losangeles","from":"seattle","to":"losangeles","value":9},
  {"id":"chicago>santafe","from":"chicago","to":"santafe","value":9},
  {"id":"duluth>elpaso","from":"duluth","to":"elpaso","value":10},
  {"id":"toronto>miami","from":"toronto","to":"miami","value":10},
  {"id":"portland>phoenix","from":"portland","to":"phoenix","value":11},
  {"id":"dallas>newyork","from":"dallas","to":"newyork","value":11},
  {"id":"denver>pittsburgh","from":"denver","to":"pittsburgh","value":11},
  {"id":"winnipeg>littlerock","from":"winnipeg","to":"littlerock","value":11},
  {"id":"winnipeg>houston","from":"winnipeg","to":"houston","value":12},
  {"id":"boston>miami","from":"boston","to":"miami","value":12},
  {"id":"vancouver>santafe","from":"vancouver","to":"santafe","value":13},
  {"id":"calgary>phoenix","from":"calgary","to":"phoenix","value":13},
  {"id":"montreal>neworleans","from":"montreal","to":"neworleans","value":13},
  {"id":"losangeles>chicago","from":"losangeles","to":"chicago","value":16},
  {"id":"sanfrancisco>atlanta","from":"sanfrancisco","to":"atlanta","value":17},
  {"id":"portland>nashville","from":"portland","to":"nashville","value":17},
  {"id":"vancouver>montreal","from":"vancouver","to":"montreal","value":20},
  {"id":"losangeles>miami","from":"losangeles","to":"miami","value":20},
  {"id":"losangeles>newyork","from":"losangeles","to":"newyork","value":21},
  {"id":"seattle>newyork","from":"seattle","to":"newyork","value":22},
];

/** The original US board. */
export const CHART: Chart = { islands: ISLANDS, lanes: LANES, commissions: COMMISSIONS };
