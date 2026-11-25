// Pings IndexNow with every published public URL. Run after a production deploy, once the key
// file is live at https://www.maziwasmart.co.ke/<key>.txt:
//   npm run indexnow             submit
//   npm run indexnow -- --dry-run  print what would be sent, send nothing
import { indexNowPayload, INDEXNOW_ENDPOINT, submitIndexNow } from '../src/site/indexNow.js';

const payload = indexNowPayload();

if (process.argv.includes('--dry-run')) {
  console.log(`POST ${INDEXNOW_ENDPOINT}`);
  console.log(JSON.stringify(payload, null, 2));
} else {
  try {
    const { status, submitted } = await submitIndexNow({ payload });
    console.log(`IndexNow accepted ${submitted} URL(s) (HTTP ${status}).`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
