const env = typeof __ENV__ !== 'undefined' ? __ENV__ : {};

const parsedThreshold = Number.parseInt(env.PASS_THRESHOLD || '1500', 10);

export const config = {
  GOOGLE_APP_SCRIPT_URL: env.GOOGLE_APP_SCRIPT_URL || '',
  PASS_THRESHOLD: Number.isFinite(parsedThreshold) && parsedThreshold > 0 ? parsedThreshold : 1500,
  BOARD_COLS: 10,
  BOARD_ROWS: 20,
  BUFFER_ROWS: 2,
};

export default config;
