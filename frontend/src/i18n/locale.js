// The language the app is currently shown in, readable outside React (date
// helpers, formatters). PreferencesProvider keeps it in step with the
// person's saved choice before any page renders.
// Telugu and Hindi use the 24-hour clock (14:30) so no English AM/PM appears.
const LOCALES = { en: 'en-IN', te: 'te-IN-u-hc-h23', hi: 'hi-IN-u-hc-h23' }

let current = 'en'

export function setAppLanguage(language) {
  current = LOCALES[language] ? language : 'en'
}

/** BCP 47 locale for dates and times, e.g. 'te-IN'. */
export function appLocale() {
  return LOCALES[current]
}

export function appLanguage() {
  return current
}
