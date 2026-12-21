// Every Telugu and Hindi phrase, merged into one table.
// Loaded only when someone picks Telugu or Hindi.
import places from './places.js'
import jobs from './jobs.js'
import catalog from './catalog.js'
import trades from './trades.js'
import server from './server.js'
import publicPages from './public.js'
import admin from './admin.js'
import market from './app-market.js'
import site from './app-site.js'
import home from './app-home.js'
import common from './common.js'

// Later tables win when the same English appears twice.
export default {
  ...places,
  ...jobs,
  ...catalog,
  ...trades,
  ...server,
  ...publicPages,
  ...admin,
  ...market,
  ...site,
  ...home,
  ...common,
}
