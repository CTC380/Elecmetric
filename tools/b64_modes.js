/* Shared mode strip for the Elecmetric Base64 Encode / Decode toolkit (Modes 01 to 09). b64m('text') returns the HTML with that mode marked current.
   Only built modes are links; modes still to build are plain text, so no dead link can fail the deploy guard. When you add a mode, set its last flag to true. */
const LIST = [['text', 'base64-encode-decode', '01', 'Text Encode / Decode', true], ['url', 'base64-url-encoder', '02', 'Base64URL', true], ['file', 'base64-file-converter', '03', 'File to Base64', true], ['image', 'image-to-base64', '04', 'Image to Base64', true], ['dataurl', 'data-url-generator', '05', 'Data URL Generator', true], ['size', 'base64-size-calculator', '06', 'Size Calculator', true], ['valid', 'base64-validator', '07', 'Validator & Decoder', true], ['batch', 'base64-batch-converter', '08', 'Batch Converter', true], ['inspect', 'base64-inspector', '09', 'Binary & Text Inspector', true]];
const amp = (t) => t.replace(/&/g, '&amp;');
module.exports = function (cur) {
  return '<nav class="fmodes" aria-label="Base64 toolkit modes"><span class="ns-l">Base64 Toolkit</span>' + LIST.map((m) => m[4]
    ? '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>Mode ' + m[2] + ' · ' + amp(m[3]) + '</a>'
    : '<span class="chip soon" aria-disabled="true">Mode ' + m[2] + ' · ' + amp(m[3]) + ' (coming)</span>').join('') + '</nav>';
};
module.exports.LIST = LIST;
