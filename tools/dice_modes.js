/* Shared mode strip for the Elecmetric Dice Roller & Probability platform (Modes 01 to 08).
   dm('roller') returns the HTML with that mode marked current. Only built modes are links; modes still to build are plain text,
   so no dead link can fail the deploy guard. When you add a mode, set its last flag to true (and rebuild the pages that show the strip). */
const LIST = [
  ['roller', 'dice-roller', '01', 'Dice Roller', true],
  ['poly', 'polyhedral-dice-roller', '02', 'Polyhedral Dice', true],
  ['rpg', 'dice-notation-calculator', '03', 'RPG Dice Calculator', true],
  ['prob', 'dice-probability-calculator', '04', 'Dice Probability', true],
  ['sim', 'dice-simulator', '05', 'Simulation &amp; Statistics', true],
  ['comb', 'dice-combination-calculator', '06', 'Keep / Drop Dice', true],
  ['hist', 'dice-roll-history', '07', 'Roll History', true],
  ['rand', 'random-decision-tools', '08', 'Random Decision Tools', true]
];
module.exports = function (cur) {
  return '<nav class="fmodes noprint" aria-label="Dice roller modes"><span class="ns-l">Dice &amp; Probability</span>' + LIST.map((m) => m[4]
    ? '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>' + m[2] + ' ' + m[3] + '</a>'
    : '<span class="chip soon" aria-disabled="true">' + m[2] + ' ' + m[3] + ' (coming)</span>').join('') + '</nav>';
};
module.exports.LIST = LIST;
module.exports.css = '.fmodes .chip.soon{opacity:.6;cursor:default}';
