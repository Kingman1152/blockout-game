// Central configuration. The Supabase anon key is public by design (safe in client code).
export const SUPABASE = {
  URL: "https://ojgqqaiifbogpyuqlfvx.supabase.co",
  ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9qZ3FxYWlpZmJvZ3B5dXFsZnZ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NDgzODMsImV4cCI6MjExMzIyNDM4M30.VrKlanXWjS8jh1cS7TkL11nwmJVAvBhNCG7PPCfl7ys"
};

export const GAME = {
  HALF: 50,          // arena half-size
  R: 0.4,            // player radius
  H: 1.8,            // player height
  EYE: 1.6,
  GRAVITY: 24,
  JUMP: 8.6,
  MATCH_TIME: 180,   // offline match length (seconds)
  MAP_SEED: 1337,    // same seed = identical map for every online player
  NET_INTERVAL: 0.08,// seconds between state broadcasts
  NET_STALE_MS: 6000,// drop remote players silent for this long
  NET_EPS: 60,       // realtime events per second cap
  PICKUP_RESPAWN: 20 // seconds until a weapon pickup reappears
};

export const STORAGE_KEY = "blockout_cfg";

export const DEFAULT_SETTINGS = {
  sens: 1, fov: 90, bots: 6, diff: 1, vol: 60, cls: "triggerman",
  online: true, name: "", room: "", map: "blockout", mode: "ffa", quality: "high"
};
