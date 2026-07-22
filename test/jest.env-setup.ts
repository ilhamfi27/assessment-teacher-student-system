import { config } from 'dotenv'

// Every `yarn test*` variant (unit and e2e) runs against .env.test, never
// against dev's .env — keeps test runs isolated from local dev data.
config({ path: '.env.test', override: true })
