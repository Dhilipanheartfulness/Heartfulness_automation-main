# Heartfulness ru regression suite (Russia)

Site: https://heartfulness.org/ru/ - scaffolded from the `si` suite by `npm run hfn:new-locale -- ru`.

## Finish the suite
1. `helpers/hfn.js`: set the menu labels (`L`) and form messages (`MSG`) shown on this site.
2. Run it: `npx playwright test tests/Heartfulness.org/ru --project=chromium --workers=4`
3. For every failing scenario, open the page and adapt the text / link / heading the scenario expects.
   - A page or feature this site does not have: remove the scenario.
   - A real site bug: keep the scenario and mark it `H.knownDefect(test, 'DEF-RU-<n>', '<what is wrong>')`.
4. Set `status: 'automated'` for `ru` in `tests/Heartfulness.org/locales.js`.
5. Scenario / issue Excel files go in `docs/Heartfulness.org/ru/`, run data in `data/Heartfulness.org/ru/`.
