/* Adds canonical, og:url and JSON-LD (WebApplication) to a built GST page. Idempotent: replaces its own block between
   <!--hd:start--> and <!--hd:end-->. If the page already has a canonical link or JSON-LD from elsewhere, that part is skipped.
   Usage: require('./gst_head_install.js')(pathToIndexHtml) or node tools/gst_head_install.js (all pages under calculators/ (GST pages)) */
const fs = require('fs'), path = require('path');
const BASE = 'https://elecmetric.com/calculators/';
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
function install(file) {
  let h = fs.readFileSync(file, 'utf8');
  h = h.replace(/<!--hd:start-->[\s\S]*?<!--hd:end-->/g, '');
  const dir = path.basename(path.dirname(file)), url = BASE + dir + '/';
  const t = /<title>([\s\S]*?)<\/title>/.exec(h), d = /<meta name="description" content="([^"]*)"/.exec(h);
  if (!t || !d || h.indexOf('</head>') < 0) throw new Error('page head not found in ' + file);
  let add = '';
  if (!/rel="canonical"/.test(h)) add += '<link rel="canonical" href="' + url + '">';
  if (!/property="og:url"/.test(h)) add += '<meta property="og:url" content="' + url + '">';
  if (!/application\/ld\+json/.test(h)) {
    const name = unesc(t[1]).split(' | ')[0];
    add += '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: name, url: url, applicationCategory: 'FinanceApplication', operatingSystem: 'Any (web browser)', description: unesc(d[1]), inLanguage: 'en-IN', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } }).replace(/</g, '\\u003c') + '</script>';
  }
  if (add) { const blk = '<!--hd:start-->' + add + '<!--hd:end-->', i = h.indexOf('<style'), j = h.indexOf('</head>'); /* before the first style block, so the report installer (which appends before </head>) never moves it */ const at = i >= 0 && i < j ? i : j; h = h.slice(0, at) + blk + h.slice(at); }
  fs.writeFileSync(file, h); console.log('head tags installed in ' + path.relative(path.join(__dirname, '..'), file));
}
module.exports = install;
if (require.main === module) {
  const g = path.join(__dirname, '..', 'calculators');
  ['gst-calculator-india', 'gst-inclusive-exclusive-calculator', 'cgst-sgst-calculator', 'reverse-gst-calculator', 'gst-invoice-calculator', 'gst-discount-calculator', 'hsn-sac-code-finder'].filter((n) => fs.existsSync(path.join(g, n, 'index.html'))).forEach((n) => install(path.join(g, n, 'index.html')));
}
