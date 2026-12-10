// HIS Thumkunta | 02 Home. Scenarios shared with the other campus site: tests/Heartfulness.org/_shared/his_campus.js.
const C = require('./catalogue');
const test = require('../Heartfulness.org/_shared/flow').createFlow('HIS Thumkunta | 02 Home');
test.use({ actionTimeout: 15000 });

require('../Heartfulness.org/_shared/his_campus').home(test, C);

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
