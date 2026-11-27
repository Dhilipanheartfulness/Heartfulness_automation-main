# Heartfulness no-en regression suite (Norway (English))

Site: https://heartfulness.org/no-en/ - scaffolded from the `in-en` suite by `npm run hfn:new-locale -- no-en`.

## Finish the suite
1. `helpers/hfn.js`: set the menu labels (`L`) and form messages (`MSG`) shown on this site.
2. Run it: `npx playwright test tests/Heartfulness.org/no-en --project=chromium --workers=4`
3. For every failing scenario, open the page and adapt the text / link / heading the scenario expects.
   - A page or feature this site does not have: remove the scenario.
   - A real site bug: keep the scenario and mark it `H.knownDefect(test, 'DEF-NOEN-<n>', '<what is wrong>')`.
4. Set `status: 'automated'` for `no-en` in `tests/Heartfulness.org/locales.js`.
5. Scenario / issue Excel files go in `docs/Heartfulness.org/no-en/`, run data in `data/Heartfulness.org/no-en/`.
