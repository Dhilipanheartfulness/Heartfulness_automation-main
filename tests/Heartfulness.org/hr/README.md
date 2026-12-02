# Heartfulness hr regression suite (Croatia)

Site: https://heartfulness.org/hr/ - scaffolded from the `no-no` suite by `npm run hfn:new-locale -- hr`.

## Finish the suite
1. `helpers/hfn.js`: set the menu labels (`L`) and form messages (`MSG`) shown on this site.
2. Run it: `npx playwright test tests/Heartfulness.org/hr --project=chromium --workers=4`
3. For every failing scenario, open the page and adapt the text / link / heading the scenario expects.
   - A page or feature this site does not have: remove the scenario.
   - A real site bug: keep the scenario and mark it `H.knownDefect(test, 'DEF-HR-<n>', '<what is wrong>')`.
4. Set `status: 'automated'` for `hr` in `tests/Heartfulness.org/locales.js`.
5. Scenario / issue Excel files go in `docs/Heartfulness.org/hr/`, run data in `data/Heartfulness.org/hr/`.
