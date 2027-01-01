// The building files touch the page here and there as they load. Beside the page there is none: a stand-in, and paths that start from the page's own address
const none = () => null, W = self
W.document = { createElement: () => ({ getContext: none, style: {} }), querySelector: none, body: { classList: { contains: () => false } }, documentElement: {} }
W.window = W; W.matchMedia = () => ({ matches: false, addEventListener() { } }); W.Worker = class { postMessage() { } }; W.Image = class { }
const base = new Promise(r => W.addEventListener('message', function f(e) { if (e.data.base) { W.removeEventListener('message', f); r(e.data.base) } })), get = W.fetch.bind(W)
W.fetch = async (u, o) => get(typeof u === 'string' && u.startsWith('./') ? new URL(u, await base) : u, o)
