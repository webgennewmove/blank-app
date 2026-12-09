// Room registry: each leisure-centre room has its own module with api() for POST /r/<key>/* and view() for /api/state.rooms.<key>.
import * as bar from './room-bar.js';
import * as spa from './room-spa.js';
import * as gym from './room-gym.js';
const ROOMS = { bar, spa, gym };
export async function roomsApi(path, body, ctx) { const k = path.split('/')[2], R = ROOMS[k]; return R ? R.api(path, body, ctx) : null; }
export function roomsView(pair, side, day) { const out = {}; for (const [k, R] of Object.entries(ROOMS)) { try { const v = R.view(pair, side, day); if (v != null) out[k] = v; } catch (e) { console.error('room view', k, e && e.stack); } } return out; }
