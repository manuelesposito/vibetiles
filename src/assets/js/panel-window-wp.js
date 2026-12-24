/*
 * THE NEW WINDOW'S HOST ON WORDPRESS (2026-09-27): the one file that tells the
 * site-independent window (panel-window.js) where it is. It reads what window.php
 * printed (the owner's choice, the route, the nonce, the words, the sections and
 * the settings from plugin/settings.json), saves the choice through
 * architrave/v1/window, and opens today's window on the page that holds a section
 * the new one has not built yet.
 *
 * THE STYLE (build plan step 7, from the Colour section on): `style` below is the
 * window's only way to read and change the look. It speaks the list's saved names
 * (soft, markercolour, colours.<side>.paper…) and hands every change to the engine
 * today's window uses (window.ArchitraveStyles), so a change made in the new window
 * is the same change, kept the same way, with the same Undo, as one made in today's.
 */
(function () {
	'use strict';
	var W = window.liveDesignWindow, B = window.LiveDesignWindowBoot;
	if (!W || !B || !window.LiveDesignWindow) return;

	/* Today's window: the page (its `level`) each section lives on. */
	var LEVEL = { colour: 4, type: 8, layout: 14, 'corners-and-lines': 15, pictures: 16 };
	var styles = W.url.replace(/\/window(\?|$)/, '/site-styles$1');
	var root = document.documentElement;
	var PALETTE = '[data-quire-modes="palette"] ';
	var versionsHeld = null; /* the site's kept versions, fetched when the Versions page opens */
	/* Where each well's colour stands on the page while the style has none of its own (the seven colours, 2026-10-03). */
	var TOKEN = { background: '--surface-base', text: '--text-primary', accent: '--accent', background2: '--surface-canvas', card: '--surface-subtle', mutedText: '--text-muted', button: '--accent', highlight: '--marker' };
	var ROLE_WELLS = ['title', 'headings', 'body', 'quote', 'meta', 'interface', 'code'];
	ROLE_WELLS.forEach(function (r) { TOKEN[r] = '--text-primary'; });
	var OWN_BESIDE_PRESET = ['button', 'highlight', 'mutedText'].concat(ROLE_WELLS); /* the button's, the pen's, soft text's and the roles' own colours sit beside a preset */
	var ORIGINAL = { light: ['#ffffff', '#232323', '#7444b4'], dark: ['#373737', '#dfdfdf', '#b88efc'] }; /* Original's paper, text and accent, as measured (2026-10-03) */
	/* ORIGINAL AS ITS PICTURES SHOW IT (2026-12-23): Architrave's paper and text as the page paints them today; it names no accent,
	   so its accent is the text (accentRests in presets.js). The tile drew the design system's swatch, grey with a purple line, and
	   the colour list's Original the values above. Those stay for what the window writes; a guest theme keeps them for its pictures. */
	var ORIGINAL_NOW = { light: ['#ffffff', '#1f1e1d', '#1f1e1d'], dark: ['#383735', '#dbdad6', '#dbdad6'] };
	function originalShown(sd) { return (window.architravePanelGuest ? ORIGINAL : ORIGINAL_NOW)[sd]; }
	var PUBLIC = { paper: 'background', ink: 'text', ground: 'background2', lift: 'card', marker: 'highlight', muted: 'mutedText' }; /* the engine's names, as the seven */
	/* THE SETTINGS WITH A READ AND A WRITE OF THEIR OWN in the engine (the rest are switches, levels or PICKS) */
	var PICK = { markercolour: ['markerColour', 'setMarkerColour'], button: ['buttonColour', 'setButtonColour'], fadeedges: ['fadeEdges', 'setFadeEdges'], linestyle: ['lineStyle', 'setLineStyle'], corners: ['corners', 'setCorners'], pictures: ['picturesNow', 'setPictures'], framepattern: ['framePattern', 'setFramePattern'] };
	function ask(method, url, body) {
		return fetch(url, { method: method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': W.nonce }, body: body ? JSON.stringify(body) : undefined })
			.then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
	}
	function notYet() { return Promise.reject(new Error('The new window does not save styles yet.')); }
	function today() { return window.ArchitraveReadingPanel && window.ArchitraveReadingPanel.openAt ? window.ArchitraveReadingPanel : null; }
	function S() { return window.ArchitraveStyles || null; }
	function Modes() { return window.QuireModes || null; }

	/* A press on the theme's own hidden control, marked as ours (today's window does the same). */
	function press(selector) { var el = document.querySelector(selector); if (el) el.click(); }
	var hexCanvas = null;
	function cssHex(token, el, under) {
		try {
			var v = getComputedStyle(el || root).getPropertyValue(token).trim(); if (!v) return '';
			if (!hexCanvas) hexCanvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
			hexCanvas.clearRect(0, 0, 1, 1);
			if (under) { hexCanvas.fillStyle = under; hexCanvas.fillRect(0, 0, 1, 1); } /* a see-through colour (Original's soft text is its text at half) is read as it stands on the paper */
			hexCanvas.fillStyle = '#000'; hexCanvas.fillStyle = v; hexCanvas.fillRect(0, 0, 1, 1);
			var d = hexCanvas.getImageData(0, 0, 1, 1).data;
			return '#' + [d[0], d[1], d[2]].map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
		} catch (e) { return ''; }
	}
	function lum(hex) {
		var c = String(hex || '').replace('#', '');
		if (c.length !== 6) return 0.5;
		var v = [0, 2, 4].map(function (i) { var x = parseInt(c.substr(i, 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
		return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
	}
	/* WHO CHOSE THE TEXT (2026-12-16): per style and side, the text picked by hand, and the text written with a background with the
	   one it stood in for. Kept in this browser, so a reload or an Undo does not turn the one into the other (Codex). */
	var WRITTEN = [ORIGINAL.light[1], ORIGINAL.dark[1], '#1f1e1d', '#000000', '#ffffff']; /* the texts a background brings with it */
	var WHO = 'architrave-text-chosen', byHand = {}, partner = {};
	try { var who0 = JSON.parse(localStorage.getItem(WHO) || '{}') || {}; byHand = who0.hand || {}; partner = who0.auto || {}; } catch (e) { /* nothing kept */ }
	function whoKeep() { try { localStorage.setItem(WHO, JSON.stringify({ hand: byHand, auto: partner })); } catch (e) { /* private mode */ } }
	function isHex(v) { return /^#[0-9a-f]{6}$/i.test(v || ''); }

	function side() { var m = String(root.getAttribute('data-theme') || (Modes() ? Modes().default : 'neutral-light')); return m.split('-')[1] === 'dark' ? 'dark' : 'light'; }
	function palette() { return String(root.getAttribute('data-theme') || (Modes() ? Modes().default : 'neutral-light')).split('-')[0]; }
	function currentStyle() { var s = S(); if (!s) return null; var id = s.current(); return s.list.filter(function (x) { return x.id === id; })[0] || null; }
	/* the tile of the colours the style came with: its preset, or its pair (never the tweaks since) */
	function ownColours() { var s = S(), c = (s && s.colours ? s.colours()[side()] : null) || {}, out = {}; Object.keys(c).forEach(function (k) { out[PUBLIC[k] || k] = c[k]; }); return out; }
	/* A mode's three for its picture: the paper, the ink carried almost to the paper's opposite, the tint it was drawn with. */
	function modeTriple(id, sd) {
		var m = ((Modes() && Modes().modes) || []).filter(function (x) { return x.palette === id && x.side === sd; })[0] || {};
		var paper = m.swatch || (sd === 'dark' ? '#222222' : '#eeeeee');
		var ink = 'color-mix(in oklab, ' + paper + ', ' + (lum(paper) > 0.45 ? '#000000' : '#ffffff') + ' 86%)';
		return { paper: paper, ink: ink, accent: m.swatchInk || ink };
	}

	var style = {
		/* The owner's view, not the style: which side the page shows (the reader's own choice). */
		view: function () { var b = document.querySelector(PALETTE + '[data-side][aria-pressed="true"]'); return b ? b.getAttribute('data-side') : 'auto'; },
		showSide: function (v) { if (window.architraveShowSide) window.architraveShowSide(v); }, /* what readers will see, looked at in this tab (the theme's color-mode.js) */
		setView: function (v) { press(PALETTE + '[data-side="' + v + '"]'); },
		side: side,
		name: function () { var c = currentStyle(); return c ? c.label : ''; },
		/* The theme's own look is never changed; a copy of it is (as today's Customise does). */
		editable: function () { var c = currentStyle(); return !!c && !c.host; },
		makeCopy: function () {
			var s = S(), c = currentStyle(); if (!s || !c || !s.duplicate) return false;
			var id = s.duplicate(c.id); if (id) press('[data-architrave-presets] [data-preset="' + id + '"]');
			return !!id;
		},

		/* THE SETTINGS OF THE LIST, by their saved names */
		layoutOwn: function (key) { var s = S(); return s && s.layoutOwn ? s.layoutOwn(key) : ''; },
		radiusTheme: function () { var s = S(); return !!(s && s.radiusTheme && s.radiusTheme()); },
		get: function (key) {
			var s = S(); if (!s) return null;
			if (/^effects\./.test(key)) { var fx = key.split('.'); return s.effect ? s.effect(fx[1])[fx[2]] : null; } /* the extras' details, effects.<effect>.<detail> */
			if (s.layouts && s.layouts[key]) return s.layout(key); /* the layout in WordPress's words (2026-10-03) */
			if (PICK[key]) return s[PICK[key][0]]();
			if (s.picks && s.picks[key]) return s.pick(key);
			if (s.levels && s.levels[key]) return s.level(key);
			return !!s.option(key);
		},
		set: function (key, v) {
			var s = S(); if (!s) return;
			if (/^effects\./.test(key)) { var fx = key.split('.'); if (s.setEffect) s.setEffect(fx[1], fx[2], v); }
			else if (s.layouts && s.layouts[key]) s.setLayout(key, v);
			else if (PICK[key]) s[PICK[key][1]](v);
			else if (s.picks && s.picks[key]) s.setPick(key, v);
			else if (s.levels && s.levels[key]) s.setLevel(key, v);
			else s.setOption(key, !!v);
		},
		/* A theme that is not Architrave lays out its own article head and pictures. */
		guest: function () { return !!window.architravePanelGuest; },
		/* WHAT CANNOT REACH ANOTHER THEME'S PAGE, as the plugin lists it for today's window:
		   `gone` is not there at all (the row is left out); `dead` cannot act, always or while
		   the theme's own look is on (the row is greyed with a dead control). On Architrave
		   all three lists are empty. Names: 'role:<id>', 'member:<role>:<id>', 'option:<key>', 'size:<role>'. */
		gone: function (what) { return (window.architravePanelGuestGone || []).indexOf(what) !== -1; },
		dead: function (what) {
			/* a size row of the seven is dead while every engine role it moves is (guest-size.js takes a role off once it finds something to measure) */
			var SIZE_OF = { title: ['head'], headings: ['head'], body: ['read', 'comment'], quote: ['quote'], meta: ['small', 'kicker'], 'meta.category': ['kicker'], 'interface': ['ui'], code: ['code'] }, lim = window.architravePanelGuestLimits || [];
			if (/^size:/.test(what) && SIZE_OF[what.slice(5)]) return SIZE_OF[what.slice(5)].every(function (r) { return lim.indexOf('size:' + r) !== -1; });
			if (lim.indexOf(what) !== -1) return true;
			var s = S();
			return (window.architravePanelGuestHostLimits || []).indexOf(what) !== -1 && !!(s && s.current && s.current() === 'host');
		},

		/* PRESET OR CUSTOM, and the presets as little pages of the side shown */
		custom: function () { var s = S(); return !!(s && s.custom && s.custom()); },
		setCustom: function (on) { var s = S(); if (s && s.setCustom) s.setCustom(!!on, on ? { paper: cssHex(TOKEN.background), ink: cssHex(TOKEN.text), accent: cssHex(TOKEN.accent) } : null); },
		presetSide: function (id, sd) { var s = S(), p = s && s.presets ? s.presets().filter(function (q) { return q.id === id; })[0] : null; return p && p[sd] ? { paper: p[sd].paper, ink: p[sd].ink, accent: p[sd].accent } : null; }, /* one preset's colours on a named side (2026-12-19) */
		presets: function () {
			var s = S(); if (!s) return [];
			var sd = side(), c = currentStyle(), now = s.preset ? s.preset() : '';
			var all = (s.presets ? s.presets() : []).map(function (p) {
				return { id: 'preset:' + p.id, label: p.label, paper: p[sd].paper, ink: p[sd].ink, accent: p[sd].accent, day: p.light.paper, on: now === p.id, fresh: !!p.fresh, group: p.group || '', fixed: !!p.fixed }; /* day: the light paper, which sorts it into its group on either side */
			});
			/* STANDARD FIRST (2026-09-28, the lab's first tile): the theme's own colours, and choosing it lets every colour set by
			   hand go. ALWAYS THERE, NOTHING MOVED (2026-10-05, Manuel: the rows "shouldn't change order"): a style that names a
			   preset no longer pulls that preset to the front under its own name; the list stays as it is and the tick says what is on. */
			if (!c || c.host) return all;
			var mine = ownColours(), hc = c.bare && c.colours && c.colours[sd], O = hc && hc.paper ? [hc.paper, hc.ink || ORIGINAL[sd][1], hc.accent || hc.ink || ORIGINAL[sd][2]] : originalShown(sd); /* a copy of another theme's own look: that theme's three, as measured */
			var bare = !now && !['background', 'text', 'accent'].some(function (k) { return isHex(mine[k]); });
			return [{ id: 'own', label: 'Original', /* the theme's own colours, named as the Original style is (2026-10-06, A6) */ paper: O[0], ink: O[1], accent: O[2], on: bare, group: 'base' }].concat(all);
		},
		choosePreset: function (id) {
			var s = S(); if (!s) return;
			var c = currentStyle();
			if (id === 'own') {
				/* the theme's own three again: the preset let go and the colours set by hand with it */
				if (s.preset && s.preset()) s.setPreset('');
				['light', 'dark'].forEach(function (sd) { ['background', 'text', 'accent', 'background2', 'card', 'mutedText'].forEach(function (k) { s.clearColour(sd, k); }); });
				return;
			}
			var kind = id.split(':')[0], v = id.slice(kind.length + 1);
			if (kind === 'preset') s.setPreset(v);
		},

		/* THE WELLS: the colour on the side shown, and whether it is the style's own */
		colour: function (key) {
			var c = ownColours(); key = PUBLIC[key] || key;
			if (isHex(c[key])) return c[key].toLowerCase();
			if (key === 'highlight') { var h = S() && S().highlight ? S().highlight() : ''; return isHex(h) ? h : '#5e5d59'; } /* none yet: the grey pen, the one the switch turns on (2026-12-10; the yellow before) */
			return cssHex(TOKEN[key] || '--accent', key === 'mutedText' ? document.body : null, key === 'mutedText' ? cssHex('--surface-base') : '') || '#000000'; /* soft text's rung is said on body, and read on the paper */
		},
		own: function (key) { return isHex(ownColours()[PUBLIC[key] || key]); },
		handColour: function (key) { var s = S(); return !!(s && s.handColour && s.handColour(side(), PUBLIC[key] || key)); },
		clearColour: function (key) { var s = S(); if (s && s.clearColour) s.clearColour(side(), PUBLIC[key] || key); }, /* no colour of the style's own: it follows again (Soft text, 2026-12-20) */
		highlight: function () { var s = S(); return s && s.highlight ? s.highlight() : ''; },
		setHighlight: function (hex) { var s = S(); if (s && s.setHighlight) s.setHighlight(hex); },
		groundNudged: function () { var s = S(); return !!(s && s.groundNudged && s.groundNudged(side())); },
		otherGround: function () { var s = S(); return s && s.otherGround ? s.otherGround(side()) : ''; },
		setColour: function (key, hex) {
			var s = S(); if (!s || !isHex(hex)) return;
			var sd = side();
			key = PUBLIC[key] || key;
			/* THE HIGHLIGHTER IS ONE PEN ON BOTH SIDES (0.49.2, Manuel: an own colour set in the editor "doesn't sit in
			   the colour field"): written on the side shown alone, by night, the day kept the yellow the row had put
			   on both, and the row and the page read the day's. As the row's pens do, it goes on both sides. */
			if (key === 'highlight') { if (s.setHighlight) s.setHighlight(hex.toLowerCase()); return; }
			/* The pair is written whole: a paper alone, over the room's ink, would leave the ladder half this style's. */
			if (key === 'background' || key === 'text') {
				var other = key === 'background' ? 'text' : 'background', mine = ownColours()[other], slot = s.current() + '|' + sd, was = partner[slot];
				if (key === 'text') { delete partner[slot]; byHand[slot] = hex.toLowerCase(); whoKeep(); } /* chosen by hand now: it is the owner's and stays */
				/* THE TEXT WRITTEN FOR THE OWNER GOES BACK (2026-12-16): a background dragged through black and on to white left
				   the pale text of the black behind, pale on white. The one this wrote is remembered with the one it stood in
				   for, and each new background asks again, the first one first. */
				var back = other === 'text' && was && isHex(mine) && mine.toLowerCase() === was.to;
				/* after an Undo, a copy or a new visit nothing is remembered: one of the Original's own texts that does not read
				   here was written, not picked (Codex, 2026-12-16) */
				if (!back && other === 'text' && isHex(mine) && mine.toLowerCase() !== byHand[slot] && WRITTEN.indexOf(mine.toLowerCase()) !== -1 && s.contrast && s.contrast(hex.toLowerCase(), mine) < 4.5) { back = true; was = { from: mine, to: mine.toLowerCase() }; }
				var otherHex = back ? was.from : isHex(mine) ? '' : cssHex(TOKEN[other]); /* asked of the page only when it is needed: the question alone costs a whole pass */
				/* THE PARTNER WRITTEN WITH IT MUST READ ON IT (2026-12-14, tools/check-settings-together.mjs: a dark paper chosen
				   by day kept the day's dark ink, 1.0 to 1). Only the colour written for the owner moves, never the one they chose:
				   when the room's own does not read (4.5), the Original's of either side that reads best takes its place. */
				if (isHex(otherHex)) {
					var first = otherHex;
					/* only the text follows a background; a background never flips under a text the owner picks (the window's line says it is hard to read) */
					if (other === 'text' && s.contrast && s.contrast(hex.toLowerCase(), otherHex) < 4.5) {
						var best = function (list) { return list.sort(function (a, b) { return s.contrast(hex.toLowerCase(), b) - s.contrast(hex.toLowerCase(), a); })[0]; };
						otherHex = best([first, ORIGINAL.light[1], ORIGINAL.dark[1]]);
						if (s.contrast(hex.toLowerCase(), otherHex) < 4.5) otherHex = best(['#000000', '#ffffff']); /* a middle grey: one of the two always reads */
					}
					if (other === 'text') partner[slot] = { from: first.toLowerCase(), to: otherHex.toLowerCase() }, whoKeep();
					if (!isHex(mine) || mine.toLowerCase() !== otherHex.toLowerCase()) s.setColour(sd, other, otherHex);
				}
			}
			s.setColour(sd, key, hex.toLowerCase());
			if (key === 'accent' && s.setAccent && s.accent && !s.accent()) s.setAccent(true);
			if (key === 'button' && s.buttonColour() !== 'own') s.setButtonColour('own');
			if (ROLE_WELLS.indexOf(key) !== -1 && s.type(key).colour !== 'own') s.setType(key, 'colour', 'own');
		},
		ownBesidePreset: function (key) { return OWN_BESIDE_PRESET.indexOf(key) !== -1; },
		/* Twenty named colours for a well, on the side shown. */
		swatches: function (key) {
			var s = S(), sd = side(), one = currentStyle() && currentStyle().host && currentStyle().hostSide;
			var list = s && s.swatchList ? s.swatchList(PUBLIC[key] || key) : [];
			return list.map(function (x) { return { label: x.label, hex: String(x[one || sd] || '').toLowerCase() }; }).filter(function (x) { return isHex(x.hex); });
		},
		contrast: function (a, b) { var s = S(); return s && s.contrast && isHex(a) && isHex(b) ? s.contrast(a, b) : 0; },
		writingOn: function (x, p, i) { var s = S(); return s && s.writingOn && isHex(x) && isHex(p) && isHex(i) ? s.writingOn(x, p, i) : null; },

		/* TYPE: the seven roles, by the list's names (roles.<role>.<dial>, 2026-10-02) */
		type: function (id) { var s = S(); return s && s.type ? s.type(id) : {}; },
		/* THE BIG TITLE GOES WITH THE HEADINGS' FONT (2026-12-16, Manuel's go: choosing a Heading font left the largest heading on the
		   page as it was), as long as it wore the same one: a title a style set in a font of its own keeps it. */
		setType: function (id, dial, v) {
			var s = S(); if (!s || !s.setType) return;
			var with0 = id === 'headings' && dial === 'font' && s.type && s.type('title').font === s.type('headings').font;
			s.setType(id, dial, v, with0 ? 'title' : undefined); /* one write, so one undo (Codex) */
		},
		weightRest: function (id) { var s = S(); return (s && s.weightRest && s.weightRest(id)) || 'regular'; }, /* the weight a text has when the style names none */
		typeDials: function (id) { var s = S(); return s && s.typeDials ? s.typeDials(id) : []; },
		typeSizes: function (id, dial) { var s = S(); return s && s.typeSizes ? s.typeSizes(id, dial) : []; },
		/* THE SIZES THE WINDOW OFFERS (2026-12-16, Manuel's go): reading text to 28, headings to 51; past that the text outgrew its
		   headings and the headings the title. A style saved with a larger one keeps it, and its slider reaches that far. */
		sizesShown: function (id) { var all = this.typeSizes(id), top = { body: 28, headings: 51 }[id], now = String(this.type(id).size), at = -1; all.forEach(function (x, i) { if (x.id === now) at = i; }); return top ? all.filter(function (x, i) { return x.px <= top || i <= at; }) : all; }, /* dial: categorySize counts from the category line's own 26 (2026-10-15) */
		typeLines: ['tight', 'snug', 'normal', 'relaxed', 'loose'],
		typeLetters: ['tighter', 'tight', 'normal', 'wide', 'wider', 'widest'],
		weights: function (face) { var s = S(); return s ? s.weightsFor(face) : []; },
		hasItalic: function (face) { var s = S(); return !!(s && s.hasItalic(face)); },
		/* Every face the site offers, in its group; the one a role wears is listed even when hidden. */
		faces: function (wearing) {
			var s = S(), all = (window.ArchitraveFaces || []).map(function (f) { return { id: f.id, label: f.label, group: f.group, listed: f.listed !== false }; });
			((s && s.sans) || []).forEach(function (f) { var hit = all.filter(function (x) { return x.id === f.id; })[0]; if (hit) hit.listed = true; else all.push({ id: f.id, label: f.label, group: f.group, listed: true }); });
			return all.filter(function (f) { return f.listed || f.id === wearing; });
		},
		/* THE THEME'S OWN FACE BY NAME (the bug hunt, 2026-12-06): a role on the theme's own face says 'host'; the
		   Original tile knows the family the page reads (hostFace), and its first name is what the Type page shows. */
		hostFontName: function () { var s = S(), h = s ? s.list.filter(function (x) { return x.host; })[0] : null, f = h && h.hostFace; return f ? String(f).split(',')[0].replace(/["']/g, '').trim() : ''; },
		faceOf: function (face) { var s = S(); return s && s.faceOf ? s.faceOf(face) : face; },
		capLines: function () { return root.getAttribute('data-dropcap-lines') || '3'; },
		setCapLines: function (v) { var s = S(); if (s && s.setCapLines) s.setCapLines(v); },
		roleColour: function (id) { var r = S() ? S().type(id) : {}; return r.colour === 'accent' ? cssHex('--accent') : r.colour === 'own' ? (isHex(ownColours()[id]) ? ownColours()[id] : cssHex('--accent')) : r.colour === 'mutedText' ? cssHex('--text-muted', document.body, cssHex('--surface-base')) : cssHex('--text-primary'); },

		/* THE STYLES: the gallery, in the order readers meet them, and what an owner does with one */
		styles: function () {
			var s = S(); if (!s) return { shown: [], hidden: [], original: null };
			var all = s.shown(), host = all.filter(function (x) { return x.host; })[0], seen = s.visibleOrder();
			/* ON ARCHITRAVE its own look (standard) stands in the Original row, as a theme's own does elsewhere */
			var orig = host ? host.id : (!window.architravePanelGuest && all.some(function (x) { return x.id === 'standard'; }) ? 'standard' : null);
			var ids = all.filter(function (x) { return !x.host && x.id !== orig; }).map(function (x) { return x.id; });
			return { original: orig, shown: seen.filter(function (id) { return ids.indexOf(id) !== -1; }), hidden: ids.filter(function (id) { return seen.indexOf(id) === -1; }) };
		},
		/* the starters the site no longer holds come back (0.57.0) */
		/* one style as its tile shows it: its name, its paper, ink and accent on the side shown, and its face */
		tile: function (id) {
			var s = S(), x = s ? s.list.filter(function (y) { return y.id === id; })[0] : null; if (!x) return null;
			var sd = side(), c = (s.colours ? s.colours(id)[sd] : null) || {}, w = s.wanted ? s.wanted(id) : {};
			var p = w.preset || x.preset ? (s.presets ? s.presets() : []).filter(function (q) { return q.id === (w.preset || x.preset); })[0] : null;
			var pal = w.palette || x.palette || 'neutral', m = modeTriple(pal, sd), pc = p ? p[sd] : {};
			if (pal === 'neutral' && !window.architravePanelGuest) m = { paper: ORIGINAL_NOW[sd][0], ink: ORIGINAL_NOW[sd][1], accent: ORIGINAL_NOW[sd][2] };
			/* A COPY OF ORIGINAL PUBLISHED OR LINKED (the bug hunt, 2026-12-06) came in before the Original tile measured the
			   theme's face, so it holds none: it wears the theme's own, which the Original tile knows now. */
			var fid = w.face || x.face, chosen = (window.ArchitraveFaces || []).filter(function (f) { return f.id === fid; })[0]; /* a face the owner chose comes first (Codex, 2026-12-06) */
			var hostFace = chosen ? '' : (x.hostFace || ((x.bare || fid === 'host') ? ((s.list.filter(function (y) { return y.host; })[0] || {}).hostFace || '') : ''));
			var face = chosen ? chosen.family : hostFace;
			return {
				id: id, label: x.label, own: !!x.own, site: !!x.site, host: !!x.host,
				paper: c.paper || pc.paper || m.paper, ink: c.ink || pc.ink || m.ink, accent: c.accent || pc.accent || (window.architravePanelGuest ? m.accent : c.ink || pc.ink || m.ink), face: face, /* no accent named: the ink, as the page itself draws it (accentRests in presets.js); the pair's own was the old purple, on Original's tile until 2026-12-23. A guest theme's look keeps its pair's */
				faces: (function () { /* the whole faces it puts on the page, for fetching ahead (panel-window.js warmFaces) */
					var F = window.ArchitraveFaces || [], ids = [w.face || x.face, w.sans || x.sans], roles = w.roles || x.roles || {}, out = [];
					Object.keys(roles).forEach(function (r) { if (roles[r] && roles[r].font) ids.push(roles[r].font); });
					if (hostFace) out.push(hostFace);
					ids.forEach(function (fid) { var f = F.filter(function (y) { return y.id === fid; })[0]; if (f && out.indexOf(f.family) === -1) out.push(f.family); });
					return out;
				}()),
				on: s.current() === id, edited: !!(s.adjusted && s.adjusted(id)), saving: !!(s.siteSaving && s.siteSaving(id)), unsaved: !!(s.siteSaveProblem && s.siteSaveProblem(id)), isDefault: (s.readerFirst ? s.readerFirst() : s.visibleOrder()[0]) === id /* chosen, not first (2026-10-05) */, seen: !!(s.seenByReaders && s.seenByReaders(id))
			};
		},
		current: function () { var s = S(); return s ? s.current() : ''; },
		/* THE FONT LIBRARY (2026-09-28, the lab's Get): the faces not in the plugin, which the site fetches once;
		   `have` is what is on the site now. Getting one asks the server for its files and reads the stylesheet again. */
		fonts: {
			library: function () { return (window.ArchitraveFontLibrary || []).filter(function (f) { return !f.bundled; }).map(function (f) { return f.id; }); },
			can: function () { return !!(window.architraveFonts && window.architraveFonts.url && window.ArchitraveFontFetch); },
			have: function (id) {
				var c = window.architraveFonts, faces = window.ArchitraveFontLibrary || [];
				return faces.some(function (f) { return f.id === id && f.bundled; }) || !!(c && c.have && c.have.indexOf(id) !== -1);
			},
			get: function (id) {
				var c = window.architraveFonts, f = window.ArchitraveFontFetch;
				if (!c || !c.url || !f || !f.get) return Promise.reject(new Error('fonts'));
				return f.get(id);
			},
			prune: function (keep) {
				var c = window.architraveFonts, f = window.ArchitraveFontFetch;
				if (!c || !c.url || !f || !f.prune) return Promise.reject(new Error('fonts'));
				return f.prune(keep || []);
			}
		},
		visibleOrder: function () { var s = S(); return s && s.visibleOrder ? s.visibleOrder().slice() : []; }, /* the whole order readers meet, Original included */
		choose: function (id) { press('[data-architrave-presets] [data-preset="' + id + '"]'); },
		/* the writes that reach the site answer with a Promise; a refusal rejects */
		/* the whole order readers meet: the first is the default, the rest are offered; one of yours is published on the way */
		/* KEPT ON THE SITE FROM THE FIRST SAVE (2026-12-08): one kept in this browser goes to the site now; Delete takes a style away,
		   wherever it is kept (a site style leaves the site; Hide from Readers is the way to keep it as a Draft) */

		/* THE LIVE DESIGN BUTTON AND SHARING: the site's, for everyone who comes; each write answers with a Promise */
		button: function () { var s = S(); return s && s.button ? s.button() : null; },
		setButton: function (key, v) {
			var s = S(); if (!s || !s.setButton) return Promise.reject(new Error('no button'));
			/* Automatic off puts the button back on the last place picked on the map */
			if (key === 'auto') return s.setButton('place', v ? 'auto' : ((s.button() || {}).fixed || 'bottom-center'));
			return s.setButton(key, v);
		},
		/* where Automatic set it: among the site's menu items, as a square with its icon or as a word */
		buttonInSlot: function () { return !!document.querySelector('.architrave-panel-opener[data-docked="slot"]'); }, /* in the site's own row of squares it is one of them, without the light (2026-09-30) */
		buttonInMenu: function () { return !!document.querySelector('.architrave-panel-opener[data-docked="menu"][data-match="true"]'); },
		buttonWordInMenu: function () { var b = this.button() || {}; return this.buttonInMenu() && (!!String(b.label || '').trim() || b.icon === false || !!document.querySelector('.architrave-panel-opener[data-docked="menu"][data-folded]')); },
		readersCopy: function () { var s = S(); return !!(s && s.readersCopy && s.readersCopy()); },

		/* THE CHANGES to the style on the page since it was saved or published, each by its saved
		   name (soft, roles.head.size, colours.light.paper), and the way back for one or all */
		changes: function () {
			var s = S(), out = []; if (!s || !s.changes) return out;
			(function walk(o, p) {
				Object.keys(o).forEach(function (k) {
					var v = o[k], q = p ? p + '.' + k : k;
					if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, q); else if (!(v === '' && /^colours\.(light|dark)\.button$/.test(q))) out.push({ path: q, value: v }); /* the blanked well that leaving Own writes is part of Button colour, not a change of its own (2026-12-18) */
				});
			}(s.changes(), ''));
			return out;
		},
		revertPath: function (path) { var s = S(); if (s && s.resetPaths) s.resetPaths([path]); },
		/* PREVIEW LINKS (inc/site-styles.php): the site in this style as it is now, for seven days, for anyone with the link */
		previews: function () { return ask('GET', styles.replace(/\/site-styles(\?|$)/, '/site-styles/previews$1')); },
		sharePreview: function (name) {
			var s = S(); if (!s || !s.exportStyle) return Promise.reject(new Error('no style'));
			return ask('POST', styles.replace(/\/site-styles(\?|$)/, '/site-styles/previews$1'), { record: JSON.parse(s.exportStyle()), name: name });
		},
		stopPreview: function (id) { return ask('DELETE', styles.replace(/\/site-styles(\?|$)/, '/site-styles/previews/' + id + '$1')); },
		previewURL: function (id) { return window.location.origin + window.location.pathname + '?ldp-preview=' + id; },
		/* COPY AND PASTE A STYLE (the prototype's ⌥⌘C and ⌥⌘V): the style as a link that carries it whole, and a link or record put on */
		shareLink: function () { var s = S(); return s && s.shareLink ? s.shareLink(true) : ''; },
		/* the style a pasted link or code carries, read and not yet added (2026-12-19): the paste shows it first */
		peekLink: function (text) {
			var s = S(); if (!s) return Promise.resolve(null);
			var txt = String(text || '').trim();
			if (/^\{/.test(txt)) { try { var d = JSON.parse(txt); return Promise.resolve(d && [1, 2, 3, 4, 5].indexOf(d.architrave) !== -1 ? d : null); } catch (e) { return Promise.resolve(null); } }
			return s.peekLink ? s.peekLink(txt) : Promise.resolve(null);
		},
		importLink: function (text) {
			var s = S(); if (!s) return Promise.resolve(null);
			var txt = String(text || '').trim();
			if (/^\{/.test(txt) && s.importStyle) { try { return Promise.resolve(s.importStyle(txt)); } catch (e) { return Promise.resolve(null); } }
			return s.importLink ? s.importLink(txt) : Promise.resolve(null);
		},

		/* VERSIONS: this browser's, kept as you work, and the site's, one for each publish,
		   newest first; the style as it stands and as it was saved or published beside them.
		   null for the theme's own look, which has none. */
		versions: function () {
			var s = S(); if (!s || !s.versions) return null;
			var id = s.current(), x = s.list.filter(function (y) { return y.id === id; })[0]; if (!x || x.host) return null;
			/* every record read as this build reads it first (2026-12-08, the code review): a version from before the slimmer window
			   names justify, dropcap or fields, which the rows of today hold as Text edge, Opening paragraph and Boxes */
			var lift = function (r) { return r && s.liftRecord ? s.liftRecord(r) : r; };
			var list = s.versions().map(function (v) { return { key: 'w' + v.t, t: v.t, record: lift(v.record), published: false }; });
			((versionsHeld && versionsHeld.styles && versionsHeld.styles[id]) || []).forEach(function (v) { list.push({ key: 'p' + v.t, t: v.t * 1000, record: lift(v.record), published: true }); });
			return { now: s.nowRecord(), saved: s.savedRecord(), savedAt: x.site && versionsHeld && versionsHeld.at ? (versionsHeld.at[id] || 0) * 1000 : 0, list: list, site: !!x.site, own: !!x.own };
		},
		loadVersions: function () {
			var s = S(); if (!s || !s.canPublish || !s.canPublish()) return Promise.resolve();
			return ask('GET', styles.replace(/\/site-styles(\?|$)/, '/site-styles/versions$1')).then(function (v) { versionsHeld = v; return true; }, function () { return false; /* the browser's own still show, and the page says the site's did not come (2026-12-19) */ });
		},
		/* where two records differ, as saved names (lines, roles.head.size, colours.dark.ink); a key one of them does not name is no difference */
		versionDiff: function (a, b) {
			var out = [], skip = { architrave: 1, label: 1, base: 1, id: 1 };
			(function walk(x, y, p) {
				Object.keys(x || {}).forEach(function (k) {
					if (!p && skip[k]) return;
					var q = p ? p + '.' + k : k, u = x[k], v = y ? y[k] : undefined;
					/* inside the colours and the roles a key left out is the rest, so one named against one left out differs (2026-10-03: the highlighter is a colour now, written only when on) */
					/* AND THE TWO TABLES THEMSELVES (2026-10-07, Manuel: "I changed my essay style but I can't reset it"): Essay began
					   on its preset with no colours written, and his change wrote the whole table; a table one side left out was
					   no difference, so every colour he changed was invisible and Reset Style stayed grey. Left out is the rest here too. */
					var inner = /^(colours|roles)(\.|$)/.test(q);
					if (v === undefined && inner) { if (u && typeof u === 'object' && !Array.isArray(u)) walk(u, {}, q); else out.push(q); return; }
					/* AND THE COLOUR PRESET (2026-10-07, Manuel: "the Book style has lost its colour ... we cannot reset"): Book's
					   record had let its preset go and written no colours, its start named the preset with no colours; the one
					   difference was a key one side left out, so Reset Style was hidden exactly when it was needed. A preset
					   left out is the theme's own colours, which is a difference. */
					if (v === undefined && !p && k === 'preset') { out.push(q); return; }
					if (v === undefined) return;
					if (u && typeof u === 'object' && !Array.isArray(u) && v && typeof v === 'object') walk(u, v, q);
					else if (JSON.stringify(u) !== JSON.stringify(v)) out.push(q);
				});
			}(a, b, ''));
			return out;
		},
		previewVersion: function (rec) { var s = S(); return !!(s && s.previewVersion && s.previewVersion(rec || null)); },
		previewing: function () { var s = S(); return !!(s && s.previewing && s.previewing()); },
		restoreVersion: function (rec, what) { var s = S(); return !!(s && s.restoreVersion && s.restoreVersion(rec, what)); },
		keepVersion: function () { var s = S(); return !!(s && s.keepVersion && s.keepVersion()); },
		/* WHERE A SITE STYLE BEGAN (0.34.0): the record the site kept the first time it saved, and whether the style now differs from it */
		startRecord: function (id) {
			var s = S(); if (!s) return null;
			id = id || s.current(); var x = s.list.filter(function (y) { return y.id === id; })[0];
			var st = x && x.site && versionsHeld && versionsHeld.start && versionsHeld.start[id] || null;
			return st && s.liftRecord ? s.liftRecord(st) : st; /* a start kept before the slimmer window, read as today's rows (2026-12-08) */
		},
		/* whether a style differs from where it began: the current one as it stands, another as it is saved on the site (2026-10-05: every tile's ••• carries Reset Style) */
		startDiffers: function (rec, id) {
			var s = S(); if (!s || !rec) return false;
			var cur = !id || id === s.current(), x = cur ? null : s.list.filter(function (y) { return y.id === id; })[0];
			var now = cur ? s.nowRecord() : x; if (!now) return false;
			/* the site writes an empty table as [] and the page as {}: neither names anything, so neither is a difference (found live, 0.34.0); a record's own words (id, name, where it lives) are not the look */
			var skip = { id: 1, label: 1, site: 1, own: 1, architrave: 1, base: 1 };
			var tidy = function (o, top) { var c = {}; Object.keys(o).forEach(function (k) { var v = o[k]; if (top && skip[k]) return; if (v && typeof v === 'object' && !Object.keys(v).length) return; c[k] = v && typeof v === 'object' && !Array.isArray(v) ? tidy(v) : v; }); return c; };
			/* ONE FORM FOR BOTH (2026-10-05, a dot on every tile not on): a style held by the page keeps its fonts and line spacing
			   lifted out of its roles (face, sans, leading), a saved record keeps them in the roles; put back into the roles before comparing */
			var form = function (o) {
				o = JSON.parse(JSON.stringify(o || {})); var r = o.roles = o.roles || {};
				var put = function (role, k, v) { if (v === undefined || v === null || v === '') return; r[role] = r[role] || {}; if (r[role][k] === undefined) r[role][k] = v; };
				put('body', 'font', o.face); put('interface', 'font', o.sans);
				put('body', 'lineHeight', { dense: 'tight', tight: 'snug', airy: 'relaxed', wide: 'loose' }[o.leading]);
				delete o.face; delete o.sans; delete o.leading;
				return o;
			};
			var lift = function (o) { return s.liftRecord ? s.liftRecord(o) : o; }; /* both read as this build reads them (2026-12-08) */
			var a = tidy(form(lift(now)), true), b = tidy(form(lift(rec)), true);
			return !!(style.versionDiff(a, b).length || style.versionDiff(b, a).length);
		},

		/* UNDO, the engine's own */
		canUndo: function () { var s = S(); return !!(s && s.canUndo && s.canUndo()); },
		undoWhat: function () { var s = S(); return s && s.undoWhat ? s.undoWhat() : ''; },
		undo: function () { var s = S(); if (s && s.undo) s.undo(); },
		exportStyle: function () { var s = S(); return s && s.exportStyle ? s.exportStyle() : '{}'; }, /* Copy as JSON */
		canRedo: function () { var s = S(); return !!(s && s.canRedo && s.canRedo()); },
		redo: function () { var s = S(); if (s && s.redo) s.redo(); },
		redoWhat: function () { var s = S(); return s && s.redoWhat ? s.redoWhat() : ''; },

		/* A change from anywhere (this window, today's, the tiles, another tab) calls back. */
		watch: function (fn) {
			var mo = new MutationObserver(function () { fn(); });
			mo.observe(root, { attributes: true });
			window.addEventListener('storage', function () { fn(); });
		}
	};

	window.LiveDesignHost = {
		name: 'wordpress',
		words: B.words || {}, /* its own words only (2026-10-05): window.architraveWords carries the theme's, in the site's language */
		settings: { sections: B.sections || [], list: B.settings || [], roles: B.roles || [] },
		style: style,
		load: function () { return ask('GET', styles); },
		save: notYet,
		publish: notYet,
		/* THE READERS' PAGE (2026-09-28, the lab's readerHTML): a reader, or an owner in Preview as Reader, gets
		   the text size, the side and the styles offered, with the same presses the small panel made */
		/* THE TRY MODE (0.56.0): the whole window for a visitor on the site's try page; the window hides what only an owner can do, and the page's storage is a copy in memory (inc/site-styles.php) */
		tryMode: !!W.try,
		reader: W.reader ? {
			preview: !!window.architraveAsReader, /* set only where the page was built as the owner's preview, not by the address alone (2026-12-21, Codex) */ /* the owner looking through Preview as Reader */
			sizes: function () { var R = window.QuireReading; return R ? R.ids : []; },
			size: function () { var R = window.QuireReading; return R ? (root.getAttribute(R.attribute) || 'default') : 'default'; },
			sizeName: function (id) { var R = window.QuireReading, x = R && R.steps ? R.steps.filter(function (y) { return y.id === id; })[0] : null; return x ? x.label : ''; }, /* the step's own name, Tiny … Huge (the Aa window's) */
			oneSide: function () { return !!window.architraveFixedSide; }, /* the owner gives every reader one side (Architrave, inc/reader-side.php) */
			sizeRest: function () { var R = window.QuireReading; if (!R) return ''; var own = root.getAttribute('data-reading-base'); return own && R.ids.indexOf(own) !== -1 ? own : R.ids.indexOf('default') !== -1 ? 'default' : R.default; }, /* the style's own size (review 15 #3: a published style's reading step, presets.js data-reading-base), else the site's as reading-scale.js names it */
			setSize: function (id) { press('[data-quire-reading] [data-reading-step="' + id + '"]'); },
			side: function () { var b = document.querySelector(PALETTE + '[data-side][aria-pressed="true"]'); return b ? b.getAttribute('data-side') : 'auto'; },
			setSide: function (v) { press(PALETTE + '[data-side="' + v + '"]'); },
			canCopy: function () { var s = S(); return !!(s && s.readersCopy && s.readersCopy() && s.shareLink); },
			link: function () { var s = S(); return s && s.shareLink ? s.shareLink(true) : ''; }
		} : null,
		choice: function () { return W.now === 'new' ? 'new' : 'current'; },
		setChoice: function (v) {
			return ask('POST', W.url, { window: v }).then(function (a) { W.window = W.now = a.window === 'new' ? 'new' : 'current'; return W.now; });
		},
		canOpenCurrent: function () { return false; }, /* every section is built (2026-09-28): the new window is the only one */
		openCurrent: function (id) { return !!LEVEL[id] && !!today() && today().openAt(LEVEL[id]); }
	};
	window.LiveDesignWindow.mount(window.LiveDesignHost);
}());
