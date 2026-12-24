/*
 * THE NEW WINDOW (build plan steps 6 and 7, 2026-09-27): the frame, the sidebar
 * with the sections, and the sections built so far (Colour first). A section not
 * built yet shows the way to today's window, which does its work until it is.
 * The look follows lab/the-panel-prototype.html.
 *
 * IT KNOWS NOTHING OF WORDPRESS, on purpose: the same window is meant to run on a
 * site that is only files. Everything about the site comes from a HOST object that
 * a second, site-specific file hands to `LiveDesignWindow.mount(host)`
 * (panel-window-wp.js on WordPress):
 *
 *   host.words            { English: the site's language }
 *   host.settings         { sections: [{ id, name, settings }], list: [{ key, section, label, kind, choices, steps, def }] }
 *                         from the one list; a page's rows take their labels, choices and steps from it
 *   host.style            the look, by the list's saved names: view/setView (the side shown), side,
 *                         name, editable/makeCopy, get/set, custom/setCustom, presets/choosePreset,
 *                         colour/own/setColour/swatches/contrast, canUndo/undoWhat/undo, watch(fn)
 *   host.choice()         'new' or 'current': which window the owner uses
 *   host.setChoice(v)     saves it; a Promise
 *   host.canOpenCurrent(id), host.openCurrent(id)
 *                         whether the site still has today's window for a
 *                         section, and opening it there
 *   host.load(), host.save(record), host.publish(record)
 *                         the style's own storage; not used yet
 *
 * The door (the Vibetiles button) is the site's; the window only asks
 * `takes(door)` whether it should open instead of today's.
 */
(function () {
	'use strict';
	var host = null, win = null, door = null, open = false, asking = false, phoneList = true;
	var editing = null, menu = null, holding = false, dirty = false, frame = 0, lastPage = '';
	var tabTop = {}; /* how far down each page was left, by pageKey (the audit) */
	var area = null, typeFor = 'body'; /* a group's own page over Design (GROUP_PAGES), and the text its Type page is about */
	var role = null, fontFor = null, more = false, fontq = ''; /* where Type stands: a role's page, the font list */
	var MENU = {}, STOP = {};
	var showChanges = false; /* the page of changes stands over the section it was opened from */
	/* a look at an older version ends before Undo or Redo, from the keys and the menu as from the button (2026-12-17, Codex) */
	function lookEnds(s) { if (s && s.previewing && s.previewing()) { s.previewVersion(null); verSel = 'now'; } }
	var showVersions = false, verSel = 'now'; /* the page of versions, the same way; the row whose version is on the page */
	var note = '', noteTimer = 0; /* a short line at the foot after a write: Saved, Published, or what went wrong */ /* what the pop-ups and sliders of the page on screen do, filled as it is drawn */
	var KEY = 'ldp-window-section';
	var BUILT = ['styles', 'button', 'colour', 'type', 'corners-and-lines', 'buttons', 'pictures', 'effects', 'settings', 'design'];
	/* STEP ONE (the owner, 2026-12-11: "far too many settings", descriptions ran to four lines): the window shows about ten
	   settings, all on one page, Design, in five groups (designPage); the sections and the sidebar step back. NOTHING IS GONE:
	   every other setting stays in plugin/settings.json (its `shown` says which ten the window shows), in the engine, in saved
	   styles, in the AI helper and on the old pages below, which stay in the code to come back one at a time. A page asked for by
	   its old id (a change, a click on the page, a search) opens Design. STEP1 false gives the sections back as they were. */
	var STEP1 = true, DESIGN = 'design';
	/* THE WINDOW'S PAGES, ONE LIST (2026-12-14, the Vibetiles round, Manuel: the styles go behind something else, Design is
	   the first thing; patterns, layouts and things not thought of yet must find a place later). The tabs (dockBar) and the
	   phone's list (sideHTML) are drawn from it, in its order; the first is where the window opens. A new page is one entry
	   here and its pageBody. */
	var TOP = [['design', 'Design'], ['site-layout', 'Layout'], ['styles', 'Styles']];
	function tops() { return TOP.filter(function (p) { return p[0] !== SITE_LAYOUT || navOffer(); }); } /* an empty tab is never shown */
	var section = (function () { try { var v = sessionStorage.getItem(KEY) || TOP[0][0]; return v === 'readers' ? 'styles' : v; } catch (e) { return TOP[0][0]; } })();
	function ownerOnly(id) { return id === 'button' || id === 'settings'; } /* the two pages a visitor trying the window has no use for (0.56.0) */ /* the gallery first, as the prototype opens; the Readers page is in it now (2026-10-06) */

	function t(w) { return (host && host.words && host.words[w]) || w; }
	/* A STYLE'S NAME IS ITS NAME (0.32.2): only the theme's own look's word is translated; a name the owner gave a style on the site or of their own stays as given ("Quiet" showed as "Leise", because the panel has that word elsewhere) */
	function nm(x) { return !x ? '' : x.site || x.own ? x.label : t(x.label); }
	function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
	/* THE SHEET IS A PHONE'S (2026-12-11, the audit B1): under 1010 the owner got another window, a sheet with the old list, on a
	   small laptop window or at 200% zoom. The owner's card floats down to 700; the readers' window keeps its 1010. */
	function phone() { return !window.matchMedia('(min-width: ' + (typeof host !== 'undefined' && host && !host.reader ? 700 : 1010) + 'px)').matches; }
	function sections() { return ((host && host.settings && host.settings.sections) || []).map(function (x) { return x.id === 'corners-and-lines' ? Object.assign({}, x, { name: t('Corners and Lines') }) : x; }); } /* the lab's name for the page */
	function current() {
		var list = sections();
		if (TRY() && ownerOnly(section)) section = TOP[0][0]; /* a visitor trying the window never lands on Button or Settings, whatever asked (0.56.0) */
		if (section === 'settings') return { id: 'settings', name: t('Window') }; /* "Window" since 2026-12-14: "Settings" is the whole window's name now, on the theme's square and the readers' title */
		if (section === 'styles') return { id: 'styles', name: t('Styles') };
		if (section === SITE_LAYOUT && navOffer()) return { id: SITE_LAYOUT, name: t('Layout') };
		if (STEP1 && section !== 'button') return { id: DESIGN, name: t('Design') }; /* step one: every style section is the one page */
		if (section === 'button') return { id: 'button', name: t('Vibetiles Button') }; /* one name everywhere since 2026-12-18 (Manuel and Codex: the menu said Design button, the page Vibetiles Button) */ /* "Button" in the sidebar and the title (2026-10-06, Manuel); "Design button" since 2026-12-08, beside Buttons it read as the same page (the walk-through) */
		for (var i = 0; i < list.length; i++) if (list[i].id === section) return list[i];
		return list[0] || { id: 'settings', name: t('Window') };
	}
	function St() { return host && host.style; }
	function setting(key) { var l = (host && host.settings && host.settings.list) || []; for (var i = 0; i < l.length; i++) if (l[i].key === key) return l[i]; return null; }
	var OWN_LABEL = { links: 'Links' }; /* rows the current window draws without a label of the list's */
	/* THE LAB'S WORDS for rows the list names otherwise (lab/panel-settings.js, 2026-09-28): the new window says what the lab says */
	/* the window's own names for what settings.json does not list (old engine keys, the door); every setting's name is its settings.json label since 2026-10-06 (D1: one list the window and the AI both read) */
	var LAB_LABEL = { fill: 'Fills', 'door.own': 'Own Colour', button: 'Colour', pictures: 'Picture look', picturedim: 'Dim in dark appearance', picturehover: 'Colour on hover' };
	function label(key) { if (LAB_LABEL[key]) return t(LAB_LABEL[key]); var x = setting(key); return t(x && x.label ? x.label : OWN_LABEL[key] || key); }

	/* THE SYMBOLS are Lucide's (ISC licence, lucide.dev), as the prototype's: 18 px on a
	   22 px tile with Lucide's own line of 2, the crispest measured (his choice, 2026-09-27). */
	/* THE PAGE'S OWN INK for a flash on the page (2026-12-10, the owner: the window super neutral, no violet, no blue) */
	function inkOf(el) { try { return getComputedStyle(el).color || '#1f1e1d'; } catch (e) { return '#1f1e1d'; } }
	var MARK = {
		styles: ['#8e8e93', '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>'],
		readers: ['#0a84ff', '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>'],
		button: ['#8e8e93', '<circle cx="15" cy="12" r="3"/><rect width="20" height="14" x="2" y="5" rx="7"/>'],
		colour: ['#ff9f0a', '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>'],
		type: ['#bf5af2', '<path d="M12 4v16"/><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"/><path d="M9 20h6"/>'],
		layout: ['#30b0c7', '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>'],
		'site-layout': ['#30b0c7', '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>'],
		'corners-and-lines': ['#5e5ce6', '<path d="M21 11a8 8 0 0 0-8-8"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>'],
		buttons: ['#ff9500', '<rect width="20" height="12" x="2" y="6" rx="2"/>'],
		pictures: ['#34c759', '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>'],
		effects: ['#ff375f', '<circle cx="15" cy="9" r="7"/><circle cx="9" cy="15" r="7"/>'],
		settings: ['#8e8e93', '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>']
	};
	var GLYPH = {
		close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
		back: '<path d="m15 18-6-6 6-6"/>',
		undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
		grip: '<path d="M4 9h16"/><path d="M4 15h16"/>',
		more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
		compare: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 3v18"/>', /* the lab's: a square split in two */
		side: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
		dock: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/>', /* the window as a column at the right (THE DOCK) */
		aim: '<path d="M12.034 12.681a.498.498 0 0 1 .647-.647l9 3.5a.5.5 0 0 1-.033.943l-3.444 1.068a1 1 0 0 0-.66.66l-1.067 3.443a.5.5 0 0 1-.943.033z"/><path d="M21 11V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6"/>',
		check: '<path d="M20 6 9 17l-5-5"/>',
		pipette: '<path d="m12 9-8.414 8.414A2 2 0 0 0 3 18.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 3.828 21h1.344a2 2 0 0 0 1.414-.586L15 12"/><path d="m18 9 .4.4a1 1 0 1 1-3 3l-3.8-3.8a1 1 0 1 1 3-3l.4.4 3.4-3.4a1 1 0 1 1 3 3z"/><path d="m2 22 .414-.414"/>'
	};
	function svg(body) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + body + '</svg>'; }
	function mark(id) { var m = MARK[id] || ['#8e8e93', '<circle cx="12" cy="12" r="4"/>']; return '<span class="ldpw-ic" style="--c:' + m[0] + '">' + svg(m[1]) + '</span>'; }

	/* ===== COLOUR ARITHMETIC (the editor's sliders) ===== */
	function isHex(v) { return /^#[0-9a-f]{6}$/i.test(v || ''); }
	function hexToHsl(hex) {
		var r = parseInt(hex.substr(1, 2), 16) / 255, g = parseInt(hex.substr(3, 2), 16) / 255, b = parseInt(hex.substr(5, 2), 16) / 255;
		var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
		if (d) {
			s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
			h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
			h *= 60;
		}
		return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
	}
	function hslToHex(h, s, l) {
		s /= 100; l /= 100;
		var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l);
		var f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); };
		return '#' + [f(0), f(8), f(4)].map(function (x) { return ('0' + Math.round(x * 255).toString(16)).slice(-2); }).join('');
	}
	function readable(q) { return q >= 7 ? t('Very readable') : q >= 4.5 ? t('Readable') : t('Hard to read'); }

	/* ===== THE PARTS OF A PAGE, each given a data-f so a rebuilt page keeps its focus ===== */
	function box(inner) { return inner ? '<div class="ldpw-box">' + inner + '</div>' : ''; }
	function gtitle(w) { return '<p class="ldpw-gtitle">' + esc(w) + '</p>'; }
	function row(lb, right, sub, cls) { return '<div class="ldpw-r' + (cls ? ' ' + cls : '') + '"><span class="ldpw-lb">' + esc(lb) + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + right + '</div>'; }
	/* A REAL SWITCH (review 14 #3): on/off announced as a switch, a 24 high track in a 32 row, the window's own ink */
	function tog(key, on, lb, off) { return '<button type="button" class="ldpw-tog" role="switch" aria-checked="' + !!on + '" data-set="' + key + '" data-f="set:' + key + '" aria-label="' + esc(lb) + '"' + (off ? ' disabled' : '') + '><span aria-hidden="true"></span></button>'; }
	function sw(key, on, lb, off) { return '<button type="button" class="ldpw-tog" role="switch" aria-checked="' + !!on + '" data-set="' + key + '" data-f="set:' + key + '" aria-label="' + esc(lb) + '"' + (off ? ' disabled' : '') + '><span aria-hidden="true"></span></button>'; }
	function switchRow(key, off, sub) { var lb = label(key); off = off || St().dead('option:' + key); return row(lb, sw(key, St().get(key), lb, off), sub, off ? 'is-off' : ''); }
	/* OFF | ON (2026-12-20, Manuel with Codex: "why is it that small"): a yes or no of Design is a two-part control as wide as a
	   slider or a menu, so every control of the page starts and ends on the same lines; the Window's own preferences keep their switch */
	function onoff(key, on, lb, off) {
		var h = seg('onoff:' + key, on ? 'on' : 'off', [['off', t('Off')], ['on', t('On')]], lb).replace('class="ldpw-seg"', 'class="ldpw-seg ldpw-onoff" data-onoff="' + key + '"');
		return off ? h.replace(/<button type="button" role="radio"/g, '<button type="button" role="radio" disabled') : h;
	}
	function seg(name, value, opts, lb) {
		var i = 0; opts.forEach(function (o, j) { if (o[0] === value) i = j; });
		return '<div class="ldpw-seg" role="radiogroup" aria-label="' + esc(lb) + '" style="--n:' + opts.length + ';--i:' + i + '"><span class="ldpw-ind" aria-hidden="true"></span>' +
			opts.map(function (o) { var on = o[0] === value; return '<button type="button" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '"' + (on ? ' class="is-on"' : '') + ' data-seg="' + name + '" data-v="' + o[0] + '" data-f="seg:' + name + ':' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
	}
	/* THE APPEARANCE PICTURES (0.30.0, Manuel: "your mobile solution is actually also the desktop solution they
	   have in the Appearance section of the OS Settings"): Automatic, Light and Dark drawn small, a round tick
	   under the chosen one, wherever the panel offers light and dark: the style's side (Colour), the readers' own
	   and the window's own. They keep data-seg, so the arrows and the press go the segments' way. */
	function sidePicks(name, value, lb) {
		return '<div class="ldpw-rlooks" role="radiogroup" aria-label="' + esc(lb || t('Appearance')) + '">' + [['auto', t('Automatic')], ['light', t('Light')], ['dark', t('Dark')]].map(function (o) {
			var on = o[0] === value;
			return '<button type="button" class="ldpw-rlook' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-seg="' + name + '" data-v="' + o[0] + '" data-f="seg:' + name + ':' + o[0] + '">' +
				'<span class="ldpw-rpic is-' + o[0] + '" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>' + esc(o[1]) + '</span><span class="ldpw-rtick" aria-hidden="true"></span></button>';
		}).join('') + '</div>';
	}
	/* >>> OWNER ONLY: the readers' build (panel-reader.js, tools/build-plugin.py) keeps only empty stand-ins for what is declared here */
	/* A SLIDER WITH ITS NUMBER FIRST (2026-12-10, lab/vibetiles-pieces.html 2A, the reference's): the label at the left, then a
	   field with the value (a number that can be typed, with its unit; else the step's name), then a filled track 32 high
	   with a small light knob. Dots only where the steps have names; numbers need none. */
	var NUM_RE = /^(-?\d+(?:\.\d+)?)\s*([^\d\s].*)?$/;
	function numOf(w) { var m = NUM_RE.exec(String(w)); return m ? { n: +m[1], unit: m[2] || '' } : null; }
	function slideField(key, word, labels, lb, away) {
		var nums = labels.map(numOf), units = nums.map(function (x) { return x ? x.unit : null; });
		var allNum = nums.length > 1 && nums.every(Boolean) && units.every(function (u) { return u === units[0]; }), now = numOf(word);
		/* A NUMBER THAT IS READ, NOT TYPED (2026-12-11, the owner: he typed 17 and it jumped to a step): the style holds only
		   the scale's own steps (a line of 60 to 88 letters in fours, the sizes of the type scale), so a field that took any
		   number and then changed it was a promise not kept. The number stands in the same field, and the slider sets it. */
		/* THE VALUE IS THE WAY BACK (2026-12-16, Manuel: in the Aa window the name between − and + goes back on a press and answers
		   the pointer; here it took a hidden double-click on the row's name): one way in both. A number stands without its unit
		   ("72 letters" ran into the name beside it); the pointer, and a screen reader, get it whole. */
		return '<span class="ldpw-fld ldpw-num' + (allNum && now ? '' : ' is-word') + '"><button type="button" class="ldpw-val' + (away ? ' is-away' : '') + '" data-val="' + key + '" data-words="' + esc(labels.map(function (w) { var x = numOf(w); return allNum && x ? String(x.n) : w; }).join('|')) + '" data-rest="' + key + '" data-f="rest:' + key + '"' + (away ? '' : ' aria-disabled="true" tabindex="-1"') + ' title="' + esc(valTitle(word, away)) + '" aria-label="' + esc(lb + ': ' + valTitle(word, away)) + '">' + esc(word) + '</button></span>'; /* with its unit (22 px, 72 letters): under the name it has the room (2026-12-20) */
	}
	/* ONE COLUMN FOR THE WORDS (2026-12-18, Manuel: "Extra spacious" made its slider shorter than the next; the steppers tried for it
	   felt awkward, the sliders came back). On a page of groups every slider starts on one line: after the longest name and the
	   longest word any of its sliders can say, or on the fields' own line when both fit there. A change never moves a slider. */
	function alignSliders() { /* since 2026-12-20 the value stands under the name and every track starts at 154: nothing to measure */
		win.style.removeProperty('--ldpw-slx'); win.style.removeProperty('--ldpw-valw');
		rowFit();
	}
	/* A ROW THAT DOES NOT FIT STACKS (2026-12-21, Manuel: "instead of squeezing them and make 3 dots, we could stack them underneath";
	   Codex). A row whose name, choices or value would be cut stands its control under the name, the window's whole width, 4
	   between: Position's Left | Right | Top | Bottom read "Ri…" and "Bo…" in a narrow window. Each row decides for itself, from
	   its words as written (a translation, larger text) and never from where it stands now, so a stacked row is measured side by
	   side again first; a slider by the longest word it can say, so a value picked never moves the rows. */
	var fitRaf = 0, fitCtx = null;
	function textW(txt, el) { /* a word's width as that element draws it, without drawing it (no layout per word) */
		fitCtx = fitCtx || document.createElement('canvas').getContext('2d'); var c = getComputedStyle(el);
		fitCtx.font = c.fontStyle + ' ' + c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily; return fitCtx.measureText(txt).width + (parseFloat(c.letterSpacing) || 0) * txt.length;
	}
	function rowFit() {
		if (!win || win.classList.contains('is-reader') || !win.getClientRects().length) return;
		var rows = [].slice.call(win.querySelectorAll('.ldpw-dgroup .ldpw-r'));
		rows.forEach(function (r) { r.classList.remove('is-stacked'); });
		var cut = function (e) { return !!e && e.getClientRects().length > 0 && e.scrollWidth > e.clientWidth + 1; };
		/* reads only, after the one layout the removal above asks for */
		var stack = rows.filter(function (r) {
			var lb = r.querySelector(':scope > .ldpw-lb');
			if (cut(lb)) return true;
			if ([].some.call(r.querySelectorAll(':scope > .ldpw-seg button'), cut)) return true;
			var v = r.querySelector('.ldpw-num .ldpw-val'), rail = r.querySelector('.ldpw-rail');
			if (v && rail && lb && v.getAttribute('data-words')) { /* a slider: its name, its longest word as drawn and its track side by side (Codex) */
				var name = lb.firstChild && lb.firstChild.nodeType === 3 ? lb.firstChild.nodeValue : lb.textContent;
				var long = v.getAttribute('data-words').split('|').concat([v.textContent]).reduce(function (a, w) { return Math.max(a, textW(w, v)); }, 0);
				if (textW(name, lb) + 8 + long + 8 + rail.getBoundingClientRect().width > r.clientWidth + 1) return true;
			}
			return false;
		});
		stack.forEach(function (r) { r.classList.add('is-stacked'); });
	}
	function rowFitSoon() { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(function () { fitRaf = 0; if (open) rowFit(); }); }

	function valTitle(word, away) { return word + (away ? ' · ' + t('Back to the default') : ''); }
	/* a slider to its marked stop: a press on its value, or a double-click on the track */
	function toRest(el) {
		var bk = el && STOP[el.getAttribute('data-stop')]; if (bk && bk.back && !el.disabled) { bk.back(); return; } /* a scale whose way back is no stop of it (the theme's own corners) */
		var tick = el && el.parentNode && el.parentNode.querySelector('i.is-def');
		if (!tick || el.disabled) return;
		var at = Math.round((parseFloat(tick.style.getPropertyValue('--f')) || 0) * (+el.max || 0)); /* from where the mark stands: a long scale draws only that one mark, so its place among the marks was always the first stop (Line spacing went to Solid, 2026-10-01, the panel audit) */
		if (!(at >= 0)) return;
		el.value = String(at); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
	}
	function slideRail(n, i, labels, attrs, d) {
		var f = n ? i / n : 0;
		/* the style's own stop carries is-def (a double-click on the track goes back to it). EVERY STOP A DOT (2026-12-20, Manuel:
		   why do Space and Corners have dots and Text size and Line length not): number scales draw theirs too, as word scales
		   always did; only a long scale (over twelve stops) keeps the one dot of its default (2026-12-11), dots that close are a smear */
		var many = labels.length > 12;
		var dots = labels.map(function (w, j) { var def = j === d; return many && numOf(w) ? (def ? '<i class="is-def" style="--f:' + (n ? j / n : 0) + '"></i>' : '') : '<i' + (def ? ' class="is-def"' : '') + ' style="--f:' + (n ? j / n : 0) + '"></i>'; }).join('');
		return '<div class="ldpw-rail" style="--f:' + f + '"><b class="ldpw-fill" aria-hidden="true"></b>' + dots + '<b class="ldpw-knob" aria-hidden="true"></b><input type="range" min="0" max="' + Math.max(n, 0) + '" step="1" value="' + i + '" ' + attrs + ' style="--p:' + f * 100 + '%"></div>';
	}
	function slider(key, unit) {
		var x = setting(key) || {}, steps = x.steps || [], v = String(St().get(key)), i = Math.max(0, steps.indexOf(v)), n = steps.length - 1, lb = label(key);
		var labels = steps.map(function (st) { return st + unit; });
		return '<div class="ldpw-r ldpw-sl"><span class="ldpw-lb">' + esc(lb) + '</span><div class="ldpw-ctl">' + slideField(key, v + unit, labels, lb, steps.indexOf(String(x.def)) !== -1 && v !== String(x.def)) +
			slideRail(n, i, labels, 'data-level="' + key + '" data-unit="' + esc(unit) + '" data-f="level:' + key + '" aria-label="' + esc(lb) + '" aria-valuetext="' + esc(v + unit) + '"', steps.indexOf(String(x.def))) + '</div></div>';
	}
	/* A POP-UP BUTTON: the chosen word (and its well), and the list on a press. `items` are
	   [id, word]; `pick` is what choosing one does. */
	function pop(key, lb, value, items, pick, wellOf) {
		MENU[key] = { label: lb, value: value, items: items, pick: pick };
		var word = (items.filter(function (x) { return x[0] === value; })[0] || [value, value])[1];
		var wc = wellOf ? wellOf(value) : '', well = !wc ? '' : wc.charAt(0) === '<' ? '<i class="ldpw-gwell" aria-hidden="true">' + wc + '</i>' : '<i style="background:' + esc(wc) + '"></i>'; /* a colour, or a small drawing (the button's icon, 2026-12-18) */
		return '<button type="button" class="ldpw-pop" aria-haspopup="menu" aria-expanded="' + (menu === key) + '" data-menu="' + key + '" data-f="menu:' + key + '" aria-label="' + esc(lb + ': ' + word) + '">' + well + '<span>' + esc(word) + '</span></button>';
	}
	function popRow(key, words, wellOf) {
		var x = setting(key) || {}, s = St();
		return row(label(key), pop(key, label(key), s.get(key), (x.choices || []).map(function (id) { return [id, id === 'own' ? t('Own Colour…') : t(words[id] || id), false, wellOf ? wellOf(id) : '']; }), function (id) {
			/* OWN TAKES EFFECT WITH ITS COLOUR (2026-12-20, Manuel with Codex): choosing Own Colour… only opens the picker; the first colour
			   picked turns the row to Own itself (panel-window-wp.js setColour), in one step of Undo, so a picker closed without a pick
			   leaves the buttons as they were. */
			if (id !== 'own') s.set(key, id); else editing = 'colours.{side}.' + (key === 'buttonColour' ? 'button' : key);
		}, wellOf));
	}
	/* A SLIDER OVER NAMED STOPS: `stops` are { id, label }; `set` is what a stop does. */
	function stepSlider(key, lb, stops, value, set, def, sub, pair, dead, sayAs, awayAs) {
		STOP[key] = { stops: stops, set: set };
		var i = 0; stops.forEach(function (x, j) { if (x.id === value) i = j; });
		var n = stops.length - 1, word = sayAs || (stops[i] ? stops[i].label : ''), labels = stops.map(function (x) { return x.label; }), rest = stops.map(function (x) { return x.id; }).indexOf(def);
		return '<div class="ldpw-r ldpw-sl' + (dead ? ' is-off' : '') + '"><span class="ldpw-lb">' + esc(lb) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><div class="ldpw-ctl">' + slideField(key, word, labels, lb, awayAs !== undefined ? awayAs : n > 0 && !dead && rest !== -1 && i !== rest) +
			slideRail(n, i, labels, 'data-stop="' + key + '" data-f="stop:' + key + '" aria-label="' + esc(lb) + '" aria-valuetext="' + esc(word) + '"' + (pair ? ' data-pair="' + pair + '"' : '') + (n > 0 && !dead ? '' : ' disabled'), rest) + '</div></div>';
	}
	/* a number typed into a slider's field takes the nearest step */
	function numTyped(el, snap) {
		var r = el.closest('.ldpw-r'), rng = r && r.querySelector('input[type="range"]'), want = parseFloat(String(el.value).replace(',', '.'));
		if (!rng || isNaN(want)) { render(); return; }
		var k = rng.getAttribute('data-stop'), lv = rng.getAttribute('data-level');
		var labels = k ? (STOP[k] ? STOP[k].stops.map(function (x) { return x.label; }) : []) : ((setting(lv) || {}).steps || []);
		var best = -1, gap = Infinity;
		labels.forEach(function (w, j) { var x = numOf(w); if (x && Math.abs(x.n - want) < gap) { gap = Math.abs(x.n - want); best = j; } });
		if (best < 0) { render(); return; }
		rng.value = String(best); onInput({ target: rng }); holding = false;
		var got = numOf(labels[best]); if (snap && got) el.value = String(got.n); /* the field says what was applied, the nearest step (review 13 #6) */
		render();
	}
	/* A COLOUR ROW (2026-12-10, lab/vibetiles-pieces.html 3A): the label at the left, a field with a 16 swatch (corner 5) and the
	   hex at the right; a press opens the editor as a menu under it (corner 19), the page stays where it is */
	function wellRow(key, sub, lb) {
		var hex = St().colour(editKey(key)), on = editing === key;
		lb = lb || label(key); /* Design names Paper Background (step one) */
		return '<div class="ldpw-wellwrap"><div class="ldpw-r ldpw-wellrow"><span class="ldpw-lb">' + esc(lb) + (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
			'<button type="button" class="ldpw-fld ldpw-wellf" data-edit="' + key + '" data-f="edit:' + key + '" aria-haspopup="dialog" aria-expanded="' + on + '" aria-label="' + esc(lb + ': ' + hex.toUpperCase()) + '"><span class="ldpw-well" style="background:' + esc(hex) + '"></span><span class="ldpw-val ldpw-hexv">' + esc(hex.toUpperCase()) + '</span></button></div>' +
			(on ? colourMenu(false) : '') + '</div>';
	}


	/* ===== COLOUR ===== */
	var MARKER_WORD = { yellow: 'Yellow', green: 'Green', pink: 'Pink', blue: 'Blue', orange: 'Orange', text: 'Like the reading text', muted: 'Like the date', own: 'Own Colour' };
	var BUTTON_WORD = { accent: 'Accent', text: 'Text', own: 'Own Colour' }; /* the lab's words */
	var SIDE_WORD = { auto: 'Auto', light: 'Light', dark: 'Dark' };
	/* THE COLOUR SETS (Manuel, 2026-10-05, lab/the-colour-sets.html): five groups of six, each preset naming its own, in the
	   list's own order, which a choice never changes ("they shouldn't change order. It's totally confusing otherwise"). Base
	   holds Standard (the theme's own) and the reading styles' five; "Everyday" read as "Alltag" in German and is gone. */
	var PRESET_GROUPS = [['base', 'Base'], ['warm', 'Warm'], ['cool', 'Cool'], ['bold', 'Group Bold'], ['text', 'Coloured Text']];
	function labRank(p) { return p.id === 'own' ? -1 : 0; }
	function presetGroup(p) {
		if (p.id === 'own') return 'base';
		if (p.group && PRESET_GROUPS.some(function (g) { return g[0] === p.group; })) return p.group;
		if (!p.day || !isHex(p.day)) return 'base'; /* another theme's own pairs */
		var h = hexToHsl(p.day), hue = h[0], sat = h[1], lit = h[2]; /* a preset that names no group goes by its colour */
		if (sat > 45 && lit < 88) return 'bold';
		if (sat < 12 || lit > 95) return 'base';
		return (hue >= 15 && hue < 75) || hue >= 330 ? 'warm' : 'cool';
	}
	var customView = null; /* the style whose colours are shown as wells without being its own yet */
	var viewWant = null; /* the side just pressed, until the page says it too (0.30.0) */
	/* THE SHORTCUT IN ITS OWN COLUMN, as the lab and a Mac draw it: an item's words end at two spaces, the keys follow */
	/* THE LAB'S MENU ICONS (Lucide, ISC) */
	var MI = { dock:'<rect width="18" height="18" x="3" y="3" rx="2" /> <path d="M15 3v18" />', sidebar:'<rect width="18" height="18" x="3" y="3" rx="2" /> <path d="M9 3v18" />', solo:'<rect x="2" y="4" width="20" height="16" rx="2" /> <path d="M10 4v4" /> <path d="M2 8h20" /> <path d="M6 4v4" />', changes:'<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /> <path d="M9 10h6" /> <path d="M12 13V7" /> <path d="M9 17h6" />', versions:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /> <path d="M3 3v5h5" /> <path d="M12 7v5l4 2" />', share:'<path d="M12 2v13" /> <path d="m16 6-4-4-4 4" /> <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />', cmd:'<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />', reader:'<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /> <circle cx="12" cy="12" r="3" />' };
	function menuWords(w) { var i = String(w).indexOf('  '); return i < 0 ? '<span class="ldpw-mw">' + esc(w) + '</span>' : '<span class="ldpw-mw">' + esc(w.slice(0, i)) + '</span>' + (w.slice(i + 2).trim() === '›' ? '<span class="ldpw-chev" aria-hidden="true"></span>' /* a submenu's arrow is the one arrow, not a typed sign (2026-12-21) */ : '<kbd>' + esc(keyWords(w.slice(i + 2).trim()) || w.slice(i + 2).trim()) + '</kbd>'); } /* the keys in this computer's words (Codex) */
	var menuQ = '', menuIndex = null; /* what is typed in a menu's own search (the title's menu of sections), and what it searches */
	function menuHTML() {
		var m = menu && MENU[menu];
		if (!m) return '';
		var items = m.items;
		if (m.search && menuQ.trim()) { /* typed: the settings that match, each with where it lives */
			var hits = findSettings(menuIndex, menuQ, 12); /* the one search of the window, old names and choices too (review 2 #7) */
			m.hits = hits;
			items = hits.length ? hits.map(function (e, i) { return ['hit:' + i, e.label + (e.where ? '  ' + e.where : '')]; }) : [['#', t('No results')]];
		}
		return '<div class="ldpw-menu' + (m.search ? ' has-search' : '') + '" role="menu" aria-label="' + esc(m.label) + '">' + (m.search ? '<label class="ldpw-msearch"><input type="search" data-menuq data-f="menuq" value="' + esc(menuQ) + '" placeholder="' + esc(t('Search')) + '" aria-label="' + esc(t('Search')) + '" autocomplete="off" spellcheck="false"></label>' : '') + items.filter(function (x, i) { return x || (i && items[i - 1] && i < items.length - 1); }) /* one line between two groups, never two and never at an end: an empty group between (no zoom at 100%) left two in a row (2026-12-13) */.map(function (x) {
			if (!x) return '<hr>'; /* a line between kinds of action */
			if (x[0] === '#') return '<div class="ldpw-mgt">' + esc(x[1]) + '</div>'; /* a group's title */
			if (x[0].charAt(0) === '<') return '<button type="button" role="menuitem" class="ldpw-mback" data-pick="' + menu + '|' + x[0] + '" data-f="pick:' + menu + ':' + x[0] + '" aria-label="' + esc(t('Back') + ': ' + x[1]) + '"><span class="ldpw-chev" aria-hidden="true"></span><span class="ldpw-mw">' + esc(x[1]) + '</span></button>'; /* a submenu's first row: its name, and the way back (2026-12-22, Manuel) */
			var box = typeof x[6] === 'boolean', on = box ? x[6] : x[0] === m.value, radio = m.value !== undefined && String(x[0]).charAt(0) !== '@'; /* an action at a choice list's foot (Show on Page) is a plain item (Codex) */ /* x[6]: an on/off row, ticked while on (the audit: Choose on the Page) */
			return '<button type="button" role="' + (box ? 'menuitemcheckbox" aria-checked="' + on : radio ? 'menuitemradio" aria-checked="' + on : 'menuitem') + '" data-pick="' + menu + '|' + x[0] + '" data-f="pick:' + menu + ':' + x[0] + '"' + (x[2] ? ' disabled' : '') + '><span class="ldpw-check" aria-hidden="true">' + (on ? '✓' : x[5] ? '<i class="ldpw-cdot"></i>' : '') + '</span>' + (x[3] ? (x[3].charAt(0) === '<' ? '<i class="ldpw-mdot ldpw-gwell" aria-hidden="true">' + x[3] + '</i>' : '<i class="ldpw-mdot" style="background:' + esc(x[3]) + '"></i>') : '') + (x[4] && MI[x[4]] ? '<svg class="ldpw-mi" viewBox="0 0 24 24" aria-hidden="true">' + MI[x[4]] + '</svg>' : '') + menuWords(x[1]) + '</button>';
		}).join('') + '</div>';
	}

	/* THE COLOUR EDITOR, as the Mac's: a big swatch, the hex, the pipette, three sliders, twenty named colours, Other… */
	/* The well a row or a pop-up's Own Colour… opens: the last word of its saved name (colours.{side}.background is background). */
	function editKey(path) { return String(path || '').split('.').pop(); }
	/* THE LAB'S NAMED COLOURS: for accents, and for papers and text by the side shown */
	var LAB_ACCENTS = [['Blue','#0a84ff'],['Indigo','#5856d6'],['Purple','#af52de'],['Pink','#ff2d55'],['Red','#ff3b30'],['Orange','#ff9500'],['Yellow','#ffcc00'],['Green','#34c759'],['Mint','#00c7be'],['Teal','#30b0c7'],['Cyan','#32ade6'],['Brown','#a2845e'],['Graphite','#8e8e93'],['Terracotta','#c4472c'],['Olive','#6b7a2f'],['Coral','#ff7a59'],['Gold','#c9a227'],['Forest','#1f7a4c'],['Navy','#1f3a93'],['Rose','#e05a8a']];
	var LAB_PAPERS = { light: [['White','#ffffff'],['Snow','#fafafa'],['Porcelain','#f6f5f2'],['Linen','#f7f1e8'],['Ivory','#fbf8ef'],['Cream','#f6ede3'],['Sand','#efe6d6'],['Mist','#eef1f4'],['Sage','#eef2ea'],['Blush','#f8eeee']],
		dark: [['Black','#000000'],['Night','#111113'],['Graphite','#1c1c1e'],['Charcoal','#242426'],['Slate','#1d2126'],['Ink Blue','#12134a'],['Forest','#0f1a14'],['Espresso','#231b15'],['Plum','#1d1420'],['Midnight','#0b1020']] };
	var LAB_INKS = { light: [['Black','#000000'],['Ink','#111113'],['Graphite','#2c2c2e'],['Charcoal','#3a3a3c'],['Espresso','#2b2018'],['Navy','#14213d'],['Forest','#16301f'],['Plum','#2e1a33'],['Slate','#29323c'],['Walnut','#3b2a1e']],
		dark: [['White','#ffffff'],['Snow','#f5f5f7'],['Porcelain','#ecebe8'],['Linen','#f5ece2'],['Mist','#dfe6ee'],['Sand','#e9dfcc'],['Mint','#e2ffe8'],['Blush','#f6e3e3'],['Lavender','#e7e1f7'],['Silver','#c7c7cc']] };
	/* THE COLOUR EDITOR IS A MENU (2026-12-10, lab/vibetiles-pieces.html 3A): a saturation and brightness field, the hue strip,
	   the hex in a field with its swatch and the pipette beside it, how it reads, and the named colours as small squares.
	   Under its row it floats (padding 8 + line 1 + the field's 10 = corner 19); where a colour has no row on the page (an
	   own colour from a menu, the button's) it stands as the page. */
	function editorPage() { return colourMenu(true); }
	/* HOW IT READS, AS ONE TYPES (the audit): the note follows every colour the field, the field or the strip makes */
	function cnoteText(k, v) {
		var s = St(), against = k === 'door' ? doorInk(v) : k === 'background' ? s.colour('text') : k === 'text' || k === 'accent' || k === 'button' || k === 'mutedText' ? s.colour('background') : '', q = against ? s.contrast(v, against) : 0;
		return q ? readable(q) + ' ' + t(k === 'door' ? 'with its writing' : k === 'background' ? 'against the text' : 'on the background') : ''; /* the button's own colour: its writing on it (2026-12-21, Codex) */
	}
	var hexBad = null; /* what was typed while it is not a colour, kept over a redraw: { k: the colour being edited, v: the letters } */
	function cnotePaint(hex, bad) {
		if (!bad) hexBad = null; else { var hx2 = win && win.querySelector('[data-hex]'); if (hx2) hexBad = { k: editing, v: hx2.value }; }
		var n = win && win.querySelector('.ldpw-cnote'), hx = win && win.querySelector('[data-hex]'); if (!n) return;
		if (hx) { if (bad) hx.setAttribute('aria-invalid', 'true'); else hx.removeAttribute('aria-invalid'); }
		n.removeAttribute('data-was'); n.classList.toggle('is-bad', !!bad);
		if (bad) { n.textContent = t('Six digits, like #1F1E1D'); return; }
		var k = editing === 'door.own' ? 'door' : editKey(editing), txt = cnoteText(k, hex), q = txt ? St().contrast(hex, k === 'door' ? doorInk(hex) : k === 'background' ? St().colour('text') : St().colour('background')) : 0;
		n.textContent = txt; if (q) n.title = q.toFixed(1) + ':1';
	}
	function colourMenu(asPage) {
		var s = St(), door0 = editing === 'door.own', k = door0 ? 'button' : editKey(editing), v = door0 ? doorColour('own', s.button() || {}) : s.colour(k), hsv = hsvFor(v);
		var against = door0 ? doorInk(v) : k === 'background' ? s.colour('text') : k === 'text' || k === 'accent' || k === 'button' || k === 'mutedText' ? s.colour('background') : '', q = against ? s.contrast(v, against) : 0;
		var side0 = s.side() === 'dark' ? 'dark' : 'light', paperish = k === 'background' || k === 'background2' || k === 'card';
		var src = paperish ? LAB_PAPERS[side0] : k === 'text' || k === 'mutedText' ? LAB_INKS[side0] : LAB_ACCENTS;
		var list = src.map(function (c) { return { label: c[0], hex: c[1] }; });
		/* THE OTHER SIDE'S GROUND, one press away (2026-10-03, the dark ground as a colour): the night's ground by day, the day's by night */
		if (k === 'background2' && s.otherGround) list.unshift({ label: side0 === 'light' ? 'Night’s Ground' : 'Day’s Ground', hex: s.otherGround() });
		var named = list.filter(function (x) { return x.hex === v; })[0];
		var listTitle = (paperish ? 'Backgrounds' : src === LAB_ACCENTS ? 'Colours' : 'Text Colours') + (src !== LAB_ACCENTS ? (side0 === 'light' ? ' for Light' : ' for Dark') : '');
		return '<div class="ldpw-cpop' + (asPage ? ' is-page' : '') + '" role="dialog" aria-label="' + esc(label(editing)) + '">' +
			'<div class="ldpw-sv" data-sv tabindex="0" role="slider" aria-roledescription="' + esc(t('2D slider')) + '" aria-label="' + esc(t('Saturation and brightness')) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + hsv[1] + '" aria-valuetext="' + esc(svWords(hsv)) + '" style="--h:' + hsv[0] + '"><i style="left:' + hsv[1] + '%;top:' + (100 - hsv[2]) + '%"></i></div>' +
			'<input type="range" class="ldpw-hue" min="0" max="360" step="1" value="' + hsv[0] + '" data-hsl="h" data-f="hsl:h" aria-label="' + esc(t('Hue')) + '">' +
			'<div class="ldpw-ctl"><div class="ldpw-fld ldpw-hexf"><button type="button" class="ldpw-wellb" data-hex-copy data-f="hexcopy" aria-label="' + esc(t('Copy Hex')) + '" title="' + esc(t('Copy Hex')) + '"><span class="ldpw-well" style="background:' + v + '"></span></button><input id="ldpw-hex" data-hex data-f="hex" value="' + v.toUpperCase() + '" spellcheck="false" maxlength="7" autocomplete="off" aria-label="' + esc(named ? t(named.label) : t('Hex')) + '"></div>' +
				(window.EyeDropper ? '<button type="button" class="ldpw-sq" data-act="pipette" data-f="act:pipette" aria-label="' + esc(t('Pick a colour from the page')) + '" title="' + esc(t('Pick a colour from the page')) + '">' + svg(GLYPH.pipette) + '</button>' : '') + '</div>' +
			'<p class="ldpw-cnote" role="status" data-copied-live' + (q ? ' data-ratio title="' + q.toFixed(1) + ':1"' : '') + '>' + esc(cnoteText(door0 ? 'door' : k, v)) + '</p>' +
			(k === 'mutedText' && !door0 && s.handColour && s.handColour(k) && s.clearColour ? '<button type="button" class="ldpw-plain ldpw-cauto" data-act="cauto" data-f="act:cauto">' + esc(t('Back to Automatic')) + '</button>' : '') + /* SOFT TEXT GOES BACK TO FOLLOWING (2026-12-20, Codex): picked by hand it stays; this lets it follow Background and Text again */
			(list.length ? '<p class="ldpw-cgt">' + esc(t(listTitle)) + '</p><div class="ldpw-swatches">' + list.map(function (x) {
				var on = x.hex === v;
				return '<button type="button" class="ldpw-swatch' + (on ? ' is-on' : '') + '" data-hex-pick="' + x.hex + '" data-f="hexpick:' + x.hex + '" aria-pressed="' + on + '" title="' + esc(t(x.label)) + '" style="background:' + x.hex + '"><span class="ldpw-sr">' + esc(t(x.label)) + '</span></button>';
			}).join('') + '</div>' : '') +
		'</div>';
	}
	/* THE HUE A GREY KEEPS (Codex review 12 #3): white, black and every grey have no hue of their own, so the last hue,
	   saturation and brightness set by hand stand for the colour while they still make it */
	var editHsv = null;
	function hsvFor(hex) { var x = editHsv; return x && x.k === editing && hsvToHex(x.h, x.s, x.v) === String(hex).toLowerCase() ? [x.h, x.s, x.v] : hexToHsv(hex); }
	function svWords(hsv) { return t('Saturation') + ' ' + hsv[1] + '% (' + t('left and right') + '), ' + t('Brightness') + ' ' + hsv[2] + '% (' + t('up and down') + ')'; }
	function svSet(h, sat, val) {
		h = Math.max(0, Math.min(360, Math.round(h))); sat = Math.max(0, Math.min(100, Math.round(sat))); val = Math.max(0, Math.min(100, Math.round(val)));
		editHsv = { k: editing, h: h, s: sat, v: val };
		var sv = win.querySelector('[data-sv]'); if (sv) { sv.style.setProperty('--h', h); sv.setAttribute('aria-valuenow', sat); sv.setAttribute('aria-valuetext', svWords([h, sat, val])); var k0 = sv.querySelector('i'); if (k0) { k0.style.left = sat + '%'; k0.style.top = (100 - val) + '%'; } }
		setHex(hsvToHex(h, sat, val), true, true);
	}
	/* HUE, SATURATION AND BRIGHTNESS (the editor's field and strip) */
	function hexToHsv(hex) {
		var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
		var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
		if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
		h = Math.round(h * 60); if (h < 0) h += 360;
		return [h, Math.round(mx ? d / mx * 100 : 0), Math.round(mx * 100)];
	}
	function hsvToHex(h, sat, val) {
		sat /= 100; val /= 100;
		var f = function (n) { var k = (n + h / 60) % 6; return val - val * sat * Math.max(0, Math.min(k, 4 - k, 1)); };
		return '#' + [f(5), f(3), f(1)].map(function (x) { return ('0' + Math.round(x * 255).toString(16)).slice(-2); }).join('');
	}
	/* The editor's own parts follow a colour at once, without a rebuild, while a slider is held. */
	function paintEditor(hex, fromSlider, keepHue) {
		if (!win || !editing) return;
		win.querySelectorAll('.ldpw-cpop .ldpw-well, [data-edit="' + editing + '"] .ldpw-well').forEach(function (w) { w.style.background = hex; });
		var hv = win.querySelector('[data-edit="' + editing + '"] .ldpw-hexv'); if (hv) hv.textContent = hex.toUpperCase();
		var hx = win.querySelector('[data-hex]'); if (hx && document.activeElement !== hx) hx.value = hex.toUpperCase();
		var hsv = hsvFor(hex), sv = win.querySelector('[data-sv]'), hue = win.querySelector('.ldpw-cpop [data-hsl="h"]');
		if (keepHue && sv) hsv[0] = +sv.style.getPropertyValue('--h') || hsv[0]; /* a grey has no hue of its own: the strip keeps where it stands */
		if (sv) { sv.style.setProperty('--h', hsv[0]); sv.setAttribute('aria-valuenow', hsv[1]); sv.setAttribute('aria-valuetext', svWords(hsv)); var knob = sv.querySelector('i'); if (knob) { knob.style.left = hsv[1] + '%'; knob.style.top = (100 - hsv[2]) + '%'; } }
		if (hue && !fromSlider) hue.value = hsv[0];
		cnotePaint(hex, false);
	}


	/* ===== TYPE ===== */
	var WEIGHT_LABEL = { thin: 'Thin', extralight: 'Extra Light', light: 'Weight Light', regular: 'Regular', medium: 'Medium', semibold: 'Semi Bold', bold: 'Bold', extrabold: 'Extra Bold', black: 'Black' };
	var WEIGHT_NUMBER = { thin: 100, extralight: 200, light: 300, regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900 };
	/* THE SEVEN ROLES' STEPS (2026-10-02, lab/the-typography-roles.html): named, few, and `normal` is the theme's own */
	var LINE_WORD = { tight: 'Tight', snug: 'Snug', normal: 'Normal', relaxed: 'Relaxed', loose: 'Loose' };
	var LETTER_WORD = { tighter: 'Tighter', tight: 'Tight', normal: 'Normal', wide: 'Wide', wider: 'Wider', widest: 'Widest' };
	var ALIGN = [['default', 'Left'], ['center', 'Centre'], ['right', 'Right']];
	var FACE_GROUPS = [['sans', 'Sans Serif'], ['serif', 'Serif'], ['mono', 'Monospaced'], ['pixel', 'Pixel'], ['display', 'Display']]; /* the lab's names */
	var FOLLOW = { body: 'Same as reading text', 'interface': 'Same as interface' };
	/* the article from the top down, then the site's furniture */
	var ROLE_GROUPS = [['Text', ['title', 'headings', 'body', 'quote', 'meta', 'code', 'interface']]]; /* ONE SECTION (0.30.1, Manuel: "I'm not sure if we need a whole new section for just one thing"): Site held Interface alone */
	function roles() { return (host && host.settings && host.settings.roles) || []; }
	function roleMeta(id) { return roles().filter(function (r) { return r.id === id; })[0] || { id: id, label: id, dials: [] }; }
	function weightWord(w) { return t(WEIGHT_LABEL[w] || w); }
	function fitWeight(list, w) { if (!list.length || list.indexOf(w) !== -1) return w; return list.reduce(function (a, b) { return Math.abs(WEIGHT_NUMBER[b] - WEIGHT_NUMBER[w]) < Math.abs(WEIGHT_NUMBER[a] - WEIGHT_NUMBER[w]) ? b : a; }); } /* the engine's own rule (presets.js fitWeight) */
	function faceName(id) { if (FOLLOW[id]) return t(FOLLOW[id]); if (!id) return t('Theme Monospace'); if (id === 'host') return (St().hostFontName && St().hostFontName()) || t('Theme font'); /* the theme's own face by its name, never the word host (the bug hunt, 2026-12-06) */ var f = St().faces(id).filter(function (x) { return x.id === id; })[0]; return f ? f.label : id; }
	/* the font a role really wears, a follower's leader's (the lab names the face, "Newsreader · Semi Bold") */
	function realFace(id) { for (var i = 0; i < 3 && FOLLOW[id]; i++) id = St().type(id).font; return FOLLOW[id] ? 'inter' : id; }
	/* WHAT READERS DOWNLOAD (the lab's line under Fonts): the font files the page draws its text with now, as the browser counts them.
	   ONLY WHAT IS DRAWN NOW (Manuel, 2026-10-07: Soft said "2 fonts, 5 files, 468 KB: heavy" where a reader gets 3 files,
	   317 KB): the line added every file the tab had fetched whose name held one of the style's faces, so an Inter italic
	   left from a style tried earlier, a latin-ext cut or the panel's own copy of Inter all counted. Now a file counts only
	   when its @font-face names a family and slant that some text outside the panel is set in. */
	function fontCost() {
		var drawn = {}, rules = {}, files = [], fams = {};
		var fam = function (v) { return String(v || '').split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase(); };
		var slant = function (v) { return /italic|oblique/.test(v || '') ? 'italic' : 'normal'; };
		try {
			[].forEach.call(document.body.querySelectorAll('*'), function (el) {
				if (el.closest('#ldp-window, .reading-panel, .architrave-panel-opener, #wpadminbar')) return;
				var own = [].some.call(el.childNodes, function (n) { return 3 === n.nodeType && /\S/.test(n.nodeValue); });
				if (!own || !el.getClientRects().length) return;
				var cs = getComputedStyle(el); drawn[fam(cs.fontFamily) + '|' + slant(cs.fontStyle)] = 1;
			});
			var walk = function (list, base) { [].forEach.call(list || [], function (r) {
				if (r.cssRules) { walk(r.cssRules, base); return; }
				if (!(window.CSSFontFaceRule && r instanceof CSSFontFaceRule)) return;
				var key = fam(r.style.getPropertyValue('font-family')) + '|' + slant(r.style.getPropertyValue('font-style'));
				(r.style.getPropertyValue('src').match(/url\(\s*["']?[^"')]+/g) || []).forEach(function (u) {
					try { rules[new URL(u.replace(/^url\(\s*["']?/, ''), base).href.split('?')[0]] = key; } catch (e) { /* not an address */ }
				});
			}); };
			[].forEach.call(document.styleSheets, function (sh) { try { walk(sh.cssRules, sh.href || location.href); } catch (e) { /* another site's sheet */ } });
			files = performance.getEntriesByType('resource').filter(function (e) {
				var key = rules[e.name.split('?')[0]];
				if (!key || !drawn[key]) return false;
				fams[key.split('|')[0]] = 1; return true;
			});
		} catch (e) { /* no timing */ }
		var kb = Math.round(files.reduce(function (a, e) { return a + (e.decodedBodySize || e.encodedBodySize || e.transferSize || 0); }, 0) / 1024);
		return { fonts: Object.keys(fams).length, files: files.length, kb: kb };
	}
	function navRow(attrs, lb, val, sub) {
		return '<button type="button" class="ldpw-r ldpw-navrow" ' + attrs + '><span class="ldpw-lb">' + esc(lb) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="ldpw-val">' + esc(val) + '</span><span class="ldpw-chev" aria-hidden="true"></span></button>';
	}
	function swBtn(attr, on, lb, off) { return '<button type="button" class="ldpw-tog" role="switch" aria-checked="' + !!on + '" ' + attr + ' data-f="' + attr.replace(/[="]/g, '') + '" aria-label="' + esc(lb) + '"' + (off ? ' disabled' : '') + '><span aria-hidden="true"></span></button>'; }
	/* THE TYPE PAGE, as the prototype's: the two fonts, then the roles in two boxes, each with the face and weight it is set in */
	/* THE TYPE PAGE AS TEXT TABS (2026-12-10, lab/vibetiles-pieces.html 8, the reference's): the seven roles are tabs, the chosen
	   one's dials under them in three groups (Font, Size and spacing, Look); then the two fonts and the paragraphs. A role is a
	   tab, never a page of its own: Reading text is the one at first. */
	function typeRoles() { var s = St(); return roles().map(function (r) { return r.id; }).filter(function (id) { return !s.gone('role:' + id); }); }
	function typePage() {
		var s = St(), body = s.type('body'), ui = s.type('interface'), ids = typeRoles();
		if (!role || ids.indexOf(role) === -1 || s.dead('role:' + role)) role = ids.filter(function (id) { return id === 'body' && !s.dead('role:' + id); })[0] || ids.filter(function (id) { return !s.dead('role:' + id); })[0] || null;
		var fc = fontCost();
		var out = '<div class="ldpw-rtabs" role="tablist" aria-label="' + esc(t('Type')) + '">' + ids.map(function (id) {
			var on = id === role, off = s.dead('role:' + id);
			return '<button type="button" class="ldpw-rtab' + (on ? ' is-on' : '') + '" role="tab" id="ldpw-rtab-' + id + '" aria-controls="ldpw-rpanel" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-role="' + id + '" data-f="role:' + id + '"' + (off ? ' disabled' : '') + '>' + esc(t(roleMeta(id).label)) + '</button>';
		}).join('') + '</div>';
		if (role) out += '<div class="ldpw-rpanel" role="tabpanel" id="ldpw-rpanel" aria-labelledby="ldpw-rtab-' + role + '">' + rolePage() + '</div>';
		out += gtitle(t('Fonts')) + box(navRow('data-font="body" data-f="font:body"', t('Reading font'), faceName(body.font)) + navRow('data-font="interface" data-f="font:interface"', t('Interface font'), faceName(ui.font))) +
			(fc.files && fc.kb ? '<p class="ldpw-hint' + (fc.kb > 400 ? ' is-warn' : '') + '">' + esc(t(fc.kb > 400 ? 'Readers download {fonts}, {files}, {kb} KB: heavy, pages open more slowly on phones.' : 'Readers download {fonts}, {files}, {kb} KB.').replace('{fonts}', fc.fonts === 1 ? t('1 font') : t('{n} fonts').replace('{n}', fc.fonts)).replace('{files}', fc.files === 1 ? t('1 file') : t('{n} files').replace('{n}', fc.files)).replace('{kb}', fc.kb)) + '</p>' : '');
		/* PARAGRAPHS ON THE TYPE PAGE (2026-10-06, the whole-panel pass C1, Manuel: "go with your recommendations"): nobody looks for a
		   drop cap inside a font role; Pages and Books keep paragraph layout beside the fonts. They stood on Reading text's page. */
		/* THE SLIMMER WINDOW (2026-12-08, the keep/cut audit): Justified text and Hyphens are one row, Text edge; Drop cap,
		   its height and Opening sentence one row, Opening paragraph (they fought over the same paragraph). Drop cap font left. */
		out += gtitle(t('Paragraphs')) + box(pickRow('textEdge') + pickRow('opening') + pickRow('paragraphs'));
		return out;
	}
	/* A ROLE'S DIALS (2026-10-02; under its tab since 2026-12-10): every role the same shape, in three groups. The font, the
	   weight and italic; the size, the line spacing and the letter spacing; capitals, the alignment and colour where it has
	   them. No parts: what a role styles is said under the tabs. */
	function rolePage() {
		var s = St(), r = roleMeta(role), v = s.type(role), has = function (d) { return s.typeDials(role).indexOf(d) !== -1; };
		var P = 'roles.' + role + '.', face = realFace(v.font), weights = s.weights(face), italic = s.hasItalic(face);
		var fv = FOLLOW[v.font] ? t(v.font === 'interface' ? 'Interface font' : 'Reading font') + ' · ' + faceName(face) : faceName(v.font); /* the lab's: "Reading font · Newsreader" */
		/* Italic and Capitals only on the roles that keep them (2026-12-08): italic on Title, Headings, Quotes and Small text,
		   capitals on Title, Headings, Small text and Interface */
		var look = (has('capitals') ? row(t('Capitals'), swBtn('data-rset="capitals"', v.capitals, t('Capitals'))) : '') +
			(has('align') ? row(t('Alignment'), seg('align', v.align || 'default', ALIGN.map(function (a) { return [a[0], t(a[1])]; }), t('Alignment'))) : '') +
			(has('colour') ? row(t('Colour'), pop('rolecolour', t('Colour'), v.colour, [['text', t('Text')], ['mutedText', t('Soft text')], ['accent', t('Accent')]].concat([['own', t('Own Colour…'), false, s.roleColour ? (v.colour === 'own' ? s.roleColour(role) : '#ff9f0a') : '']]), function (id) {
				s.setType(role, 'colour', id); if (id === 'own') editing = 'colours.{side}.' + role;
			}, function (id) { return id === 'own' ? s.roleColour(role) : ''; })) : ''); /* the lab's: a well only for an own colour; Text and Accent are words */
		return (r.where ? '<p class="ldpw-hint">' + esc(t(r.where)) + '</p>' : '') +
			gtitle(t('Font')) + box(navRow('data-font="' + role + '" data-f="font:' + role + '"', t('Font'), fv) +
				(weights.length ? stepSlider(P + 'weight', t('Weight'), weights.map(function (w) { return { id: w, label: weightWord(w) + ' ' + WEIGHT_NUMBER[w] }; }), v.weight, function (id) { s.setType(role, 'weight', id); })
					: row(t('Weight'), '<span class="ldpw-val">' + esc(weightWord(v.weight)) + '</span>', '', 'is-off')) +
				(has('italic') ? row(t('Italic'), swBtn('data-rset="italic"', italic && v.italic, t('Italic'), !italic), italic ? '' : esc(t('This font has no italic')), italic ? '' : 'is-off') : '')) + /* why it is grey (2026-10-05, the audit) */
			gtitle(t('Size and spacing')) + box((s.dead('size:' + role) ? row(t('Size'), '<span class="ldpw-val">' + esc(v.px + ' px') + '</span>', '', 'is-off') : stepSlider(P + 'size', t('Size'), s.sizesShown(role).map(function (x) { return { id: x.id, label: x.px + ' px' }; }), v.size, function (id) { s.setType(role, 'size', id); }, '0')) +
				(has('lineHeight') ? stepSlider(P + 'lineHeight', t('Line spacing'), s.typeLines.map(function (id) { return { id: id, label: t(LINE_WORD[id]) }; }), v.lineHeight, function (id) { s.setType(role, 'lineHeight', id); }, 'normal') : '') +
				stepSlider(P + 'letterSpacing', t('Letter spacing'), s.typeLetters.map(function (id) { return { id: id, label: t(LETTER_WORD[id]) }; }), v.letterSpacing, function (id) { s.setType(role, 'letterSpacing', id); }, 'normal')) +
			(look ? gtitle(t('Look')) + box(look) : '');
	}
	/* THE CATEGORY LINE'S OWN SIZE left (2026-12-08): the category line follows Small text's size again (liftSlim drops categorySize). */
	/* THE FONT LIST, as a page: a search on top, the anchors a role may follow, the faces in their groups, in the panel's own type */
	/* EVERY NAME IN THE WINDOW'S OWN TYPE (2026-12-16, Manuel: "a clean list in our normal font"): a name stood in its own face only
	   once the page had loaded it, so the list came out mixed, and some faces drew far smaller than the rest. The page shows the
	   chosen one at once. */
	var fontGet = {}; /* a library face while it is fetched ('busy') and once it is on the site ('got') */
	function fontPage() {
		var s = St(), cur = s.type(fontFor).font, q = fontq.toLowerCase();
		var faces = s.faces(cur).filter(function (f) { return !q || f.label.toLowerCase().indexOf(q) !== -1; });
		function frow(id, lb, says) { var on = id === cur; return '<button type="button" class="ldpw-r ldpw-navrow ldpw-frow" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-face="' + esc(id) + '" data-f="face:' + esc(id) + '"><span class="ldpw-lb">' + esc(lb) + '</span>' + (says ? '<span class="ldpw-says">' + esc(says) + '</span>' : '') + (on ? '<span class="ldpw-fcheck" aria-hidden="true">✓</span>' : '') + '</button>'; } /* the lab's: the check at the end */
		var follower = fontFor !== 'body' && fontFor !== 'interface' && fontFor !== 'code';
		var out = '<label class="ldpw-search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg><input type="search" data-fontq data-f="fontq" placeholder="' + esc(t('Search Fonts')) + '" aria-label="' + esc(t('Search Fonts')) + '" value="' + esc(fontq) + '" autocomplete="off" spellcheck="false"></label>';
		if (follower && !q) out += gtitle(t('Same as')) + box(frow('body', t('Reading text'), faceName(realFace('body'))) + frow('interface', t('Interface'), faceName(realFace('interface')))); /* a group with its title as the fonts have (2026-12-16, Manuel: the two ran into the list), and the font each one wears */
		if (fontFor === 'code' && !q) out += box(frow('', t('Theme Monospace')));
		/* THE FONTS ON THE SITE FIRST, THEN THE LIBRARY (2026-09-28, the lab's): a library face not fetched yet is
		   listed apart with Get; getting it fetches its files once, and it then stands with Use */
		var F = s.fonts, lib = F && F.can() ? F.library() : [], away = function (f) { return lib.indexOf(f.id) !== -1 && f.id !== cur && (!F.have(f.id) || !!fontGet[f.id]); }; /* one just fetched stays where it was got, saying Use */
		var onSite = faces.filter(function (f) { return !away(f); }), library = faces.filter(away);
		var shown = 0;
		function groups(list, get) {
			var html = '';
			FACE_GROUPS.concat([['', 'Other']]).forEach(function (g) { /* always in the same order (2026-12-16): the chosen font's group stood first, so the list moved about with every choice */
				var mine = list.filter(function (f) { return g[0] ? f.group === g[0] : FACE_GROUPS.every(function (x) { return x[0] !== f.group; }); });
				if (!mine.length) return;
				shown += mine.length;
				html += gtitle(t(g[1])) + box(mine.map(function (f) { return get ? getRow(f) : frow(f.id, f.label); }).join(''));
			});
			return html;
		}
		function getRow(f) {
			var st = fontGet[f.id], label = st === 'got' ? t('Use') : st === 'busy' ? '' : t('Get');
			return '<div class="ldpw-r ldpw-getrow"><span class="ldpw-lb">' + esc(f.label) + '</span>' +
				'<button type="button" class="ldpw-get' + (st === 'busy' ? ' is-busy' : st === 'got' ? ' is-got' : '') + '" data-fontget="' + esc(f.id) + '" data-f="fontget:' + esc(f.id) + '"' + (st === 'busy' ? ' disabled aria-busy="true"' : '') + ' aria-label="' + esc((st === 'got' ? t('Use') : t('Get')) + ': ' + f.label) + '">' + (st === 'busy' ? '<i class="ldpw-ring" aria-hidden="true"></i>' : esc(label)) + '</button></div>';
		}
		out += groups(onSite, false);
		if (library.length) {
			out += '<p class="ldpw-gtitle ldpw-libtitle">' + esc(t('Font Library')) + ' <small>· ' + esc(t('{n} more, fetched the first time a style uses one').replace('{n}', library.length)) + '</small></p>' + groups(library, true);
		}
		if (F && F.can() && !q) out += '<button type="button" class="ldpw-plain ldpw-prune" data-act="fontprune" data-f="act:fontprune">' + esc(t('Remove Unused Fonts…')) + '</button><p class="ldpw-hint">' + esc(t('Removes the downloaded fonts no style uses. The fonts that come with the plugin stay.')) + '</p>';
		return out + (shown ? '' : '<p class="ldpw-hint">' + esc(t('No results')) + '</p>');
	}

	/* ===== LAYOUT, CORNERS AND LINES, PICTURES, EFFECTS: switches, and under each what it unfolds ===== */
	var LEVEL_WORD = { space: { xcompact: 'Extra compact', compact: 'Compact', standard: 'Standard', spacious: 'Spacious', xspacious: 'Extra spacious' },
		/* Between sections in words beside Space (2026-12-20, Codex): Space moves the whole scale, so a size in px would lie; the
		   words say how far this one gap stands from where Space puts it */
		spaceSections: { '40': 'Much less', '48': 'Less', '64': 'Standard', '80': 'More', '96': 'Much more', '128': 'Most' } };
	var PICK_WORD = {
		fadeedges: { bottom: 'Bottom', sides: 'Sides and bottom', all: 'All sides' },
		corners: { small: 'Small', medium: 'Medium', large: 'Large', xlarge: 'Very large' },
		linestyle: { solid: 'Solid', dashed: 'Dashed', dotted: 'Dotted' },
		categories: { below: 'Below title', above: 'Above title', hidden: 'Hidden' },
		links: { both: 'Coloured and underlined', coloured: 'Coloured', underlined: 'Underlined', bold: 'Bold line', wash: 'Marked' },
		buttonShape: { match: 'Like the cards', pill: 'Pill' },
		primaryButton: { filled: 'Filled', tinted: 'Tinted', outlined: 'Outlined', text: 'Text only' },
		secondaryButton: { filled: 'Filled', tinted: 'Tinted', gray: 'Grey', outlined: 'Outlined', text: 'Text only' },
		tertiaryButton: { filled: 'Filled', tinted: 'Tinted', outlined: 'Outlined', text: 'Text only' },
		tags: { text: 'Text only', filled: 'Filled', tinted: 'Tinted', outlined: 'Outlined' },
		currentItem: { gray: 'Grey', filled: 'Filled', outlined: 'Outlined', bold: 'Bold' },
		linewidth: { '1': '1 px', '2': '2 px', '3': '3 px', '5': '5 px' },
		cards: { filled: 'Filled', outlined: 'Outlined', raised: 'Raised' },
		quotes: { indented: 'Indented', plain: 'Plain', sideLine: 'Side line', filled: 'Filled' },
		fields: { filled: 'Filled', outlined: 'Outlined', raised: 'Raised' },
		pictures: { plain: 'As they are', bw: 'Black & white', sepia: 'Sepia', duo: 'Tinted', accent: 'Duotone', grain: 'Grain', warm: 'Sun-warmed', hidden: 'Hidden' },
		pictureFilter: { none: 'As they are', grayscale: 'Black & white', sepia: 'Sepia', tinted: 'Tinted', duotone: 'Duotone', hidden: 'Hidden' },
		pictureFrame: { none: 'None', plain: 'Plain' },
		pictureEdge: { none: 'None', line: 'Line', shadow: 'Shadow' },
		textEdge: { ragged: 'Ragged', hyphens: 'Ragged with hyphens', justified: 'Justified' },
		opening: { off: 'Plain', dropcap2: 'Drop cap, 2 lines', dropcap3: 'Drop cap, 3 lines', dropcap4: 'Drop cap, 4 lines', big: 'Big first paragraph' },
		framepattern: { plain: 'Plain', dots: 'Dots', checker: 'Checkerboard' },
		capface: { text: 'Text font', bold: 'Text font, bold', fraunces: 'Fraunces', title: 'Title font' }, hyphenate: { auto: 'With justified text', few: 'Long words only', any: 'Wherever possible', off: 'Never' }, paragraphs: { spaced: 'Spaced', indented: 'Indented' }, piccorners: { cards: 'Like the cards', square: 'Square' }, pictureshadow: { off: 'Off', soft: 'Soft' }, widefigures: { off: 'Off', on: 'On' }, subcolour: { title: 'Like the title', ink: 'Text' }
	};
	/* THE EXTRAS' DETAILS, their words by full path (effects.<effect>.<detail>: "colour" means something else in each) */
	var FX_COLOUR = { light: 'Light', second: 'Second light', accent: 'Accent', ink: 'Ink' };
	var FX_NAME = {}; /* the effects' names; none since the clean-up (2026-10-02) */
	var FX_WORD = {}; /* the effects' details' words; none since the clean-up (2026-10-02) */
	Object.keys(FX_WORD).forEach(function (k) { PICK_WORD['effects.' + k] = FX_WORD[k]; });
	var LEVEL_ORDER = ['filled', 'tinted', 'outlined', 'text']; /* the prototype's order, loud to quiet; four looks since 2026-12-08 (shadow and gray left) */
	var PICK_ORDER = { fadeedges: ['bottom', 'sides', 'all'], corners: ['small', 'medium', 'large', 'xlarge'], primaryButton: LEVEL_ORDER, secondaryButton: ['filled', 'tinted', 'gray', 'outlined', 'text'] /* gray is Other's rest, the theme's own */, tertiaryButton: LEVEL_ORDER, tags: ['filled', 'tinted', 'outlined', 'text'], links: ['coloured', 'underlined', 'both', 'bold', 'wash'] /* bold, Poster's (0.15.38); wash, Risograph's, never offered here until the sweep (2026-10-06) */, cards: ['filled', 'outlined', 'raised'], quotes: ['plain', 'indented', 'sideLine', 'filled'] };
	var GUEST_REST = { tags: 'text', currentItem: 'gray', quotes: 'indented', cards: 'filled', fields: 'filled' }; /* on another theme the rest is the theme's own tags and mark, so it says so */
	/* a strength under its switch, its stops the list's, in words where the list's numbers say nothing */
	function levelRow(key, unit, sub) {
		var x = setting(key) || {}, s = St();
		return stepSlider(key, label(key), (x.steps || x.choices || []).map(function (id) { return { id: id, label: LEVEL_WORD[key] ? t(LEVEL_WORD[key][id] || id) : id + unit }; }), String(s.get(key)), function (id) { if (key === 'lineLength') dkLineOn = true; s.set(key, id); }, String(x.def), sub);
	}
	function pickRow(key, bare, plain) {
		var x = setting(key) || {}, s = St(), words = PICK_WORD[key] || {};
		var list = (PICK_ORDER[key] || x.choices || []).filter(function (id) { return !((key === 'categories' && id === 'above' || key === 'opening' && id === 'big') && s.guest() && s.get(key) !== id); }); /* above the title and the big first paragraph are Architrave's alone; a style that says it keeps its word */
		var items = list.map(function (id) { return [id, s.guest() && GUEST_REST[key] === id ? t('As the theme') : /(px| %)$/.test(words[id] || '') ? words[id] : t(words[id] || id)]; });
		/* A VALUE THIS THEME NEVER DRAWS (2026-12-08, the code review): an imported style that says Big first paragraph (or the
		   categories above the title) keeps its word on another theme, but the menu says it does nothing here and cannot be chosen again */
		var gone = s.guest() && (key === 'opening' && s.get(key) === 'big' || key === 'categories' && s.get(key) === 'above');
		if (gone) items = items.map(function (x) { return x[0] === s.get(key) ? [x[0], x[1] + ' (' + t('not on this theme') + ')', true] : x; });
		/* EVERY LOOK DRAWS WHATEVER THE LINES (2026-10-05): cards, quotes and fields each do what their name says. */
		if (LOOK_DRAW[key] && !plain) return looksRow(key, items); /* `plain`: the one-line row of a group's page (2026-12-18) */
		if (key === 'corners' || key === 'linewidth') return stepSlider(key, label(key), items.map(function (x) { return { id: x[0], label: x[1] }; }), s.get(key), function (id) { s.set(key, id); }, String(x.def)); /* amounts are sliders (decided 2026-09-27) */
		if (bare) return pop(key, label(key), s.get(key), items, function (id) { s.set(key, id); });
		return row(label(key), pop(key, label(key), s.get(key), items, function (id) { s.set(key, id); }), gone ? esc(t('This theme does not draw it; choose another')) : ROW_NOTE[key] ? esc(t(ROW_NOTE[key])) : '', gone ? 'is-off' : '');
	}
	/* A LOOK IS CHOSEN BY SEEING IT (the prototype's lookRow, decided 2026-09-27: drawn looks stay): every
	   choice drawn small on the page's own paper, in its ink and its button colour, the chosen one ringed.
	   draw: button (the levels), tag, link, chosen (menus and tabs), surface (cards), picture, frame, fade */
	var LOOK_DRAW = { pictureFilter: 'picture', pictureFrame: 'frame', primaryButton: 'button', secondaryButton: 'button', tertiaryButton: 'button', tags: 'tag', links: 'link', currentItem: 'chosen', cards: 'surface', pictureframe: 'frame', picturefade: 'fade', quotes: 'quote', fields: 'field', pictures: 'picture', framepattern: 'frame', fadeedges: 'fade' };
	var LOOK_SHORT = { shadow: 'Shadow', text: 'Text' };
	/* A LINE UNDER A ROW WHOSE NAME IS NOT ENOUGH (2026-10-06, the whole-panel pass B1): what it touches, in a few words */
	var ROW_NOTE = { textEdge: 'The right edge of paragraphs', opening: 'How an article’s first paragraph begins', borderStrength: 'How dark the lines are', pictureEdge: 'For white pictures on a white page' };
	var LOOK_NOTE = { primaryButton: 'The main action, like Subscribe', secondaryButton: 'A second choice next to it', tertiaryButton: 'Small actions, like Share', links: 'In the text', currentItem: 'The page you are on, the tab that is open', cards: 'Cards, coloured boxes and fields', fields: 'Search, comment and sign-up fields', quotes: 'Quotations in an article', pictureFilter: 'Every picture on the site', pictureFrame: 'A mat around each picture' }; /* the prototype's line under a row */ /* a level's look under its small picture, short */
	var PIC_FILTER = { plain: 'none', bw: 'grayscale(1)', sepia: 'sepia(.85) contrast(1.05)', duo: 'grayscale(1) sepia(1) saturate(1.6) hue-rotate(175deg) brightness(.95)', accent: 'grayscale(1) contrast(1.2) sepia(.6) hue-rotate(200deg) saturate(2.2)', grain: 'contrast(1.1) saturate(.85)', warm: 'sepia(.18) saturate(1.12) contrast(1.02)' };
	function lookColours() {
		var s = St(), ink = s.colour('ink'), paper = s.colour('paper'), accent = s.colour('accent'), who = s.get('buttonColour');
		var btn = who === 'text' ? ink : who === 'own' ? s.colour('button') : accent;
		/* THE CARD WRITES LIKE THE BUTTON (2026-10-09, Manuel: "on the button the text is white but on the little image in the
		   panel it's dark on blue"): the real button's writing follows presets.js writingOn since 0.56.2 (lighter of paper/ink
		   on a dark fill, darker on a light one); the Filled card kept the older whichever-contrasts-more rule, which put the
		   dark paper on Still's blue. One rule now; the old one stays only where the host has none. */
		var on = (s.writingOn && s.writingOn(btn, paper, ink)) || (s.contrast(btn, paper) >= s.contrast(btn, ink) ? paper : ink);
		/* --ll: THE PAGE'S OWN LINE GREY (2026-10-06, Manuel: the quote's side line was purple here and grey on the site):
		   the theme draws a quote's side line in --border-strong; a theme without it gets ink a third into the paper */
		var line = getComputedStyle(document.documentElement).getPropertyValue('--border-strong').trim() || 'color-mix(in oklab, ' + ink + ' 32%, ' + paper + ')';
		return '--lp:' + paper + ';--li:' + ink + ';--la:' + accent + ';--lb:' + btn + ';--lo:' + on + ';--ll:' + line;
	}
	/* the drawings know the engine's own words for the surfaces (2026-10-03) */
	var SURFACE_DRAW = { pictureFilter: { none: 'plain', grayscale: 'bw', tinted: 'duo', duotone: 'accent' }, pictureFade: { none: 'off' }, cards: { filled: 'flat', outlined: 'box' }, quotes: { indented: 'indent', sideLine: 'line', filled: 'box' }, fields: { filled: 'flat', outlined: 'box' } };
	function lookPic(draw, id) {
		if (draw === 'button' || draw === 'tag') return '<i class="ldpw-lv" data-lk="' + id + '">' + (draw === 'tag' ? 'Tag' : 'Aa') + '</i>';
		if (draw === 'link') return '<i class="ldpw-dln" data-ln="' + id + '">link</i>';
		if (draw === 'chosen') return '<i class="ldpw-dch" data-ch="' + id + '"><b>One</b><u>Two</u></i>';
		if (draw === 'surface') return '<i class="ldpw-dsf" data-sf="' + id + '"><b></b><b></b></i>';
		/* A FIELD IS ONE ROW, NOT A CARD (0.56.37; Manuel's go, 2026-10-11, on the Cards and Fields rows showing the same three
		   pictures): a glyph and one line, the search pill's shape, in the same three materials. */
		if (draw === 'field') return '<i class="ldpw-dsf ldpw-dfi" data-sf="' + id + '"><b></b><b></b></i>';
		if (draw === 'quote') return '<i class="ldpw-dq" data-q="' + id + '">“Aa”</i>';
		if (draw === 'picture') return id === 'hidden' ? '<i class="ldpw-dpic is-hid">' + esc(t('Show')) + '</i>' : '<i class="ldpw-dpic' + (id === 'dither' || id === 'pixel' ? ' is-px' : id === 'halftone' ? ' is-ht' : '') + '" style="filter:' + (PIC_FILTER[id] || 'none') + '"></i>';
		if (draw === 'frame') return '<i class="ldpw-dpic ldpw-dfr" data-fr="' + id + '"></i>';
		if (draw === 'fade') return '<i class="ldpw-dpic ldpw-dfd" data-fd="' + id + '"></i>';
		return '';
	}
	/* A SWITCH AND ITS PICK AS ONE ROW OF LOOKS, as the prototype draws them: None (or Off) first, then each pattern or edge */
	var PAIR = { pictureframe: { pick: 'framepattern', off: 'none', label: 'Frame', offWord: 'None' }, picturefade: { pick: 'fadeedges', off: 'off', label: 'Fade first picture', offWord: 'Off' } };
	function pairLooks(key) {
		var s = St(), p = PAIR[key], words = PICK_WORD[p.pick] || {}, x = setting(p.pick) || {};
		var list = [[p.off, t(p.offWord)]].concat((PICK_ORDER[p.pick] || x.choices || []).map(function (id) { return [id, t(words[id] || id)]; }));
		return looksRow(key, list, null, s.get(key) ? s.get(p.pick) : p.off, t(p.label));
	}
	function setPair(key, v) {
		var s = St(), p = PAIR[key];
		if (v === p.off) { if (s.get(key)) s.set(key, false); return; }
		if (s.get(p.pick) !== v) s.set(p.pick, v);
		if (!s.get(key)) s.set(key, true);
	}
	function looksRow(key, list, words, value, name, extra) {
		var s = St(), v = value !== undefined ? value : s.get(key), draw = LOOK_DRAW[key], lb = name || label(key), level = draw === 'button' || draw === 'tag';
		var name = (list.filter(function (x) { return x[0] === v; })[0] || [v, v])[1];
		var n = MARKED[key] && value === undefined ? onPage(key).length : -1; /* how many of them this page has (MARKS) */
		var dot = LOOK_NOTE[key] ? ' · ' : '';
		var count = n < 0 ? '' : n ? dot + '<button type="button" class="ldpw-onpage" data-onpage="' + key + '" data-f="onpage:' + key + '">' + esc(t(n === 1 ? '1 on this page' : '{n} on this page').replace('{n}', n)) + '</button>' : dot + esc(t('None on this page'));
		return '<div class="ldpw-r ldpw-lvrow"' + (n < 0 ? '' : ' data-mark="' + key + '"') + '><div class="ldpw-top"><span class="ldpw-lb">' + esc(lb) + (LOOK_NOTE[key] || count ? '<small>' + (LOOK_NOTE[key] ? esc(t(LOOK_NOTE[key])) : '') + count + '</small>' : '') + '</span><span class="ldpw-val">' + esc(name) + '</span></div>' +
			'<div class="ldpw-looks' + (list.length !== 6 ? ' is-n' + list.length : '') + '" data-looks="' + esc(key) + '" role="radiogroup" aria-label="' + esc(lb) + '" style="' + esc(lookColours()) + '">' + list.map(function (x) {
				var on = x[0] === v, nm = level && LOOK_SHORT[x[0]] ? t(LOOK_SHORT[x[0]]) : key === 'links' && x[0] === 'both' ? t('Both') : x[1];
				return '<button type="button" class="ldpw-lk' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" data-look="' + key + '" data-v="' + esc(x[0]) + '" data-f="look:' + key + ':' + esc(x[0]) + '"><span class="ldpw-sw8" aria-hidden="true">' + lookPic(draw, x[2] || (SURFACE_DRAW[key] || {})[x[0]] || x[0]) + '</span><span class="ldpw-nm">' + esc(nm) + '</span></button>';
			}).join('') + '</div>' + (extra || '') + '</div>';
	}
	function moreButton() { return '<button type="button" class="ldpw-more" aria-expanded="' + more + '" data-act="more" data-f="act:more">' + esc(t(more ? 'Show Less' : 'Show More')) + '</button>'; }
	function hint(w) { return '<p class="ldpw-hint">' + esc(t(w)) + '</p>'; }
	/* A SWITCH AND ITS STRENGTH AS ONE SLIDER (the prototype's, decided 2026-09-27: amounts are sliders):
	   the first stop is Off, the switch; every stop after it is on at that strength. The two saved names stay. */
	function offSlider(sw, lvl, lb, unit, sub, dead, offWord) {
		var s = St(), x = setting(lvl) || {};
		dead = dead || s.dead('option:' + sw);
		var stops = [{ id: 'off', label: t(offWord || 'Off') }].concat((x.steps || []).map(function (id) { return { id: id, label: LEVEL_WORD[lvl] ? t(LEVEL_WORD[lvl][id] || id) : id + unit }; }));
		return stepSlider(sw, lb, stops, s.get(sw) ? String(s.get(lvl)) : 'off', function (id) {
			if (id === 'off') { if (s.get(sw)) s.set(sw, false); return; }
			if (String(s.get(lvl)) !== id) s.set(lvl, id);
			if (!s.get(sw)) s.set(sw, true);
		}, String(x.def), sub, lvl, dead);
	}
	/* LINES as the prototype's one scale: Off, Hairline (fine lines at 1), 1, 2, 3 and 5 */
	/* CORNERS AND LINES IN CSS'S WORDS (2026-10-03, lab/the-corners-and-lines.html): each row one saved key,
	   None first. Lines: None, Hairline, then the widths; Corners: None (square), then each size. */
	function linesSlider() {
		var s = St(), stops = [{ id: 'none', label: t('None') }, { id: 'hairline', label: t('Hairline') }].concat(['1', '2', '3', '5'].map(function (id) { return { id: id, label: id + ' px' }; }));
		return stepSlider('borderWidth', t('Lines'), stops, s.get('borderWidth'), function (id) { s.set('borderWidth', id); }, 'none', t('Rows, buttons and outlined boxes'));
	}
	function cornersSlider(bare) {
		var s = St(), words = PICK_WORD.corners;
		var stops = [{ id: 'none', label: t('Square') }].concat(PICK_ORDER.corners.map(function (id) { return { id: id, label: t(words[id]) }; }));
		/* THE THEME'S OWN CORNERS (2026-12-21, presets.js radiusTheme): Original and a copy of it on another theme start there. The
		   thumb waits on Medium and the value says "Theme's own"; any step picked is that size, Medium too (a press where the thumb
		   already stands takes it), and the value goes back to the theme's own. */
		var v = s.get('radius'), own = v === 'theme', themed = own || (s.radiusTheme && s.radiusTheme()); /* by what the style is, not by its saved value: a copy saved at Medium still goes back (Codex) */
		var html = stepSlider('radius', t('Corners'), stops, own ? 'medium' : v, function (id) { s.set('radius', id); }, 'medium', bare ? '' : t('Of cards, buttons, fields and pictures'), '', false, own ? t('Theme’s own') : '', themed ? !own : undefined);
		if (themed) { STOP.radius.back = function () { s.set('radius', 'theme'); }; STOP.radius.theme = own; }
		return html;
	}
	/* THE HIGHLIGHTER, ONE OF THE SEVEN (2026-10-03): Off, the five pens, or a colour of your own */
	/* THE GREY PEN FIRST (the owner, 2026-12-10, Original "super neutral"): the date's own shade on each side, the engine's
	   pen "muted"; its day colour stands for the pair here, the engine writes the night's (presets.js NEUTRAL_PEN) */
	var PENS = { muted: '#5e5d59', yellow: '#fff347', green: '#b4f07c', pink: '#ffb0d8', blue: '#a4d8ff', orange: '#ffc46e' };
	function highlightRow() {
		var s = St(), h = s.highlight ? s.highlight() : '', now = !h ? 'off' : Object.keys(PENS).filter(function (n) { return PENS[n] === h; })[0] || 'own';
		var items = [['off', t('None')]].concat(Object.keys(PENS).map(function (id) { return [id, t(MARKER_WORD[id]), false, PENS[id]]; }), [['own', t('Own Colour…'), false, now === 'own' ? h : '#ffd60a']]);
		return row(label('colours.{side}.highlight'), pop('highlight', label('colours.{side}.highlight'), now, items, function (id) {
			if (id === 'off') { s.setHighlight(''); return; }
			if (id === 'own') { if (now === 'off') s.setHighlight('#ffd60a'); editing = 'colours.{side}.highlight'; return; }
			s.setHighlight(PENS[id]);
		}, function (v) { return v === 'off' ? 'transparent' : h; }), esc(t('Marked words and selected text')));
	}
	/* THE LAYOUT TAB (2026-12-15, Manuel: Design says how it looks, Layout where things stand): the whole site's own choices, never a
	   style's, so they are in no record, tweak, undo step or export, and a style never moves them. Its first one is where the
	   navigation stands. The theme offers it (window.architraveHostOptions) and saves it; where nothing is offered (another
	   theme, its frame off, a visitor trying the window) there is no tab. `site-layout`, not `layout`: that word is the old
	   style section's (Codex). A PICK IS A LOOK, SAVE PUTS IT ON THE SITE: the preview is asked for the page with ?nav= and shows
	   it there; readers see nothing until Save. The pick waits through a reload of the tab. */
	var SITE_LAYOUT = 'site-layout', NAV_WORD = { left: 'Left', right: 'Right', top: 'Top', bottom: 'Bottom' }, SEARCH_WORD = { start: 'Start', end: 'End', hidden: 'Hidden' }, NAV_WIDE = 1024; /* the navigation is the phone's under 1010 */
	var navBusy = false, navStale = false, navAgain = false, navTimer = 0, navPick = null, srchPick = null, navGen = 0;
	/* WHAT STANDS ON THE SITE (2026-12-23, Manuel: "if someone wants to have a really clean interface"): the theme offers its parts
	   as Show or Hide (window.architraveHostOptions, ARCHITRAVE_PANEL_HOST 5); an older theme offers none and the group is not drawn.
	   Picked, previewed and saved with the navigation and the search: one Save for the page. */
	var SITE_ROWS = [['showSettings', 'Settings button', 'Text size, light and dark; you always keep it'], ['showShare', 'Share buttons', 'Copy URL and .md'], ['showComments', 'Comments', 'Icons, counts, comments and the form'], ['showContents', 'Contents button', 'The list of an article’s headings'], ['showFocus', 'Focus button', 'Hides everything around the text'], ['showAuthor', 'Author', 'Name, picture and bio under a post'], ['showNeighbours', 'Previous and next post', 'The two cards at the end of a post'], ['showRelated', 'Related posts', 'The list from Jetpack under a post']];
	var SITE_NAMES = SITE_ROWS.map(function (x) { return x[0]; }).concat('readerSide', 'nameFace', 'nameSize'), sitePick = {}; /* readerSide: which side readers see (2026-12-23) */
	try { sitePick = JSON.parse(sessionStorage.getItem('ldp-site-picks') || '{}') || {}; } catch (e) { sitePick = {}; }
	function siteKeep() { try { if (Object.keys(sitePick).length) sessionStorage.setItem('ldp-site-picks', JSON.stringify(sitePick)); else sessionStorage.removeItem('ldp-site-picks'); } catch (e) { /* private window */ } }
	try { navPick = sessionStorage.getItem('ldp-nav-pick'); srchPick = sessionStorage.getItem('ldp-search-pick'); } catch (e) { /* private window */ }
	function navOffer() {
		if (!STEP1 || !host || host.reader || RD() || TRY() || !host.siteOption || !host.siteOption('frame')) return null;
		var o = host.siteOption('navPosition'); return o && o.choices.length > 1 ? o : null;
	}
	/* the pick that differs from what is saved, or null */
	function navTry() { var o = navOffer(); return o && navPick && navPick !== o.value && o.choices.some(function (c) { return c.id === navPick; }) ? navPick : null; }
	/* WHERE THE SEARCH STANDS (2026-12-21, Manuel with Codex, the Layout walk-through): the theme already offered and kept it, the
	   window did not show it. With the site name at the start, or with More at the end; a look in the preview until Save, as the
	   navigation, and one Save for both. Only beside the navigation: with the frame off there is no Layout tab. */
	function srchOffer() { if (!navOffer()) return null; var o = host.siteOption('navSearch'); return o && o.choices.length > 1 ? o : null; }
	function srchTry() { var o = srchOffer(); return o && srchPick && srchPick !== o.value && o.choices.some(function (c) { return c.id === srchPick; }) ? srchPick : null; }
	function srchPos() { var o = srchOffer(); return srchTry() || (o ? o.value : ''); }
	function siteOffer(n) { if (!navOffer()) return null; var o = host.siteOption(n); return o && o.choices.length > 1 ? o : null; }
	function siteTry(n) { var o = siteOffer(n), p = sitePick[n]; return o && p && p !== o.value && o.choices.some(function (c) { return c.id === p; }) ? p : null; }
	function siteVal(n) { var o = siteOffer(n); return siteTry(n) || (o ? o.value : ''); }
	var nameMoved = false;
	/* the title's font and size go out together, as the window shows them: the size at rest depends on the font (2026-12-24) */
	function namePair() { if (!siteOffer('nameFace') || !siteOffer('nameSize') || !(siteTry('nameFace') || siteTry('nameSize'))) return null; return { nameFace: siteVal('nameFace'), nameSize: siteVal('nameSize') }; }
	function siteTake(n, v) {
		var o = siteOffer(n); if (!o || navBusy) return;
		if (v === o.value) delete sitePick[n]; else sitePick[n] = v;
		/* the serif starts at Large: at Small its letters are too thin; the sans takes that back, a size the owner presses is the owner's (2026-12-24) */
		if (n === 'nameSize') nameMoved = false;
		else if (n === 'nameFace' && siteOffer('nameSize')) {
			if (v === 'titles' && siteVal('nameSize') === 'small') { sitePick.nameSize = 'large'; nameMoved = true; }
			else if (v !== 'titles' && nameMoved) { delete sitePick.nameSize; nameMoved = false; }
		}
		siteKeep(); if (n === 'readerSide') siteSide(); else navShow();
	}
	/* the page and its preview turn to the side readers will see; Automatic gives the owner's own side back. The preview wears the page's side, so nothing is loaded for it */
	function siteSide() { var s = St(); if (s && s.showSide) { s.showSide(siteVal('readerSide')); if (dkStage) dockSides(); } }
	/* a preview stands for a place of the navigation, of the search and what stands on the site, together */
	function placeRest() { return srchPos() + '|' + SITE_ROWS.map(function (x) { return siteVal(x[0]); }).concat(siteVal('nameFace'), siteVal('nameSize')).join(); }
	function placeKey(pos) { return pos + '|' + placeRest(); }
	function navKey() { return placeKey(navPos()); }
	function navPicked() { return !!(navTry() || srchTry() || SITE_NAMES.some(siteTry)); }
	function navShow() { clearTimeout(navTimer); if (dkFrames.some(function (f) { return f._pos === navKey() && f._there; })) dockAsk(); else navTimer = setTimeout(dockAsk, 220); } /* the arrow keys walk past a place without loading it */
	function navTake(v) {
		var o = navOffer(); if (!o || navBusy) return;
		navPick = v === o.value ? null : v;
		try { if (navPick) sessionStorage.setItem('ldp-nav-pick', navPick); else sessionStorage.removeItem('ldp-nav-pick'); } catch (e) { /* private window */ }
		navShow();
	}
	function srchTake(v) {
		var o = srchOffer(); if (!o || navBusy) return;
		srchPick = v === o.value ? null : v;
		try { if (srchPick) sessionStorage.setItem('ldp-search-pick', srchPick); else sessionStorage.removeItem('ldp-search-pick'); } catch (e) { /* private window */ }
		navShow();
	}
	function navCommit() {
		var on = navPicked();
		return '<button type="button" class="ldpw-blue ldpw-commit' + (on || navBusy ? '' : ' is-quiet') + '" data-act="navsave" data-f="act:navsave"' + (on && !navBusy ? '' : ' disabled') + '>' + (on || navBusy ? '' : svg(GLYPH.check)) + esc(navBusy ? t('Saving…') : on ? t('Save') : t('Saved')) + '</button>';
	}
	function navSave() {
		var v = navTry(), w = srchTry(), more = SITE_NAMES.filter(siteTry); if ((!v && !w && !more.length) || navBusy) return;
		clearTimeout(navTimer); dockAsk(); /* pressed before the preview was asked: it is asked now, or it would go on showing the old place */
		navBusy = true; navGen++; render(); /* an answer to a question asked before this save no longer counts */
		var both = {}; if (v) both.navPosition = v; if (w) both.navSearch = w; more.forEach(function (n) { both[n] = siteTry(n); }); var pair = namePair(); if (pair) { both.nameFace = pair.nameFace; both.nameSize = pair.nameSize; }
		host.setSiteOptions(both).then(function (j) { /* one question for both: the site keeps both or neither (Codex) */
			navBusy = false; navStale = true;
			/* the site answers with all it keeps: a place saved in another window meanwhile is taken over here too (Codex) */
			[[navOffer(), j && j[(navOffer() || {}).key]], [srchOffer(), j && j[(srchOffer() || {}).key]]].concat(SITE_NAMES.map(function (n) { var o = siteOffer(n); return [o, o && j && j[o.key]]; })).forEach(function (x) { if (x[0] && x[1] && x[0].value !== x[1] && x[0].choices.some(function (c) { return c.id === x[1]; })) x[0].value = x[1]; });
			if (dockOn) dockAsk();
			if (v) { navPick = null; try { sessionStorage.removeItem('ldp-nav-pick'); } catch (e) { /* private window */ } }
			if (w) { srchPick = null; try { sessionStorage.removeItem('ldp-search-pick'); } catch (e) { /* private window */ } }
			more.forEach(function (n) { delete sitePick[n]; }); siteKeep();
			done(t('Saved'));
			if (dockOn || phone()) render('[data-seg="sitenav"][aria-checked="true"]'); else if (!navAgain) navReload(open); /* closed while it was saving: it stays closed; a phone shows its own menu: there is nothing new to load */
			if (navAgain) navAsk();
		}, function () { navBusy = false; failed(); render('[data-act="navsave"]'); if (navAgain) navAsk(); });
	}
	/* the page under the preview still stands as it was loaded: it is read again when it comes into sight, the window with it */
	function navReload(again) {
		if (!navStale) return false;
		navStale = false;
		try { if (again) sessionStorage.setItem('ldp-window-reopen', section); } catch (e) { /* the window stays closed after the reload */ }
		var u = new URL(window.location.href), had = u.searchParams.has('nav'); u.searchParams.delete('nav'); /* the theme's own ?nav= would outrank what was saved (review 10 #9) */
		if (had) window.location.replace(u.toString()); else window.location.reload();
		return true;
	}
	/* SAVED IN ANOTHER WINDOW OF THIS BROWSER (2026-12-17, Codex): "Saved" here went on naming the place before, and it could not be
	   chosen again. This window takes the new one over; its page is read again when it next comes into sight. */
	window.addEventListener('storage', function (e) { if (/^ldp-site-(nav|show|reader|name)/.test(e.key || '') && e.newValue) { if (navBusy) navAgain = true; else navAsk(); } });
	/* saved elsewhere after this page was read, before its window was first opened */
	try { if (['navPosition', 'navSearch'].concat(SITE_NAMES).some(function (k) { return +(localStorage.getItem('ldp-site-' + k) || '').split('|')[1] > performance.timeOrigin; })) setTimeout(navAsk, 600); } catch (e) { /* private window */ }
	/* the site is asked, not the other window: of two saves at once, the site knows which came last */
	/* TWO QUESTIONS AT ONCE (2026-12-21, Codex): only the last one asked counts, or an older answer arriving late put the place
	   before back. A place saved elsewhere while this window was closed marks its page as old, so the next time it comes into
	   sight (undocked, closed, made wide) it is read again; before, that was forgotten and the old place showed. */
	function navAsk() {
		navAgain = false;
		if (!navOffer() || !host.askSiteOptions) return;
		var gen = ++navGen;
		host.askSiteOptions().then(function (a) {
			if (gen !== navGen) return; /* a later question, or a save, is on its way: its answer counts */
			if (navBusy) { navAgain = true; return; }
			var moved = false;
			[[navOffer(), a.navPosition, 'nav'], [srchOffer(), a.navSearch, 'search']].concat(SITE_NAMES.map(function (n) { return [siteOffer(n), a[n], n]; })).forEach(function (x) {
				var o = x[0], v = x[1]; if (!o || v == null || o.value === v || !o.choices.some(function (c) { return c.id === v; })) return;
				o.value = v; moved = true;
				if (x[2] !== 'nav' && x[2] !== 'search') { if (sitePick[x[2]] === v) { delete sitePick[x[2]]; siteKeep(); } return; }
				if (x[2] === 'nav' ? navPick === v : srchPick === v) { if (x[2] === 'nav') navPick = null; else srchPick = null; try { sessionStorage.removeItem('ldp-' + x[2] + '-pick'); } catch (er) { /* private window */ } }
			});
			if (!moved) { navLate(); return; }
			navStale = true;
			if (!open) return; /* a page somebody reads or writes in is not loaded again under them */
			if (dockOn) { dockAsk(); render(); } else if (phone()) render(); else navReload(true);
		}, function () { if (gen === navGen) navLate(); }); /* no answer: it stays as it was */
	}
	function navLate() { if (navStale && !navBusy && !dockOn && !phone()) navReload(open); } /* this window's own save still waits for its page */
	/* saved on a phone, whose page shows its own menu, then made wide (a tablet turned): the page is read again there */
	window.addEventListener('resize', function () { if (navStale && !navBusy && !dockOn && !phone()) navReload(open); });
	/* the pages that hold nothing of a style: the site's Layout, the window's own two. No Undo, no Save, no style shortcut there */
	function noStyle() { var id = current().id; return id === SITE_LAYOUT || id === 'settings' || id === 'button'; }
	function siteLayoutPage() {
		var o = navOffer(), q = srchOffer(); if (!o) return '';
		var busy = function (h) { return h.replace(/ data-seg="/g, (navBusy ? ' disabled' : '') + ' data-seg="'); }; /* no other pick while one is being saved */
		/* ONE LINE A ROW, AS DESIGN (2026-12-21): the name and its note on the left, the choices on the right */
		/* A NOTE ONLY WHEN IT MATTERS (2026-12-21, Manuel: the line under the rows "feels a little bit off ... out of context";
		   Codex): the group says once, under its title, what a narrow preview or a phone does not show, or, beside a page that is
		   not the preview, that a pick waits for Save. Otherwise no line. The first row is Position: Navigation stood twice. */
		var narrow = phone() || (dockOn ? dkSize === 'phone' || dkSize === 'tablet' : !window.matchMedia('(min-width: 1010px)').matches); /* the page itself below the theme's breakpoint shows its phone menu (Codex) */
		var note = narrow ? t('These settings apply to the desktop menu.') : !dockOn && navPicked() ? t('Save to see your changes.') : '';
		return '<section class="ldpw-dgroup" aria-label="' + esc(t('Navigation')) + '">' + gtitle(t('Navigation')) + (note ? '<p class="ldpw-hint ldpw-gnote">' + esc(note) + '</p>' : '') + box(
			row(t('Position'), busy(seg('sitenav', navPos(), o.choices.map(function (c) { return [c.id, t(NAV_WORD[c.id] || c.label)]; }), t('Where the navigation stands'))), esc(t('Where the navigation stands'))).replace('<small>', '<small class="ldpw-about">') +
			(q ? row(t('Search'), busy(seg('sitesearch', srchPos(), q.choices.map(function (c) { return [c.id, t(SEARCH_WORD[c.id] || c.label)]; }), t('Where the search stands'))), esc(t('Beside the site name or beside More'))).replace('<small>', '<small class="ldpw-about">') : '')) + '</section>' + siteNameGroup(busy) + siteReaderGroup(busy) + siteShowGroup(busy);
	}
	/* the site title's font and size (2026-12-24): the theme's settings, as everything on this page */
	function siteNameGroup(busy) {
		var about = function (h) { return h.replace('<small>', '<small class="ldpw-about">'); };
		var rows = (siteOffer('nameFace') ? about(row(t('Font'), busy(seg('site:nameFace', siteVal('nameFace'), [['menu', t('Sans')], ['titles', t('Serif')]], t('Font'))), esc(t('As in the menu, or as in the post titles')))) : '') +
			(siteOffer('nameSize') ? row(t('Size'), busy(seg('site:nameSize', siteVal('nameSize'), [['small', t('Small')], ['medium', t('Medium')], ['large', t('Large')]], t('Size')))) : '');
		return rows ? '<section class="ldpw-dgroup" aria-label="' + esc(t('Site title')) + '">' + gtitle(t('Site title')) + box(rows) + '</section>' : '';
	}
	function siteReaderGroup(busy) {
		if (!siteOffer('readerSide')) return '';
		return '<section class="ldpw-dgroup" aria-label="' + esc(t('Light and Dark')) + '">' + gtitle(t('Light and Dark')) + box(row(t('Readers see'), busy(seg('site:readerSide', siteVal('readerSide'), [['auto', t('Auto')], ['light', t('Light')], ['dark', t('Dark')]], t('Readers see'))), esc(t('Auto follows each reader’s system'))).replace('<small>', '<small class="ldpw-about">')) + '</section>';
	}
	function siteShowGroup(busy) {
		var rows = SITE_ROWS.map(function (x) {
			return siteOffer(x[0]) ? row(t(x[1]), busy(seg('site:' + x[0], siteVal(x[0]), [['hide', t('Off')], ['show', t('On')]], t(x[1])).replace('class="ldpw-seg"', 'class="ldpw-seg ldpw-onoff"')), esc(t(x[2]))).replace('<small>', '<small class="ldpw-about">') : '';
		}).join('');
		return rows ? '<section class="ldpw-dgroup" aria-label="' + esc(t('Show on the Site')) + '">' + gtitle(t('Show on the Site')) + box(rows) + '</section>' : '';
	}
	/* PREVIEW AS READER KEEPS THE PAGE'S OWN QUESTION (review 10 #8): ?p=1, ?s=…, ?page_id= are the page; only the window's own words go */
	function asReaderUrl() {
		var u = new URL(window.location.href); u.hash = '';
		['ldp-window', 'ldp-try', 'ldp-dock'].forEach(function (k) { u.searchParams.delete(k); });
		u.searchParams.set('ldp-as-reader', '1'); return u.toString();
	}
	/* THE BUTTONS PAGE: the colour and corners, the three levels, the tags, links and menus. NO PREVIEW ON TOP (2026-10-06,
	   lab/the-preview-explains.html, Manuel: "go with your recommendation"): the page behind the window is the preview,
	   and each row draws its looks; hovering a row outlines its parts on the page (MARKS below). */
	function buttonsPage() {
		var s = St(), ink = s.colour('ink');
		/* the buttons' corners went to Corners and lines (Pill buttons), Tags match buttons left (2026-12-08) */
		return box(popRow('buttonColour', BUTTON_WORD, function (v) { return v === 'text' ? ink : s.colour(v === 'own' ? 'button' : 'accent'); })) +
			gtitle(t('Levels')) + box(pickRow('primaryButton') + pickRow('secondaryButton') + (s.guest() ? '' : pickRow('tertiaryButton'))) +
			gtitle(t('Tags, Links and Menus')) + box(pickRow('tags') + pickRow('links') + pickRow('currentItem')) +
			hint('A theme’s buttons and an AI’s buttons are sorted into the three levels by what they are.');
	}
	/* THE PICTURES, ONE KEY PER ROW (2026-10-03, lab/the-pictures.html): the frame and the fade are one row of looks each, None first */
	function looksOf(key) { var words = PICK_WORD[key] || {}, x = setting(key) || {}; return (x.choices || Object.keys(words)).map(function (id) { return [id, t(words[id] || id)]; }); }
	/* THE PICTURES PAGE (2026-12-20, Manuel: every group gets its page, the settings come back one at a time, each checked
	   against the rest; Codex: Dim in dark and Frame width first, they touch no shape). Only rows that are shown are drawn, so a
	   setting comes back by its `shown` alone. One line a row, as Design. Frame width stays in sight, off, while there is no frame. */
	function picturesPage() {
		var s = St(), look = s.get('pictureFilter'), hidden = look === 'hidden', frameOn = !hidden && s.get('pictureFrame') !== 'none';
		var about = function (h, note) { return note ? h.replace('<small>' + esc(t(note)) + '</small>', '<small class="ldpw-about">' + esc(t(note)) + '</small>') : h; };
		var rows = '';
		if (shownKey('pictureFilter')) rows += looksRow('pictureFilter', ((PICK_ORDER.pictureFilter || (setting('pictureFilter') || {}).choices) || []).map(function (id) { return [id, t((PICK_WORD.pictureFilter || {})[id] || id)]; }), null, undefined, undefined, look === 'none' || hidden || !shownKey('colourOnHover') ? '' : row(label('colourOnHover'), sw('colourOnHover', s.get('colourOnHover'), label('colourOnHover')), esc(t('The picture shows its colours under the pointer')), 'ldpw-nest'));
		if (shownKey('pictureFrame')) rows += about(designRow('pictureFrame', 'Frame', 'A mat around each picture'), hidden ? '' : 'A mat around each picture');
		if (shownKey('frameWidth')) { var fx = setting('frameWidth') || {}; rows += about(stepSlider('frameWidth', label('frameWidth'), (fx.steps || []).map(function (id) { return { id: id, label: id + ' px' }; }), String(s.get('frameWidth')), function (id) { s.set('frameWidth', id); }, String(fx.def), t('How wide the mat is'), undefined, !frameOn), 'How wide the mat is'); }
		if (shownKey('dimInDark') && !hidden) rows += about(row(t('Dim in dark'), onoff('dimInDark', !!s.get('dimInDark'), label('dimInDark')), esc(t('A little darker on the dark side'))), 'A little darker on the dark side');
		if (shownKey('pictureEdge') && !hidden && !s.guest()) rows += pickRow('pictureEdge');
		return '<section class="ldpw-dgroup" aria-label="' + esc(t('Pictures')) + '">' + box(rows) + '</section>';
	}
	/* THE SPACE AND SHAPE PAGE (2026-12-20, Manuel with Codex): two settings back, each touching one thing only. Between sections
	   refines one kind of gap under Space; Boxes is the fill, line or shadow of cards, coloured boxes and fields, never their corner.
	   Space first, then Shape, as the group's name. One line a row, as Design. */
	var SHAPE_KEYS = ['space', 'spaceSections', 'radius', 'cards'];
	function shapePage() {
		var one = function (k, lb, note) { if (!shownKey(k)) return ''; var h = k === 'cards' ? lbRow('cards', lb) : designRow(k, lb, note); return note ? h.replace('<small>' + esc(t(note)) + '</small>', '<small class="ldpw-about">' + esc(t(note)) + '</small>') : h; };
		var grp = function (title, rows) { rows = rows.join(''); return rows ? '<section class="ldpw-dgroup" aria-label="' + esc(t(title)) + '">' + gtitle(t(title)) + box(rows) + '</section>' : ''; };
		return grp('Space', [one('space', 'Space', 'Room between the parts'), one('spaceSections', 'Between sections', 'Room between the bigger parts')]) +
			grp('Shape', [one('radius', 'Corners', 'Cards, buttons and pictures'), one('cards', 'Boxes', '')]);
	}
	/* THE COLOUR PAGE (2026-12-20, Manuel with Codex): the side looked at on top, each side has its colours; then the four that
	   colour the words and their page. Soft text came back alone: dates, captions and small facts, already followed on other themes;
	   picked by hand it says when it does not read and can follow again. Ground, Cards, the highlighter and the role colours stay out. */
	var COLOUR_KEYS = ['colours.{side}.background', 'colours.{side}.text', 'colours.{side}.mutedText', 'colours.{side}.accent'];
	var COLOUR_ROWS = { 'colours.{side}.background': ['Background', 'The page behind the text'], 'colours.{side}.text': ['Text', 'Reading text and headings'], 'colours.{side}.mutedText': ['Soft text', 'Dates, captions, small facts'], 'colours.{side}.accent': ['Accent', 'Used by links and buttons'] };
	function colourPage() {
		var s = St(), view = dockOn ? '' : row(t('Preview Side'), seg('view', viewWant || s.view(), [['auto', t('Auto')], ['light', t('Light')], ['dark', t('Dark')]], t('Preview Side')), esc(t('Each side has its colours'))).replace('<small>', '<small class="ldpw-about">');
		var rows = COLOUR_KEYS.filter(shownKey).map(function (k) { var x = COLOUR_ROWS[k]; return designRow(k, x[0], x[1]).replace('<small>' + esc(t(x[1])) + '</small>', '<small class="ldpw-about">' + esc(t(x[1])) + '</small>'); }).join('');
		return '<section class="ldpw-dgroup" aria-label="' + esc(t('Colour')) + '">' + box(view + rows) + '</section>';
	}
	/* DESIGN, STEP ONE'S ONE PAGE (the owner, 2026-12-11): the ten settings in five groups, roomy, each with at most one short line
	   under its name. The rows are the old pages' own builders, so a row does here what it did there. Which settings show is
	   plugin/settings.json's `shown` (window.php hands it over); a group whose rows are all hidden is left out. */
	var DESIGN_GROUPS = [
		['Colour', [['colours.{side}.background', 'Background', 'The page behind the text'], ['colours.{side}.text', 'Text', 'Reading text and headings'], ['colours.{side}.accent', 'Accent', 'Used by links and buttons']]], /* buttons may have their own colour (Codex, 2026-12-20) */
		['Type', [['roles.body.font', 'Reading font', 'What people read'], ['roles.headings.font', 'Heading font', 'Headings in the text'], ['roles.body.size', 'Text size', 'Of the reading text'], ['lineLength', 'Line length', 'Letters per line']]],
		['Space and Shape', [['space', 'Space', 'Room between the parts'], ['radius', 'Corners', 'Cards, buttons and pictures']]], /* one group until either grows (2026-12-15): a title over a single row of the same word said nothing. "Layout" until that day: the word is kept for the page where things are placed; Line length went to Type, it is about reading */
		['Pictures', [['pictureFrame', 'Frame', 'A mat around each picture']]],
		['Links and Buttons', [['links', 'Links in text', 'How a link looks in the writing']]] /* links are on every page, so they lead the group on Design; the rest is on its page (2026-12-18, Manuel with Codex) */
	];
	/* A GROUP'S OWN PAGE (2026-12-15, Manuel: Design stays a short overview, "a structure that won't be an endless row"): a group
	   with more to set opens from its title. Two levels, never three; no door until something is behind it; about ten settings a
	   page. Type is the first: which text at the top, then its font, weight and size. The rows on Design are the same settings. */
	var PICTURE_KEYS = ['pictureFilter', 'colourOnHover', 'pictureFrame', 'frameWidth', 'dimInDark', 'pictureEdge'];
	var GROUP_PAGES = { colour: { name: 'Colour', keys: COLOUR_KEYS, page: function () { return colourPage(); } }, shape: { name: 'Space and Shape', keys: SHAPE_KEYS, page: function () { return shapePage(); } }, pictures: { name: 'Pictures', keys: PICTURE_KEYS, page: function () { return picturesPage(); } }, buttons: { name: 'Links and Buttons', keys: ['buttonColour', 'primaryButton', 'secondaryButton', 'tertiaryButton', 'tags', 'links', 'currentItem'], page: function () { return buttonsGroupPage(); } }, type: { name: 'Type', who: [['body', 'Reading text'], ['headings', 'Headings']], rows: [['font', 'Font', 'The typeface of this text'], ['weight', 'Weight', 'How light or bold it is'], ['size', 'Size', 'Of this text'], ['lineHeight', 'Line spacing', 'Room between the lines'], ['letterSpacing', 'Letter spacing', 'Room between the letters']] } }; /* LINE AND LETTER SPACING BACK (2026-12-20, Manuel with Codex): each on the text it serves, Line spacing on Reading text, Letter spacing on Headings (settings.json shown); every step moves from the theme's own, Normal leaves it untouched */
	function inArea() { return STEP1 && area && GROUP_PAGES[area] && section !== 'styles' && current().id === DESIGN && St() && St().editable() ? area : null; }
	function buttonsHas(key) { return GROUP_PAGES.buttons.keys.indexOf(key) !== -1 && shownKey(key) && !(key === 'tertiaryButton' && St() && St().guest()); } /* Quiet is not drawn on another theme */
	function picturesHas(key) { return PICTURE_KEYS.indexOf(key) !== -1 && shownKey(key) && !(key === 'pictureEdge' && St() && St().guest()); }
	function colourHas(key) { return COLOUR_KEYS.indexOf(key) !== -1 && shownKey(key); } /* the {side} form only: the rows' own names */
	function shapeHas(key) { return SHAPE_KEYS.indexOf(key) !== -1 && shownKey(key); }
	function areaOf(key) { return colourHas(key) ? 'colour' : buttonsHas(key) ? 'buttons' : picturesHas(key) ? 'pictures' : shapeHas(key) ? 'shape' : areaHas(key) ? 'type' : null; }
	function areaHas(key) { var p = String(key || '').split('.'), g = GROUP_PAGES.type; if (GROUP_PAGES.buttons.keys.indexOf(key) !== -1) return buttonsHas(key); if (PICTURE_KEYS.indexOf(key) !== -1) return picturesHas(key); if (SHAPE_KEYS.indexOf(key) !== -1) return shapeHas(key); if (COLOUR_KEYS.indexOf(key) !== -1) return colourHas(key); return p[0] === 'roles' && g.who.some(function (w) { return w[0] === p[1]; }) && g.rows.some(function (x) { return x[0] === p[2]; }) && shownKey(key); }
	function onDesignPage(key) { return DESIGN_GROUPS.some(function (g) { return g[1].some(function (x) { return x[0] === key; }); }); }
	/* LINKS AND BUTTONS (2026-12-18, Manuel with Codex): what a visitor follows, in two groups by what the owner sees on the site.
	   Buttons by the common words, Primary, Secondary and Tertiary (Squarespace's and Wix's), each with a small example in
	   its look, so the names are clear on a page without that button. Each row's menu ends in Show on Page. One line a row. */
	var LB_NAME = { links: 'Links in text', tags: 'Tags', currentItem: 'Current page in menu', buttonColour: 'Colour', primaryButton: 'Primary buttons', secondaryButton: 'Secondary buttons', tertiaryButton: 'Tertiary buttons' };
	function buttonsGroupPage() {
		var s = St(), one = function (k) { return lbRow(k, LB_NAME[k]); };
		var grp = function (title, keys) { return '<section class="ldpw-dgroup" aria-label="' + esc(t(title)) + '">' + gtitle(t(title)) + box(keys.map(one).join('')) + '</section>'; };
		return grp('Links', ['links', 'tags', 'currentItem']) + grp('Buttons', ['buttonColour', 'primaryButton', 'secondaryButton'].concat(s.guest() ? [] : ['tertiaryButton']));
	}
	/* a row of this page: its name, and the menu of its looks with Show on Page at its foot when the page has one */
	var LOOK_KEYS = ['primaryButton', 'secondaryButton', 'tertiaryButton'];
	function lbRow(key, name) {
		var s = St();
		var h = key === 'buttonColour' ? designRow('buttonColour') : pickRow(key, false, true);
		var m = MENU[key], n = onPage(partsOf(key)).length;
		if (m) {
			if (n) m.items = m.items.concat([null, ['@onpage', t('Show on Page') + (n > 1 ? ' (' + n + ')' : '')]]);
			var pick = m.pick; m.pick = function (id) { if (id === '@onpage') { showParts(partsOf(key)); return; } pick(id); };
		}
		if (LOOK_KEYS.indexOf(key) !== -1) h = h.replace('<button type="button" class="ldpw-pop"', '<button type="button" class="ldpw-pop ldpw-pop-look"').replace(/(data-menu="[^"]+"[^>]*>)/, '$1' + lookChip(s.get(key)));
		return h.replace(/<span class="ldpw-lb">[^<]*/, '<span class="ldpw-lb">' + esc(t(name))).replace(/<small>/, '<small class="ldpw-about">');
	}
	/* the small example: Aa in the button's look, filled with the button's colour */
	function lookChip(look) {
		var s = St(), v = s.get('buttonColour'), c = v === 'text' ? s.colour('ink') : s.colour(v === 'own' ? 'button' : 'accent') || s.colour('accent');
		var rs = pageDoc().defaultView.getComputedStyle(pageDoc().documentElement), on = (v === 'text' ? rs.getPropertyValue('--surface-base') : (v === 'own' && rs.getPropertyValue('--button-contrast').trim()) || rs.getPropertyValue('--accent-contrast')).trim() || '#ffffff'; /* the writing the site's own button wears (Codex) */
		return '<i class="ldpw-chip is-' + esc(String(look || 'filled')) + '" style="--chip:' + esc(c) + ';--chip-on:' + esc(on) + '" aria-hidden="true">Aa</i>';
	}
	function partsOf(key) { return key === 'buttonColour' ? 'primaryButton' : key; } /* the colour fills the primary buttons (Codex) */
	function showParts(key) {
		var all = onPage(key); if (!all.length) return;
		var pd = pageDoc(), vh = pd.defaultView.innerHeight, top = function (x) { return x.getBoundingClientRect().top; };
		var W = win.getBoundingClientRect(), low = phone() ? Math.min(vh, W.top) : vh; /* on a phone the sheet covers the foot */
		var seen = all.filter(function (x) { var r = x.getBoundingClientRect(); return r.bottom > 0 && r.top < low; }); /* one in sight is shown where it is; else the nearest (Codex) */
		var first = seen[0] || all.reduce(function (a, x) { return Math.abs(top(x) - vh / 2) < Math.abs(top(a) - vh / 2) ? x : a; }); marksHide(); if (!seen.length) first.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' }); if (first.animate && !still()) first.animate([{ outline: '3px solid currentColor', outlineOffset: '4px' }, { outline: '3px solid transparent', outlineOffset: '4px' }], { duration: 1200 });
	}
	function areaPage() {
		var g = GROUP_PAGES[area];
		if (g.page) return g.page();
		return '<section class="ldpw-dgroup" aria-label="' + esc(t(g.name)) + '">' + seg('typefor', typeFor, g.who.map(function (w) { return [w[0], t(w[1])]; }), t('Which text')) +
			box(g.rows.map(function (x) { var k = 'roles.' + typeFor + '.' + x[0]; return shownKey(k) ? designRow(k, x[1], x[2]).replace('<small>' + esc(t(x[2])) + '</small>', '<small class="ldpw-about">' + esc(t(x[2])) + '</small>') : ''; }).join('') + (typeFor === 'body' && shownKey('lineLength') ? designRow('lineLength', 'Line length', 'Letters per line').replace('<small>' + esc(t('Letters per line')) + '</small>', '<small class="ldpw-about">' + esc(t('Letters per line')) + '</small>') : '')) + (typeFor === 'headings' && shownKey('roles.headings.font') && St().type('title').font === St().type('headings').font ? hint('The post title follows this font while the two match.') : '') + '</section>'; /* said where it happens (Codex, 2026-12-20): Heading font moves the title too, panel-window-wp.js setType */ /* the measure of the reading text stands with it too, as on Design (Codex) */
	}
	/* is a saved name one the window shows now: its entry's `shown` is true, or the roles it is shown for ('roles.body.font') */
	function shownKey(key) {
		var p = String(key).split('.'), x = p[0] === 'roles' ? setting('roles.{role}.' + p[2]) : p[0] === 'colours' ? setting('colours.{side}.' + p[p.length - 1]) : setting(key);
		var sh = x && x.shown;
		return sh === true || (Array.isArray(sh) && p[0] === 'roles' && sh.indexOf(p[1]) !== -1);
	}
	function designRow(key, lb, note) {
		var s = St(), p = key.split('.');
		if (p[0] === 'colours') {
			/* THE OWNER'S PICK STAYS, AND THE WINDOW SAYS WHEN IT DOES NOT READ (2026-12-14, Manuel's rule: a colour chosen by hand is
			   never changed behind the owner's back; what the engine works out is kept readable; a pick too weak to read gets a line
			   here). Text and Accent against the Background of the side shown, 4.5 to 1. */
			var ck = p[p.length - 1], weak = (ck === 'text' || ck === 'accent' || ck === 'mutedText') && s.own(ck) && s.contrast(s.colour(ck), s.colour('background')) < 4.5;
			return wellRow(key, weak ? '<span class="ldpw-weak">' + esc(t('Hard to read')) + '<span class="ldpw-sr"> ' + esc(t('on the background')) + '</span></span>' : esc(t(note)), t(lb)).replace('<small><span class="ldpw-weak"', '<small class="ldpw-weakline"><span class="ldpw-weak"'); /* on the name's own line: a second one pushed every row below it down (2026-12-16) */
		}
		if (p[0] === 'roles' && p[2] === 'font') {
			var v = s.type(p[1]), fv = FOLLOW[v.font] ? t(v.font === 'interface' ? 'Interface font' : 'Reading font') + ' · ' + faceName(realFace(v.font)) : faceName(v.font);
			return navRow('data-font="' + p[1] + '" data-f="font:' + p[1] + '"', t(lb), fv, t(note));
		}
		if (p[0] === 'roles' && p[2] === 'size') {
			var r = s.type(p[1]);
			if (s.dead('size:' + p[1])) return row(t(lb), '<span class="ldpw-val" tabindex="-1" data-landing="' + key + '">' + esc(r.px + ' px') + '</span>', esc(t(note)), 'is-off');
			return stepSlider(key, t(lb), s.sizesShown(p[1]).map(function (x) { return { id: x.id, label: x.px + ' px' }; }), r.size, function (id) { s.setType(p[1], 'size', id); }, '0', t(note));
		}
		if (p[0] === 'roles' && p[2] === 'weight') { /* the weights this font comes in, by name; a font with one weight says it */
			var tv = s.type(p[1]), ws = s.weights(realFace(tv.font)), worn = ws.length ? fitWeight(ws, tv.weight) : 'regular'; /* a font with no weights at all (VT323) has its one regular cut */ /* the weight the page is really set in: a font without the one asked for wears its nearest, and the asked one comes back with a font that has it (Codex) */
			return ws.length > 1 ? stepSlider(key, t(lb), ws.map(function (w) { return { id: w, label: weightWord(w) }; }), worn, function (id) { s.setType(p[1], 'weight', id); }, fitWeight(ws, s.weightRest(p[1])), t(note))
				: row(t(lb), '<span class="ldpw-val" tabindex="-1" data-landing="' + key + '">' + esc(weightWord(worn)) + '</span>', esc(t('This font has one weight')), 'is-off');
		}
		if (p[0] === 'roles' && (p[2] === 'lineHeight' || p[2] === 'letterSpacing')) { /* words, from the theme's own in the middle */
			var sv = s.type(p[1]), lines = p[2] === 'lineHeight', ids = lines ? s.typeLines : s.typeLetters, WD = lines ? LINE_WORD : LETTER_WORD;
			return stepSlider(key, t(lb), ids.map(function (id) { return { id: id, label: t(WD[id]) }; }), sv[p[2]] || 'normal', function (id) { s.setType(p[1], p[2], id); }, 'normal', t(note));
		}
		if (key === 'radius') return cornersSlider(true).replace('<span class="ldpw-lb">' + esc(t('Corners')) + '</span>', '<span class="ldpw-lb">' + esc(t(lb)) + '<small>' + esc(t(note)) + '</small></span>');
		if (key === 'pictureFrame') { var gone = s.get('pictureFilter') === 'hidden', on = !gone && s.get('pictureFrame') !== 'none'; return row(t(lb), onoff('pictureFrame', on, t(lb), gone), esc(t(gone ? 'Pictures are hidden in this style' : note)), gone ? 'is-off' : ''); } /* no frame on pictures nobody sees (review 14 #3), as the Pictures page */
		if (key === 'links') return lbRow('links', lb);
		if (key === 'buttonColour') { var ink = s.colour('ink'); return popRow('buttonColour', BUTTON_WORD, function (v) { return v === 'text' ? ink : s.colour(v === 'own' ? 'button' : 'accent'); }); } /* as on the Buttons page */
		if (key === 'lineLength') return levelRow(key, ' ' + t('letters'), t(note));
		return levelRow(key, '', t(note));
	}
	/* THE NEAREST SHOWN ROW (review 14 #1): a part picked on the page, or a change in the list, whose own setting has no row in
	   step one lands on the row nearest in meaning (a picture on Frame, a title on Heading font, a tag on Accent); where none
	   fits, the page says so in one line instead of opening bare */
	var ACCENT_ROW = 'colours.{side}.accent';
	var NEAR = { cards: 'radius', quotes: 'radius', borderWidth: 'radius', borderStrength: 'radius', buttonShape: 'radius', pictureFilter: 'pictureFrame', frameWidth: 'pictureFrame', pictureEdge: 'pictureFrame', colourOnHover: 'pictureFrame', dimInDark: 'pictureFrame', spaceInside: 'space', spaceItems: 'space', spaceSections: 'space', spaceTitle: 'space', paragraphs: 'space', titleWidth: 'lineLength', pictureWidth: 'lineLength', tags: ACCENT_ROW, links: ACCENT_ROW, primaryButton: ACCENT_ROW, secondaryButton: ACCENT_ROW, tertiaryButton: ACCENT_ROW, currentItem: ACCENT_ROW, buttonColour: ACCENT_ROW };
	var NEAR_COLOUR = { background: 'background', background2: 'background', card: 'background', text: 'text', mutedText: 'text', accent: 'accent', button: 'accent', title: 'text', headings: 'text' };
	var farNote = false; /* the line "That setting comes back in a later step", over Design until the next press */
	function nearKey(path) {
		path = String(path || ''); if (path.indexOf('role:') === 0) path = 'roles.' + path.slice(5) + '.font';
		var p = path.split('.'), k = null;
		if (p[0] === 'colours' && p[p.length - 1] === 'button' && shownKey('buttonColour')) k = 'buttonColour'; /* a hand-set button colour is Own, on Buttons (Codex) */
		else if (p[0] === 'colours') k = shownKey('colours.{side}.' + p[p.length - 1]) ? 'colours.{side}.' + p[p.length - 1] : NEAR_COLOUR[p[p.length - 1]] ? 'colours.{side}.' + NEAR_COLOUR[p[p.length - 1]] : null; /* a colour with a row of its own lands on it (Soft text, 2026-12-20) */
		else if (p[0] === 'roles') k = p[1] === 'title' || p[1] === 'headings' ? 'roles.headings.font' : p[1] === 'body' ? (p[2] === 'size' ? 'roles.body.size' : 'roles.body.font') : null;
		else k = shownKey(path) ? path : NEAR[path] || null;
		if (areaHas(path)) k = path; /* its own row, on Design or on the group's page */
		if (k && GROUP_PAGES.buttons.keys.indexOf(k) !== -1 && !buttonsHas(k)) k = null; /* Quiet on another theme has no row (Codex) */
		return k && shownKey(k) ? k : null;
	}
	function nearCtl(path) {
		var k = nearKey(path); if (!k || !win) return null;
		var sel = k.indexOf('colours.') === 0 ? '[data-edit="' + k + '"]' : k.indexOf('.font') > 0 ? '[data-font="' + k.split('.')[1] + '"]' : '[data-stop="' + k + '"], [data-set="' + k + '"], [data-onoff="' + k + '"] [aria-checked="true"], [data-landing="' + k + '"], [data-menu="' + k + '"]'; /* data-menu: a row that opens a menu (the Buttons page) */ /* data-landing: a row that is off has no control, its value takes the focus (Codex) */
		var c = win.querySelector('.ldpw-scroll :is(' + sel + ')');
		return c && c.disabled ? win.querySelector('.ldpw-scroll [data-onoff="pictureFrame"] [aria-checked="true"]') || c : c; /* Frame width while there is no frame: the Frame switch that wakes it (Codex) */
	}
	/* on Design, drawn: the row nearest to `path` lit and focused, or the line that says it comes later */
	function landNear(path) {
		var nk = nearKey(path), wasArea = area;
		area = nk && !onDesignPage(nk) ? areaOf(nk) : null; /* a row with no place on Design stands on its group's page */
		if (area === 'type') typeFor = nk.split('.')[1];
		if (area || wasArea) render();
		var ctl = nearCtl(path);
		if (!ctl) { farNote = true; render(); var n = win.querySelector('.ldpw-far'); if (n) { n.scrollIntoView({ block: 'nearest' }); n.focus({ preventScroll: true }); } return; }
		var rowEl = ctl.closest('.ldpw-r');
		if (rowEl) { rowEl.scrollIntoView({ block: 'center' }); rowEl.classList.remove('is-glow'); void rowEl.offsetWidth; rowEl.classList.add('is-glow'); }
		ctl.focus({ preventScroll: true });
	}
	/* a title with a page behind it is the press that opens it, with the one small arrow that says so */
	function groupTitle(name) {
		var id = Object.keys(GROUP_PAGES).filter(function (k) { return GROUP_PAGES[k].name === name; })[0];
		return id ? '<button type="button" class="ldpw-gtitle ldpw-door" data-area="' + id + '" data-f="area:' + id + '" title="' + esc(t('More settings')) + '">' + esc(t(name)) + '<span class="ldpw-chev" aria-hidden="true"></span></button>' : gtitle(t(name));
	}
	function designPage() {
		var s = St(), far = farNote ? '<p class="ldpw-hint ldpw-far" role="status" tabindex="-1">' + esc(t('That setting comes back in a later step.')) + '</p>' : '';
		if (!s.editable()) return far + box('<div class="ldpw-note"><p>' + esc(t('Original is the theme as it comes, and stays that way. Make a copy to change it.')) + '</p><button type="button" class="ldpw-blue" data-act="copy" data-f="act:copy">' + esc(t('Make a Copy')) + '</button></div>');
		/* ON A PHONE DESIGN IS A LIST OF ITS GROUPS (2026-12-21, Manuel: "fold them up in the second level ... and then you click even
		   further into it"): Colour, Type, Space and Shape, Pictures, Links and Buttons, each a row with a › to its own page, the same
		   pages a group's title opens on the desk. The desk keeps its overview. */
		if (phone()) return far + '<div class="ldpw-plist">' + DESIGN_GROUPS.filter(function (g) { return g[1].some(function (x) { return shownKey(x[0]); }); }).map(function (g) {
			var id = Object.keys(GROUP_PAGES).filter(function (k) { return GROUP_PAGES[k].name === g[0]; })[0]; if (!id) return '';
			return '<button type="button" class="ldpw-nav" data-area="' + id + '" data-f="area:' + id + '"><span class="ldpw-lb">' + esc(t(g[0])) + '</span><span class="ldpw-chev" aria-hidden="true"></span></button>';
		}).join('') + '</div>';
		return far + DESIGN_GROUPS.map(function (g) {
			var rows = g[1].filter(function (x) { return shownKey(x[0]); }).map(function (x) { var h = designRow(x[0], x[1], x[2]);
				/* ONE LINE A ROW (2026-12-15, Manuel: "that your eyes can get easy the structure of a page"): the second line is heard and
				   searched, and seen only where the name alone does not say it (Accent) or where it has something to report (a warning) */
				return h.replace('<small>' + esc(t(x[2])) + '</small>', '<small class="ldpw-about">' + esc(t(x[2])) + '</small>'); });
			if (!rows.length) return '';
			/* the colours are the side looked at: the side's switch heads the group (a view, not a setting) */
			var view = g[0] === 'Colour' && !dockOn ? row(t('Preview Side'), seg('view', viewWant || s.view(), [['auto', t('Auto')], ['light', t('Light')], ['dark', t('Dark')]], t('Preview Side')), esc(t('Each side has its colours'))) : '';
			return '<section class="ldpw-dgroup" aria-label="' + esc(t(g[0])) + '">' + groupTitle(g[0]) + box(view.replace('<small>', '<small class="ldpw-about">') + rows.join('')) + '</section>';
		}).join('');
	}
	/* THE EFFECTS PAGE, SORTED (Manuel, 2026-10-02, lab/the-effects-page-sorted.html: "I really like it. Optimize it and take a holistic
	   approach"). After the day the styles were made new it held 95 rows, about fifty in one box called Print. Now: what the style has on
	   comes first (In this style), so the look reads at a glance; every row also stands in one of eleven groups by what it changes, each
	   folded under a row that says how many it holds and how many are on. Nothing is gone and no setting changed, only where the rows
	   stand; the three picture rows went to Pictures. A group opens by a press, and by itself when ⌘K, the page's search or a click on
	   the page asks for one of its rows (fxFind). The search's index sees every row (fxAll). */
	var fxOpen = {}, fxFind = null, fxAll = false;
	function effectsPage() {
		var s = St(), night = s.side() === 'dark', guest = s.guest();
		var fx = function (id, d) { return pickRow('effects.' + id + '.' + d).replace('class="ldpw-r', 'class="ldpw-r ldpw-fxd'); }; /* one detail of an effect, set in under it (ldpw-fxd) */
		var on = function (key, rest) { return s.get(key) !== rest; };
		var rest = function (key) { if (s.guest() && GUEST_REST[key]) return GUEST_REST[key]; var x = setting(key); return x ? (x.def !== undefined && x.def !== null ? x.def : (x.choices || x.steps || [])[0]) : undefined; };
		/* a row: its key, whether it is on (off its rest), and its html with its details while it is on */
		var R = function (key, details, isOn) { var lit = isOn !== undefined ? !!isOn : on(key, rest(key)); return { k: key, on: lit, html: pickRow(key) + (lit && details ? details() : '') }; };
		var F = function (id, d, details) { var key = 'effects.' + id + '.' + d, lit = on(key, rest(key)); return { k: key, on: lit, html: fx(id, d) + (lit && details ? details() : '') }; };
		var H = function (key, html, lit) { return { k: key, on: !!lit, html: html }; };
		/* NO EFFECTS SINCE 2026-10-02 (Manuel: "if I could style the text, it wouldn't be necessary to have it under effects"): the page's rows went to Type and Pictures and the section is not listed; the groups are the place a future effect joins. */
		var G = [];
		var lit = '', body = '';
		G.forEach(function (g) {
			var rows = g.rows.filter(Boolean); if (!rows.length) return;
			var html = rows.map(function (r) { return r.html; }).join(''), n = rows.filter(function (r) { return r.on; }).length;
			lit += rows.filter(function (r) { return r.on; }).map(function (r) { return r.html; }).join('');
			if (fxFind && html.indexOf(fxFind) !== -1) fxOpen[g.id] = true; /* asked for by name: its group opens, and stays open */
			var open = fxAll || !!fxOpen[g.id];
			body += '<div class="ldpw-box ldpw-fxbox">' +
				'<button type="button" class="ldpw-r ldpw-navrow ldpw-fxg" aria-expanded="' + open + '" data-act="fxg" data-g="' + g.id + '" data-f="fxg:' + g.id + '"><span class="ldpw-lb">' + esc(t(g.t)) + '<small>' + esc(t(g.sub)) + '</small></span>' +
				'<span class="ldpw-val">' + (n ? esc(n + ' ' + t('on')) + ' · ' : '') + rows.length + '</span><span class="ldpw-chev" aria-hidden="true"></span></button>' +
				(open ? html : '') + '</div>';
		});
		fxFind = null;
		return (lit ? gtitle(t('In this style')) + box(lit) : '') + (lit ? gtitle(t('All effects')) : '') + body +
			hint('Each effect shows its details while it is on. Movement stays still for readers who ask their computer for less motion.');
	}


	/* THE TILES' "Aa" IN TWO LETTERS (2026-10-02, Manuel: "what else could we optimize? Would Apple optimize?"). The
	   window is built ahead, hidden, and every style tile drew "Aa" in its style's whole reading face: a reader's phone
	   downloaded twelve faces on every page, about 540 KB, for tiles most readers never open. Each face now has a copy
	   cut down to "A" and "a" (tools/build-tile-faces.py, a KB or two; window.php hands over the list), and the tile
	   draws in that copy under its own name; a face without one keeps its whole file, as before. The whole faces come
	   when they are about to be needed: the styles' faces once the window is really opened, a tile's own the moment a
	   finger or the pointer goes down on it (warmFaces, below), so a style put on finds its letters there. */
	/* <<< OWNER ONLY */
	var TF = window.LDPTileFaces || null, tfDone = {}, tfSheet = null;
	function tileFace(stack) {
		if (!TF || !TF.faces || !stack) return stack;
		var fams = String(stack).split(',').map(function (f) { return f.trim().replace(/^["']|["']$/g, ''); });
		var fam = fams.filter(function (f) { return TF.faces[f]; })[0]; if (!fam) return stack;
		if (!tfDone[fam]) {
			tfDone[fam] = true;
			if (!tfSheet) { tfSheet = document.createElement('style'); tfSheet.id = 'ldp-tile-faces'; document.head.appendChild(tfSheet); }
			tfSheet.appendChild(document.createTextNode('@font-face { font-family: "LDP Aa ' + fam.replace(/"/g, '') + '"; font-style: normal; font-weight: ' + TF.faces[fam].weight + '; font-display: block; src: url("' + TF.base + TF.faces[fam].file + '") format("woff2"); }\n'));
		}
		var generic = fams.filter(function (f) { return /^(serif|sans-serif|monospace|system-ui|ui-monospace|cursive)$/.test(f); }).pop() || 'sans-serif';
		return '"LDP Aa ' + fam.replace(/"/g, '') + '", ' + generic;
	}
	/* The whole faces a style puts on the page, fetched ahead: its reading face, its interface face, its roles' own.
	   Asking the browser to load a face only fetches it once; after that it is in the cache and on every page. */
	var warmed = {};
	function warmFaces(id, all) { /* all: every face of the style and the italics (a tile touched); else its reading face alone (the window opened, as the tiles drew before) */
		var x = St() && St().tile ? St().tile(id) : null; if (!x || !x.faces || !document.fonts || !document.fonts.load) return;
		var italic = all;
		(all ? x.faces : x.face ? [x.face] : []).forEach(function (stack) {
			[['400', ''], italic ? ['400', 'italic '] : null].forEach(function (w) {
				if (!w) return; var key = w[1] + stack; if (warmed[key]) return; warmed[key] = true;
				try { document.fonts.load(w[1] + w[0] + ' 1em ' + stack).catch(function () {}); } catch (e) { /* the face stays as it was */ }
			});
		});
	}
	function warmShown() {
		if (!win || !open) return;
		Array.prototype.forEach.call(win.querySelectorAll('.ldpw-tile[data-style], .ldpw-tile[data-rstyle]'), function (b) { warmFaces(b.getAttribute('data-style') || b.getAttribute('data-rstyle'), false); });
	}
	/* >>> OWNER ONLY: the readers' build (panel-reader.js, tools/build-plugin.py) keeps only empty stand-ins for what is declared here */
	/* ===== STYLES: the gallery, as the prototype's: the theme's own look, then what readers are shown, then what they are not ===== */
	function tileHTML(id, fixed) {
		var x = St().tile(id); if (!x) return '';
		var mk = 'tile:' + id;
		MENU[mk] = { label: nm(x), items: tileItems(x), pick: function (a) { tileAct(x, a); } };
		return '<div class="ldpw-stile' + (x.on ? ' is-on' : '') + '"' + (fixed ? '' : ' data-sid="' + esc(id) + '"') + '>' + /* Original's tile stays where it is: no data-sid, nothing to drag (2026-10-05) */
			'<button type="button" class="ldpw-tile" role="radio" aria-checked="' + x.on + '" tabindex="' + (x.on ? 0 : -1) + '" data-style="' + esc(id) + '" data-f="style:' + esc(id) + '">' +
				'<span class="ldpw-pic ldpw-spic" style="background:' + esc(x.paper) + ';color:' + esc(x.ink) + ';--pi:' + esc(x.ink) + ';--pa:' + esc(x.accent) + (x.face ? ';font-family:' + esc(tileFace(x.face)) : '') + '" aria-hidden="true"><b>Aa</b><i></i><i></i><i></i>' + (x.edited && !x.site ? '<em class="ldpw-dot" title="' + esc(t('Edited')) + '"></em>' : '') + (x.isDefault ? '<em class="ldpw-dflt">' + esc(t('Default')) + '</em>' : '') + '</span>' +
				/* DEFAULT, A BADGE IN THE PICTURE'S TOP RIGHT CORNER (2026-10-06, Manuel: beside the name it cut "Original" to "Original …"
				   and hid itself); the picture is hidden from a screen reader, so the name says it there */
				'<span class="ldpw-nm"><span class="ldpw-nmt">' + esc(nm(x)) + (x.isDefault ? '<span class="ldpw-sr">, ' + esc(t('Default')) + '</span>' : '') + '</span></span>' + /* no Live or Draft beside the name: the groups say it (2026-12-21, Manuel with Codex) */
			'</button>' +
			'<button type="button" class="ldpw-tm' + (changedSince(x) ? ' has-dot' : '') + '" aria-haspopup="menu" aria-expanded="' + (menu === mk) + '" data-menu="' + esc(mk) + '" data-f="menu:' + esc(mk) + '" aria-label="' + esc(t('More') + ': ' + nm(x)) + '">' + svg(GLYPH.more) + (changedSince(x) ? '<i class="ldpw-badge" aria-hidden="true"></i>' : '') + '</button>' +
		'</div>';
	}
	/* DRAFT OR LIVE (2026-12-08, Manuel's approved change 1): every style says in one word where it stands. Live: readers
	   see it (shown to them, or the default; Original always is). Draft: only the owner sees it. A visitor trying the
	   window saves nothing, so there it says nothing. */
	function isLive(x) { var s = St(); return !!x && (x.isDefault || x.seen || (s && s.styles && s.styles().original === x.id)); }
	/* WHAT A TILE'S MENU OFFERS, the prototype's: Customise; its place on the site; the copy; the way back; the way out */
	function tileItems(x) {
		if (x.host) return [['customise', t('Duplicate to Customise')], ['duplicate', t('Duplicate')]];
		/* a visitor trying the window (0.56.0): Customise, Duplicate, Rename for a copy, Reset, Delete for a copy; nothing about readers or the site */
		if (TRY()) return [['customise', t('Customise')], ['duplicate', t('Duplicate')]].concat(x.own ? [['rename', t('Rename…')]] : [], [null, ['reset', t(resetWord(x) + '…'), !changedSince(x), '', '', changedSince(x)]], x.own ? [['delete', t('Delete…')]] : []);
		var orig = St().styles().original === x.id; /* Original is always shown to readers (2026-10-05) */
		var out = [['customise', t('Customise')], null, ['default', t('Make Default'), x.isDefault]].concat(orig ? [] : [['seen', t(x.seen ? 'Hide from Readers' : 'Show to Readers'), x.seen && x.isDefault]]);
		if (x.own || x.site) out.push(['rename', t('Rename…')]);
		out.push(['duplicate', t('Duplicate')]);
		/* MOVE LEFT, MOVE RIGHT among the shown ones, on every screen (2026-10-06): a phone cannot drag the tiles, and with
		   the Readers page gone its handles' arrow keys went too, so this is the order without dragging */
		if (x.seen && !orig) { var sh = St().styles().shown, at = sh.indexOf(x.id); if (at > -1) out.push(null, ['moveleft', t('Move Left'), at === 0], ['moveright', t('Move Right'), at === sh.length - 1]); }
		/* RESET STYLE ON EVERY TILE (2026-10-05, Manuel: "I also can't find it in that circle menu with the three dots on each style … It's an
		   important and highly used thing"): always there, the blue dot while the style has changed since it began. It had stood here as Revert
		   to Original for one's own styles only, and went for the site's when they began to save themselves (0.31.0). */
		var last = [['reset', t(resetWord(x) + '…'), !changedSince(x), '', '', changedSince(x)]]; /* grey while there is nothing to go back from, the dot in the tick's column while there is (his word, 2026-10-05) */
		if (x.own || x.site) last.push(['delete', t('Delete…')]); /* ONE WAY OFF THE SITE (2026-12-08): Hide from Readers keeps it as a Draft, Delete takes it away; Remove from Site, which moved it into this browser, is gone */
		return last.length ? out.concat([null], last) : out;
	}
	/* THE SWATCH SAYS COPIED (2026-10-16, Manuel: "copying hex values in vibetiles is weird it doesnt give any feedback"): a click on
	   the swatch, or ⌘C in the Hex field, shows a check and "Copied" on the swatch itself for a moment, where the eye already is. */
	var copiedTimer = 0;
	function flashCopied() {
		var live = win && win.querySelector('[data-copied-live]'); if (!live) return;
		var was = live.getAttribute('data-was') || live.textContent; live.setAttribute('data-was', was);
		live.textContent = t('Copied'); clearTimeout(copiedTimer);
		copiedTimer = setTimeout(function () { var l = win && win.querySelector('[data-copied-live]'); if (l) { l.textContent = l.getAttribute('data-was') || ''; l.removeAttribute('data-was'); } }, 1600);
	}

	/* COPIED ONLY WHEN IT WAS (#23 of the source audit, 2026-12-06): every copy said "Copied" on the clipboard's
	   refusal too (a page out of focus, a browser that asks first, no clipboard at all). The old copy command is
	   the second try; the word follows what happened. */
	function copyText(text, word) {
		var fallback = function () {
			var ta = document.createElement('textarea'), ok = false;
			ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;';
			document.body.appendChild(ta); ta.select();
			try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
			ta.remove();
			return ok;
		};
		var said = function (ok) { var f = pressF; done(ok ? word : t('Could not copy')); render(); if (ok) copiedOn(f, word); };
		if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { said(true); }, function () { said(fallback()); });
		said(fallback());
		return Promise.resolve();
	}
	/* A WORD AFTER A WRITE stands quietly at the bar's end (2026-12-10, lab/vibetiles-pieces.html 6 B): Saved, Copied, or what went wrong */
	/* "COPIED" ON THE BUTTON PRESSED (lab 6 C), for 1.6 s, where it still stands (a menu's row has gone: the bar says it) */
	var pressF = '';
	function copiedOn(f, word) {
		var el = f && win && win.querySelector('[data-f="' + f + '"]');
		if (!el || el.closest('.ldpw-menu') || el.querySelector('svg') || !el.textContent.trim()) return;
		el.textContent = word; el.classList.add('is-copied');
		setTimeout(function () { if (open) render(); }, 1600);
	}
	function statHTML() { return '<span class="ldpw-stat" role="status">' + (note ? esc(note) : '') + '</span>'; }
	function done(word) { note = word; clearTimeout(noteTimer); noteTimer = setTimeout(function () { note = ''; if (open) render(); }, 2400); }
	function failed(e) { done(e && e.said ? String(e.message) : t('Could not save. Try again.')); render(); return e; } /* the site's own reason where it gave one (2026-10-01: the 24-style limit said only "try again", which never helps) */
	function tileAct(x, a) {
		var s = St(), id = x.id, back = '[data-style="' + id + '"]';
		if (a === 'customise') { if (x.host) s.duplicate(id); else s.choose(id); section = 'colour'; return; }
		if (a === 'duplicate') { s.duplicate(id); done(t('Duplicated')); return; }
		if (a === 'moveleft' || a === 'moveright') { moveBy(id, a === 'moveleft' ? -1 : 1); return; }
		/* THE BADGE MOVES AT ONCE (2026-10-08, Manuel: "it always takes a few seconds for that badge to travel to that new tile"): the
		   store already marks the new default before it writes to the site, but the window waited for both writes (readers, then
		   default) before drawing. One redraw right after the store's own step, the word and a second redraw when the site has it. */
		if (a === 'default') { var madeDefault = s.makeDefault(id); Promise.resolve().then(function () { if (open) render(back); }); madeDefault.then(function () { done(t('Made Default')); render(back); }, failed); return; }
		if (a === 'seen') { btnWrite(s.setSeen(id, !x.seen), back); return; }
		if (a === 'reset') { askRevertAll(x); return; } /* ASKED FIRST (2026-12-21, Codex): the style is put on only when the reset is confirmed; Cancel leaves the page as it was */
		if (a === 'rename') { asking = { title: t('Rename Style'), field: nm(x), go: t('Rename'), back: back, run: function (v) { return s.rename(id, v); } }; return; }
		if (a === 'delete') { asking = { title: t('Delete “{name}”?').replace('{name}', nm(x)), text: isLive(x) ? t('Readers no longer see it. You can’t undo this.') : t('You can’t undo this.'), go: t('Delete'), danger: true, back: [back].concat(nextTile(id), ['.ldpw-scroll [data-act="newstyle"]', '[data-sec="styles"]']), run: function () { return s.deleteStyle ? s.deleteStyle(id) : s.remove(id); } }; return; }
		if (a === 'unpublish') { asking = { title: t('Remove “{name}” from the site?').replace('{name}', nm(x)), text: t('Readers no longer see it. It stays here as one of your own styles.'), go: t('Remove'), danger: true, back: back, run: function () { return s.unpublish(id); } }; return; }
	}
	/* AFTER A DELETE THE FOCUS STANDS ON THE NEXT TILE, else the one before, else New Style (review 13 #7) */
	function nextTile(id) {
		var ids = []; win.querySelectorAll('.ldpw-scroll [data-style]').forEach(function (x) { var v = x.getAttribute('data-style'); if (ids.indexOf(v) === -1) ids.push(v); });
		var at = ids.indexOf(id), nx = ids[at + 1] || ids[at - 1];
		return nx && nx !== id ? ['.ldpw-scroll [data-style="' + nx + '"]'] : [];
	}
	function stylesPage() {
		var s = St(), st = s.styles(), out = '';
		/* ORIGINAL SITS WITH THE OTHERS (Manuel, 2026-10-05): a tile like theirs, first among what readers meet, where
		   the big row stood; it does not move and is not hidden (tileHTML fixed) */
		var orig = st.original ? tileHTML(st.original, true) : '';
		/* THE TWO GROUPS SORT (the lab's): drag a tile to change the order or to show or hide it; an empty group shows only while a tile is carried */
		/* A GROUP FOLDS (the lab's, as a Finder sidebar's section): its title is the press; folded it says how many it holds */
		var fold = prefs.fold || {};
		function head(g, w, n) { var o = !fold[g]; return '<button type="button" class="ldpw-gtitle ldpw-fold" data-fold="' + g + '" data-f="fold:' + g + '" aria-expanded="' + o + '">' + esc(w) + (o ? '' : ' <small>' + n + '</small>') + '</button>'; }
		/* THE TRY MODE (0.56.0): one group, the site's styles and what the visitor duplicated, nothing to drag, and a line that says what this is */
		if (TRY()) {
			return '<div class="ldpw-gtitle">' + esc(t('Styles')) + '</div><div class="ldpw-tiles ldpw-styles" role="radiogroup" aria-label="' + esc(t('Styles')) + '">' + orig + st.shown.concat(st.hidden).map(function (id) { return tileHTML(id); }).join('') + '</div>' +
				'<p class="ldpw-hint">' + esc(t('You are trying Vibetiles. Everything you change stays on this page and is gone when you leave.')) + '</p>';
		}
		out += head('shown', t('Shown to Readers'), st.shown.length + (orig ? 1 : 0)) + '<div class="ldpw-tiles ldpw-styles ldpw-sortable' + (fold.shown ? ' is-folded' : '') + '" data-group="shown" role="radiogroup" aria-label="' + esc(t('Shown to Readers')) + '">' + orig + st.shown.map(function (id) { return tileHTML(id); }).join('') + '</div>';
		out += head('hidden', t('Drafts'), st.hidden.length) + '<div class="ldpw-tiles ldpw-styles ldpw-sortable' + (fold.hidden ? ' is-folded' : '') + '" data-group="hidden" role="radiogroup" aria-label="' + esc(t('Drafts')) + '">' + st.hidden.map(function (id) { return tileHTML(id); }).join('') + '</div>';
		/* A NEW STYLE FROM HERE (2026-12-08, approved change 2): the look on the page, saved under a name as a Draft */
		out += '<div class="ldpw-tiles ldpw-styles ldpw-newrow"><div class="ldpw-stile"><button type="button" class="ldpw-tile ldpw-newstyle" data-act="newstyle" data-f="act:newstyle"><span class="ldpw-pic ldpw-spic ldpw-newpic" aria-hidden="true">' + svg('<path d="M12 5v14M5 12h14"/>') + '</span><span class="ldpw-nm">' + esc(t('New Style')) + '</span></button></div></div>';
		/* a phone cannot drag (sortDown), so it is not told to (2026-10-06, the sweep) */
		return out + sharingHTML(); /* NO LINE UNDER THE STYLES (2026-12-21, Manuel with Codex): it stood out of context, as on Layout, and promised Original what it lacks; each ••• menu says what a style can do */
	}
	/* SHARING LIVES WITH THE STYLES (2026-12-18, Manuel and Codex): whether readers may copy a style, and the preview links, sat on the
	   button's page */
	function sharingHTML() {
		/* SHARING, TWO ROWS THAT SAY WHAT THEY DO (2026-12-21, Manuel: "difficult for someone who has no clue"; Codex): one group,
		   each row a plain name, a line that is always there and one control; the preview links made stand under their row */
		var s = St(); if (TRY()) return '';
		var copy = s.readersCopy ? row(t('Let readers copy styles'), '<button type="button" class="ldpw-tog" role="switch" aria-checked="' + s.readersCopy() + '" data-copyon data-f="copyon" aria-label="' + esc(t('Let readers copy styles')) + '"><span aria-hidden="true"></span></button>', esc(t('Readers can copy your styles to use on their own site.'))) : '';
		var prev = previewLinks();
		return copy || prev ? '<section class="ldpw-dgroup ldpw-sharing" aria-label="' + esc(t('Sharing')) + '">' + gtitle(t('Sharing')) + box(copy + prev) + '</section>' : '';
	}
	/* THE FOOT: Revert this page at the left; on a phone the blue button stands at the right, where a thumb finds it (the lab's) */
	function foot(x, s, deep, built) {
		var rev = built && s && !editing && !deep && pagePaths(x.id).length ? '<button type="button" class="ldpw-plain" data-act="revertpage" data-f="act:revertpage">' + esc(t('Revert {page}').replace('{page}', x.name)) + '</button>' : '';
		var blue = ''; /* the blue button stands in the bar on a phone too since 2026-12-21: a foot for one button was a wasted row */
		return rev || blue ? '<div class="ldpw-foot">' + (rev || '<span></span>') + blue + '</div>' : '';
	}
	/* THE WORD BESIDE THE STYLE'S NAME (0.31.0): Edited for a style kept in this browser; for a style on the site,
	   which saves itself, Saving… while a change is on its way, else nothing */
	function editedWord(s, plain) {
		var x = s && s.tile(s.current()); if (!x) return '';
		var w = x.site ? (x.unsaved ? t('Not saved: sign in again') : x.saving ? t('Saving…') : TRY() ? '' : t(isLive(x) ? 'Live' : 'Draft')) : (x.edited ? t('Edited') : x.own && !TRY() ? t('Draft') : ''); /* the sign-in ran out (#12); else where it stands (2026-12-08) */
		return plain ? w : w ? '<em>' + esc(w) + '</em>' : '';
	}
	/* THE ONE BLUE BUTTON names what it does: a built-in style is saved as a new one, a style on the site is published; one of your own keeps its changes by itself */
	function commit() {
		var s = St(), x = s.tile(s.current());
		if (TRY() || !x) return ''; /* nothing to save for a visitor trying the window (0.56.0) */
		/* SAVE IS ALWAYS THERE (2026-12-08, approved change 2): a style on the site saves itself (0.31.0), so its button says
		   Saved, or Saving… while a change is on its way (a press sends it now); one kept in this browser goes to the site;
		   any other (Original, the theme's own look) is saved as a new style under a name */
		if (x.site) return '<button type="button" class="ldpw-blue ldpw-commit' + (x.unsaved ? '' : ' is-quiet') + '" data-act="commit" data-f="act:commit"' + (x.saving || x.unsaved ? '' : ' disabled') + '>' + (x.unsaved || x.saving ? '' : svg(GLYPH.check)) + esc(x.saving ? t('Saving…') : x.unsaved ? t('Save') : t('Saved')) + '</button>';
		if (x.own) return '<button type="button" class="ldpw-blue ldpw-commit" data-act="commit" data-f="act:commit">' + esc(t('Save')) + '</button>';
		return '<button type="button" class="ldpw-blue ldpw-commit" data-act="commit" data-f="act:commit"' + (saveAsOff(x) ? ' disabled' : '') + '>' + esc(t('Save As…')) + '</button>';
	}
	/* SAVE AS, ONE STATE IN THE BAR AND IN ••• (the audit): a style of the site's or of this browser can always be saved as
	   another; the theme's own look only once something on it changed */
	function saveAsOff(x) { return !x || (!x.site && !x.own && !x.edited); }
	function commitPress() {
		var s = St(), x = s.tile(s.current()); if (!x) return;
		if (x.site) { s.publish().then(function () { done(t('Saved')); render('[data-act="commit"]'); }, failed); render(); return; }
		if (x.own) { keepNow(x.id); return; }
		askSaveAs(nm(x), '[data-act="commit"]');
	}
	/* SAVE AS, AND THEN THE NEXT STEP IN PLACE (2026-12-08, approved change 2): the new style is on the site as a Draft; the
	   line at the foot says so and offers Show to Readers and Make Default right there */
	var offer = null, offerTimer = 0;
	function askSaveAs(from, back, word) {
		var s = St();
		var ask = { title: word || t('Save As New Style'), field: word ? t('New Style') : t('{name} Copy').replace('{name}', from), go: t('Save'), back: back, run: function (v) {
			/* THE FOCUS MOVES TO WHAT WAS MADE (2026-12-18, Manuel: the ring stayed on New Style), as Finder's and Figma's do */
			return Promise.resolve(s.saveAs(v)).then(function (id) { if (id) ask.back = '[data-f="style:' + id + '"]'; return saved(id); }, function (e) { done(t('Kept in this browser only. Try Save again.')); return e; });
		} };
		asking = ask;
		render();
	}
	function keepNow(id) {
		var s = St(); if (!s.keepOnSite) return;
		s.keepOnSite(id).then(saved, failed);
	}
	function saved(id) {
		var s = St(), x = id && s.tile(id);
		if (!x || !x.site) { done(t('Saved')); return; }
		note = ''; offer = { id: id }; clearTimeout(offerTimer); offerTimer = setTimeout(function () { offer = null; if (open) render(); }, 12000);
		if (open) render();
	}
	function offerHTML() {
		var s = St(), x = offer && s && s.tile(offer.id);
		if (!x || !x.site) return '';
		return '<div class="ldpw-note-line ldpw-offer" role="status"><span>' + esc(t('Saved as a Draft. Only you see it.')) + '</span>' +
			(x.seen ? '' : '<button type="button" class="ldpw-plain" data-act="offershow" data-f="act:offershow">' + esc(t('Show to Readers')) + '</button>') +
			(x.isDefault ? '' : '<button type="button" class="ldpw-plain" data-act="offerdefault" data-f="act:offerdefault">' + esc(t('Make Default')) + '</button>') + '</div>';
	}
	function offerAct(a) {
		var s = St(), id = offer && offer.id; offer = null; clearTimeout(offerTimer); if (!id) return;
		if (a === 'offershow') s.setSeen(id, true).then(function () { done(t('Shown to Readers')); render(); }, failed);
		else s.makeDefault(id).then(function () { done(t('Made Default')); render(); }, failed);
		render();
	}
	function askGo() {
		var a = asking; if (!a || a === true || a.busy) return; /* ONE PRESS, ONE SAVE (review 7 #3): Enter in the field while the first save is on its way did it twice */
		var f = win.querySelector('#ldpw-ask-field'), v = f ? f.value.trim() : '';
		if (f && !v) { f.focus(); return; }
		a.busy = true;
		win.querySelectorAll('.ldpw-sheet button').forEach(function (x) { x.disabled = true; });
		Promise.resolve().then(function () { return a.run(v); }).then(function () { a.busy = false; if (asking === a) asking = false; render(a.back); }, function () {
			a.busy = false; a.err = a.fail || t('Could not save. Try again.'); render();
		});
	}


	/* ===== SORTING (2026-09-28, the lab's, for the style tiles and the Readers rows alike, as Photos' albums): press
	   and move a little to lift it; it follows the pointer exactly, a dashed gap shows where it will land and the
	   others slide aside; near the edge the page scrolls; let go and it glides into the gap; Escape puts it back;
	   a plain click still clicks. ===== */
	var sorting = null, justSorted = false;
	function sortDown(e) {
		if (e.button !== 0 || asking || RD() || TRY() || phone() || !e.target.closest) return;
		var item = e.target.closest('.ldpw-sortable > [data-sid]');
		if (!item || e.target.closest('.ldpw-tog, .ldpw-tm, .ldpw-pop, [data-menu]:not([data-sid])')) return;
		var x0 = e.clientX, y0 = e.clientY, started = false;
		function begin() {
			started = true; holding = true;
			var r = item.getBoundingClientRect(), wr = win.getBoundingClientRect(), list = item.parentNode, grid = !list.classList.contains('is-list');
			var ph = document.createElement('div'), card = grid && item.querySelector('.ldpw-pic'); ph.className = 'ldpw-sortph ' + (grid ? 'is-tile' : 'is-row'); ph.style.height = (card ? card.offsetHeight : r.height) + 'px'; /* a tile's gap is its card, not card and name */ if (grid) ph.style.width = r.width + 'px';
			list.insertBefore(ph, item);
			var tl = St().tile(item.getAttribute('data-sid'));
			sorting = { item: item, ph: ph, dx: x0 - r.left, dy: y0 - r.top, grid: grid, wr: wr, scroll: win.querySelector('.ldpw-scroll'), vy: 0, last: null,
				keepShown: !!(tl && tl.isDefault), /* THE DEFAULT STAYS SHOWN (2026-12-21, Codex): dropped in Drafts it made Original the default unasked */
				home: list, homeNext: item.nextSibling }; /* DRAFTS KEEP THEIR ORDER: it is not stored, a move inside them snapped back */
			item.classList.add('ldpw-lift'); item.style.width = r.width + 'px'; item.style.height = r.height + 'px'; item.style.left = (r.left - wr.left) + 'px'; item.style.top = (r.top - wr.top) + 'px';
			win.appendChild(item); win.classList.add('is-sorting');
			win.querySelectorAll('.ldpw-sortable').forEach(function (c) { if (!(sorting.keepShown && c.getAttribute('data-group') === 'hidden')) c.classList.add('is-dropok'); });
			(function tick() { if (!sorting) return; if (sorting.vy && sorting.scroll) { sorting.scroll.scrollTop += sorting.vy; place2(sorting.last); } requestAnimationFrame(tick); })();
		}
		function flipMove(fn) {
			var sibs = [].slice.call(win.querySelectorAll('.ldpw-sortable > *')).filter(function (x) { return x !== sorting.ph; }), before = sibs.map(function (x) { return x.getBoundingClientRect(); });
			fn();
			if (still()) return;
			sibs.forEach(function (x, k) { var a = x.getBoundingClientRect(), dx = before[k].left - a.left, dy = before[k].top - a.top;
				if (dx || dy) x.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
		}
		function place2(ev) {
			if (!ev) return; sorting.last = ev;
			sorting.item.style.left = (ev.clientX - sorting.dx - sorting.wr.left) + 'px'; sorting.item.style.top = (ev.clientY - sorting.dy - sorting.wr.top) + 'px';
			var lists = [].slice.call(win.querySelectorAll('.ldpw-sortable')).filter(function (c) { return c.classList.contains('is-list') !== sorting.grid && !(sorting.keepShown && c.getAttribute('data-group') === 'hidden'); });
			var list = lists.filter(function (c) { var q = c.getBoundingClientRect(); return ev.clientX > q.left - 24 && ev.clientX < q.right + 24 && ev.clientY > q.top - 24 && ev.clientY < q.bottom + 24; })[0];
			if (list) {
				var kids = [].slice.call(list.children).filter(function (k) { return k !== sorting.ph && k.hasAttribute('data-sid'); }), target = null;
				for (var n = 0; n < kids.length; n++) { var q = kids[n].getBoundingClientRect();
					if (sorting.grid ? (ev.clientY < q.top || (ev.clientY < q.bottom && ev.clientX < q.left + q.width / 2)) : ev.clientY < q.top + q.height / 2) { target = kids[n]; break; } }
				if (list.getAttribute('data-group') === 'hidden') target = list === sorting.home ? sorting.homeNext : null; /* in Drafts a style stands where it stood, or last */
				if (sorting.ph.parentNode !== list || sorting.ph.nextSibling !== target) flipMove(function () { list.insertBefore(sorting.ph, target); });
			}
			var sr = sorting.scroll && sorting.scroll.getBoundingClientRect();
			sorting.vy = !sr ? 0 : ev.clientY < sr.top + 40 ? -8 : ev.clientY > sr.bottom - 40 ? 8 : 0;
		}
		function move(ev) {
			var far = Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0);
			if (!started) { if (far < 6) return; begin(); }
			ev.preventDefault(); place2(ev);
		}
		function end(cancel) {
			window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('keydown', key, true);
			window.removeEventListener('pointercancel', cancelled); window.removeEventListener('blur', cancelled);
			if (!started) return;
			justSorted = true; setTimeout(function () { justSorted = false; }, 0);
			var so = sorting, id = so.item.getAttribute('data-sid'), target = cancel ? null : so.ph.getBoundingClientRect();
			function finish() {
				if (so.done) return; so.done = true; /* the animation's end or the timer, whichever comes first */
				var order = cancel || !so.ph.isConnected ? null : sortedOrder(id); /* a page drawn again that took the gap away: nothing is moved (2026-12-21, Codex) */
				so.item.remove(); so.ph.remove(); win.classList.remove('is-sorting'); sorting = null; holding = false;
				if (order) commitOrder(order, id); else render();
			}
			if (target && !still()) {
				var r = so.item.getBoundingClientRect(); so.item.classList.add('is-dropping');
				so.item.animate([{ left: (r.left - so.wr.left) + 'px', top: (r.top - so.wr.top) + 'px' }, { left: (target.left - so.wr.left) + 'px', top: (target.top - so.wr.top) + 'px' }], { duration: 160, easing: 'ease-out', fill: 'forwards' }).onfinish = finish;
				setTimeout(finish, 400); /* a tab out of sight never finishes an animation */
			} else finish();
		}
		function up() { end(false); }
		/* A CARRY THE BROWSER TOOK AWAY ENDS (#18 of the source audit, 2026-12-06): a touch turned into a scroll, a
		   system gesture or the window losing focus sends no pointerup, and the tile stayed lifted under nothing. */
		function cancelled() { end(true); }
		function key(ev) { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); end(true); } }
		window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('keydown', key, true);
		window.addEventListener('pointercancel', cancelled); window.addEventListener('blur', cancelled);
	}
	/* the order the page now shows, with the carried one where its gap is */
	function sortedOrder(id) {
		/* the carried one counts where its gap is only: a page drawn again while it was carried (the preview links answering) put
		   its tile back in its old group, and the drop read it there (2026-12-21) */
		function ids(c) { return c ? [].slice.call(c.querySelectorAll(':scope > [data-sid], :scope > .ldpw-sortph')).filter(function (x) { return x.classList.contains('ldpw-sortph') || x.getAttribute('data-sid') !== id; }).map(function (x) { return x.classList.contains('ldpw-sortph') ? id : x.getAttribute('data-sid'); }) : null; }
		return { shown: ids(win.querySelector('.ldpw-sortable[data-group="shown"]')), list: ids(win.querySelector('.ldpw-sortable[data-group="list"]')) };
	}
	/* the new order becomes the site's: a tile dropped among the shown ones is shown; the moved one glows once where it landed */
	function commitOrder(o, id) {
		var s = St(), st0 = s.styles(), before = s.visibleOrder().filter(function (x) { var y = s.tile(x); return y && !y.host && x !== st0.original; }), next;
		if (o.list) { next = o.list.filter(function (x) { return before.indexOf(x) !== -1; }); }
		else { next = (o.shown || st0.shown).slice(); } /* Original stands first on its own; the order sent is the rest's */
		next = withOriginal(next); before = withOriginal(before);
		/* THE LAST ONE MAY GO TO DRAFTS (2026-12-21, Codex): Original is always shown; sent with the order, an empty row of the others is no
		   empty list. The default stays shown: carried to Drafts it goes back (place2 does not offer Drafts to it). */
		if (st0.original && next.indexOf(st0.original) === -1) { next = [st0.original].concat(next); before = [st0.original].concat(before.filter(function (x) { return x !== st0.original; })); }
		var dft = s.tile(id); if (dft && dft.isDefault && next.indexOf(id) === -1) { render(); return; }
		var landed = function () { var el = win.querySelector('[data-sid="' + id + '"]'); if (el) { el.classList.remove('is-landed'); void el.offsetWidth; el.classList.add('is-landed'); } };
		if (next.join() === before.join()) { render(); landed(); return; }
		s.setVisible(next).then(function () { render(); landed(); }, failed);
		render(); landed();
	}

	/* A NEW ORDER: the row moves at once, the site follows; a refusal says so and the old order comes back */
	/* A THEME'S OWN LOOK KEEPS ITS PLACE (2026-10-01, the panel audit): on another theme the
	   Original row stands outside the list that moves, and the first of what is sent becomes the
	   site's default; so ↑ on the last style, or a drag within the list, made a style the default
	   in Original's place. Sent with Original where it stands, the default changes only when asked. */
	function withOriginal(next) {
		var s = St(), vo = s.visibleOrder(), k = -1;
		vo.forEach(function (x, i) { var y = s.tile(x); if (k < 0 && y && y.host) k = i; });
		if (k > -1 && next.indexOf(vo[k]) === -1) { next = next.slice(); next.splice(Math.min(k, next.length), 0, vo[k]); }
		return next;
	}
	function reorder(ids, focusId) {
		ids = withOriginal(ids);
		var back = '[data-menu="tile:' + focusId + '"]'; /* back on the tile's ••• it was moved from */
		St().setVisible(ids).then(function () { render(back); }, failed);
		render(back);
	}
	function moveBy(id, by) {
		var ids = St().styles().shown.slice(), i = ids.indexOf(id), j = i + by;
		if (i < 0 || j < 0 || j >= ids.length) return;
		ids.splice(i, 1); ids.splice(j, 0, id);
		reorder(ids, id);
	}
	/* ===== THE LIVE DESIGN BUTTON: where it stands and how it looks, who sees it, and whether readers may copy a style ===== */
	var BTN_WORD = {
		place: { auto: 'Automatic', 'top-left': 'Top left', 'top-right': 'Top right', left: 'Left side', right: 'Right side', 'bottom-left': 'Bottom left', 'bottom-center': 'Bottom centre', 'bottom-right': 'Bottom right' },
		size: { small: 'Small', medium: 'Medium', large: 'Large' },
		show: { icon: 'Never', hover: 'On hover', both: 'Always' }, /* the row is Show name since 2026-12-18 (Codex): the icon is always there; the saved ids stay */
		glyph: { sliders: 'Sliders', aa: 'Letters', sparkles: 'Sparkle', brush: 'Brush' }, /* Letters: the field shows Aa itself beside it */
		corners: { site: 'Rounded', round: 'Pill' }, /* Shape since 2026-12-18 (Codex): Rounded and Round read alike */ /* 'site' is the saved name from when the corner was the site's button's; it is the button's own rounded corner now, which no style changes (2026-09-30) */
		color: { panel: 'Neutral', site: 'Primary Button', own: 'Own Colour…' } /* Primary Button since 2026-12-19 (Manuel and Codex: Site Colour said not which); the site's main button, its fill and writing */
	};
	var BTN_ORDER = { size: ['small', 'medium', 'large'], show: ['icon', 'hover', 'both'], corners: ['site', 'round'], color: ['panel', 'site', 'own'], glyph: ['sliders', 'aa', 'sparkles', 'brush'] };
	var SPOTS = ['top-left', 'top-right', 'left', 'right', 'bottom-left', 'bottom-center', 'bottom-right'];
	function bSwitch(key, lb, on, off, sub) { return row(t(lb), '<button type="button" class="ldpw-tog" role="switch" aria-checked="' + !!on + '" data-bset="' + key + '" data-f="bset:' + key + '" aria-label="' + esc(t(lb)) + '"' + (off ? ' disabled' : '') + '><span aria-hidden="true"></span></button>', sub ? esc(sub) : '', off ? 'is-off' : ''); }
	/* THE BUTTON'S COLOUR, as a dot (the lab's): the window's own grey or white, the site's accent, or its own */
	function doorColour(id, bt) {
		if (id === 'own') return isHex(ownDraft) ? ownDraft : isHex(bt.own) ? bt.own : '#0a84ff'; /* the colour in hand while it is not saved yet */
		if (id === 'site') return siteBtn().bg;
		var rd = realNeutral(); /* Neutral wears what the real button wears on this page */
		return rd ? rd.bg : uiDark() ? '#2c2c2e' : '#ffffff';
	}
	/* THE SITE'S OWN BUTTON, ASKED AS THE REAL BUTTON ASKS IT (2026-12-19, Codex: the small one and the real one disagreed on
	   mid colours): Site colour is the site's main button, its fill and its writing, not the accent; a probe of the same kind */
	function siteBtn() {
		var rd = realDoor('site'); if (rd) return rd; /* the real one first; the probe while it has not taken the colour yet, with the same fallback */
		var pr = document.createElement('button'); pr.className = window.architravePanelGuest ? 'wp-element-button wp-block-button__link' : 'quire-button primary';
		pr.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none'; pr.textContent = 'x'; document.body.appendChild(pr);
		var cs = getComputedStyle(pr), o = { bg: cs.backgroundColor, fg: cs.color }; pr.remove();
		if (!o.bg || o.bg === 'transparent' || /^rgba\(.*,\s*0\)$/.test(o.bg)) { var fl = getComputedStyle(document.documentElement).getPropertyValue('--surface-floating').trim(); o = { bg: fl || (uiDark() ? '#2c2c2e' : '#ffffff'), fg: o.fg }; } /* as the opener: the floating surface, the site's writing kept */
		return o;
	}
	function realDoor(id) { var p = document.querySelector('.architrave-panel-opener[data-match="false"][data-color="' + id + '"]'), c = p && getComputedStyle(p); return c && c.backgroundColor && c.backgroundColor !== 'rgba(0, 0, 0, 0)' ? { bg: c.backgroundColor, fg: c.color } : null; } /* the floating button itself, wearing that colour now */
	function realNeutral() { return realDoor('panel'); }
	function doorInk(hex) { var n = parseInt(String(hex).slice(1), 16), L = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (a, v, i) { return a + v * [0.2126, 0.7152, 0.0722][i]; }, 0), w = 1.05 / (L + 0.05), d = (L + 0.05) / 0.0556; return w >= 4.5 || d >= 4.5 ? (d >= w ? '#111111' : '#ffffff') : (L + 0.05) / 0.05 > w ? '#000000' : '#ffffff'; } /* black or white, whichever reads better; where neither #111 nor white reaches 4.5:1 (#777777), pure black (2026-12-21, Codex) */
	function glyphOf(id) { return id === 'aa' ? '<b>Aa</b>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (MINI_GLYPH[id] || MINI_GLYPH.sliders) + '</svg>'; }
	function bPop(key, lb, bt) {
		var dots = key === 'color', gl = key === 'glyph';
		return row(t(lb), pop('btn-' + key, t(lb), bt[key], BTN_ORDER[key].map(function (id) { return [id, t(BTN_WORD[key][id]), false, dots ? doorColour(id, bt) : gl ? glyphOf(id) : '']; }), function (id) {
			/* OWN COLOUR… OPENS THE EDITOR; THE BUTTON TURNS WITH THE FIRST COLOUR PICKED (2026-12-21, Manuel with Codex, as Links and Buttons):
			   Escape leaves it as it was. A colour of its own already kept is worn at once. */
			if (key === 'color') { clearTimeout(ownTimer); ownDraft = null; } /* a colour picked a moment ago is not written over the choice (Codex) */
			if (key === 'color' && id === 'own') { editing = 'door.own'; if (isHex(bt.own)) btnWrite(St().setButton('color', 'own'), '[data-act="back"]'); else render(); return; }
			btnWrite(St().setButton(key, id), '[data-menu="btn-' + key + '"]');
		}, dots ? function (v) { return doorColour(v, bt); } : gl ? glyphOf : null), '');
	}
	function nameRow(bt) { return row(t('Name'), '<input type="text" class="ldpw-name" data-blabel data-f="blabel" maxlength="30" value="' + esc(bt.label || '') + '" placeholder="' + esc(t('Vibetiles')) + '" aria-label="' + esc(t('Name')) + '">'); }
	/* PREVIEW LINKS (the prototype's, Vercel's): each live link with its end, Copy, Open and Stop; Share a Preview… makes one */
	var previewsHeld = null, previewsAsked = false;
	var previewsFailed = false;
	function loadPreviews() { previewsAsked = true; previewsFailed = false; St().previews().then(function (l) { previewsHeld = l || []; if (open) render(); }, function () { previewsHeld = null; previewsFailed = true; if (open) render(); }); } /* A FAILED ASK SAYS SO (2026-12-18, Codex): it said Loading… for ever */
	function endsWord(until) { return t('Ends {date}').replace('{date}', new Date(until * 1000).toLocaleDateString('en', { day: 'numeric', month: 'long' })); }
	function previewLinks() {
		var s = St(); if (!s.previews || !s.canPublish || !s.canPublish()) return '';
		if (!previewsAsked) loadPreviews();
		var list = previewsHeld || [];
		return row(t('Preview link'), '<button type="button" class="ldpw-get" data-act="share" data-f="act:share">' + esc(t('Create Link…')) + '</button>', esc(t('Anyone with the link can preview this style for 7 days.'))) + (list.length ? list.map(function (l) {
			return '<div class="ldpw-r"><span class="ldpw-lb">' + esc(l.name) + '<small>' + esc(endsWord(l.until)) + '</small></span>' +
				'<button type="button" class="ldpw-get" data-plink="copy:' + l.id + '" data-f="plink:copy:' + l.id + '">' + esc(t('Copy')) + '</button>' +
				'<button type="button" class="ldpw-get" data-plink="open:' + l.id + '" data-f="plink:open:' + l.id + '">' + esc(t('Open')) + '</button>' +
				'<button type="button" class="ldpw-get is-red" data-plink="stop:' + l.id + '" data-f="plink:stop:' + l.id + '">' + esc(t('Stop')) + '</button></div>';
		}).join('') : previewsFailed ? '<div class="ldpw-r"><span class="ldpw-lb ldpw-soft">' + esc(t('Couldn’t load preview links')) + '</span><button type="button" class="ldpw-get" data-act="plretry" data-f="act:plretry">' + esc(t('Retry')) + '</button></div>' : '') + /* NO LINKS, NO LINE (2026-12-21, Manuel with Codex): the links show once there are some; a failed ask still says so */
			'';
	}
	function askShare() {
		var s = St(), x = s.tile(s.current()), name = x ? nm(x) : '', edited = !!(x && x.edited);
		asking = { title: t('Share a Preview of “{name}”').replace('{name}', name), text: t(edited ? 'Anyone with the link sees your site in this style as it is now, with your unsaved changes. They can’t change anything, and your readers don’t see it. The link works for 7 days.' : 'Anyone with the link sees your site in this style as it is now. They can’t change anything, and your readers don’t see it. The link works for 7 days.'), go: t('Copy Link'), back: '[data-act="share"]', run: function () {
			return s.sharePreview(name + (edited ? ', ' + t('edited') : '')).then(function (r) {
				previewsHeld = (r && r.links) || previewsHeld;
				var url = s.previewURL(r.id);
				return copyText(url, t('Link Copied'));
			});
		} };
		render('[data-act="ask-go"]');
	}
	/* WHERE THE BUTTON IS, ASKED IN ONE PLACE (2026-12-18, Codex): Automatic, in a menu, or resting (the Aurora has nothing to
	   light in a menu or the theme's slot, or while Automatic finds its place); the page and the search read this alone */
	var AURORA_AWAY = true;
	function btnWhere(s, bt) {
		var auto = bt.place === 'auto', inMenu = auto && s.buttonInMenu();
		return { auto: auto, inMenu: inMenu, rests: auto || s.buttonInMenu() || !!(s.buttonInSlot && s.buttonInSlot()) };
	}
	/* THE MAP SHOWS THE BUTTON ITSELF (2026-12-18, Codex): its size, corners, colour and icon, and a line for its name when it always shows it */
	var MINI_GLYPH = { sliders: '<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>', sparkles: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/>', brush: '<path d="m14.622 17.897-10.68-2.913"/><path d="M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z"/><path d="M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15"/>' }; /* Lucide (ISC), as panel-opener.js */
	function miniDoor(bt) {
		var bg = doorColour(bt.color || 'panel', bt), cv = document.createElement('canvas').getContext('2d'); cv.fillStyle = bg; cv.fillRect(0, 0, 1, 1); /* any CSS colour (the site's accent may be oklch or a mix), painted and read back as rgb */
		var c = cv.getImageData(0, 0, 1, 1).data;
		var lum = function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, L = .2126 * lum(c[0]) + .7152 * lum(c[1]) + .0722 * lum(c[2]), fg = (L + .05) / .05 >= 1.05 / (L + .05) ? '#111111' : '#ffffff'; /* the writing that reads better on it */
		var sb = bt.color === 'site' ? siteBtn() : null;
		if (bt.color === 'own') fg = doorInk(isHex(bt.own) ? bt.own : '#0a84ff'); else if (sb && sb.fg) fg = sb.fg; else if ((bt.color || 'panel') === 'panel' && realNeutral()) fg = realNeutral().fg; /* WHAT THE REAL BUTTON WEARS (2026-12-19): its own colour's writing by the opener's rule, the site's button's own writing */
		var g = glyphOf(bt.glyph).replace('stroke-width="2"', 'stroke-width="2.4"');
		return '<span class="ldpw-minidoor" data-at="' + esc(bt.place) + '" data-size="' + esc(bt.size || 'medium') + '" data-corners="' + esc(bt.corners || 'site') + '"' + (bt.show === 'both' ? ' data-name' : '') + ' style="--md-bg:' + esc(bg) + ';--md-fg:' + fg + '" aria-hidden="true">' + g + (bt.show === 'both' ? '<i></i>' : '') + '</span>';
	}
	/* THE PAGE BESIDE THE WINDOW HEARS THE BUTTON TOO (2026-12-18, Manuel: "first I have to close it"): the engine tells only this
	   page; the framed copies get the same word, so their button changes as the owner chooses */
	function btnTell(f, detail) {
		try { var w = f.contentWindow, b = St() && St().button && St().button(); if (w && w !== window && (detail || b)) w.dispatchEvent(new w.CustomEvent('architrave-button-settings', { detail: JSON.parse(JSON.stringify(detail || { settings: b })) })); } catch (x) { /* a page not ours */ }
	}
	window.addEventListener('architrave-button-settings', function (e) { dkFrames.forEach(function (f) { btnTell(f, e.detail || {}); }); });
	function buttonPage() {
		var s = St(), bt = s.button();
		if (!bt) return '<p class="ldpw-hint">' + esc(t('This site has no Vibetiles button settings.')) + '</p>';
		var w = btnWhere(s, bt), auto = w.auto, inMenu = w.inMenu;
		/* the window with a dot in each of the seven places; the button itself stands on the one chosen */
		var map = auto ? '' : row(t('Position'), '<div class="ldpw-mapfld">' + /* THE MAP IS A FIELD (2026-12-18, Manuel and Codex): in the fields' column, the shape of a screen, its place's word under it */
			'<div class="ldpw-spotmap" role="radiogroup" aria-label="' + esc(t('Where the button floats')) + '"><span class="ldpw-mini" aria-hidden="true"><i></i><i></i><i></i></span>' +
			SPOTS.map(function (id) { var on = bt.place === id; return '<button type="button" class="ldpw-spot' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-spot="' + id + '" data-f="spot:' + id + '" aria-label="' + esc(t(BTN_WORD.place[id])) + '" title="' + esc(t(BTN_WORD.place[id])) + '"></button>'; }).join('') +
			miniDoor(bt) + '</div><span class="ldpw-mapat">' + esc(t(BTN_WORD.place[bt.place] || '')) + '</span></div>', '', 'ldpw-maprow');
		/* THE LAB'S ORDER: Automatic, its icon in the menu, the map, the floating button's own rows, the icon, the name, the aurora */
		/* THE AURORA LIVES HERE (2026-10-06, Manuel: "they clearly belong to the button"): its switch and colours sat in
		   Settings, which is only the owner's own, while readers see the Aurora on the button. It rests on a name in the
		   menu and in the theme's slot, so the switch greys there and says why */
		var rests = w.rests;
		/* THE PAGE IN THREE (2026-12-18, Manuel and Codex): who sees the button, where it stands, how it looks; each group as Design's,
		   on the same columns. Sharing (copying, preview links) went to Styles; the Aurora shows only where it can be seen. */
		var grp = function (name, rows) { return rows ? '<section class="ldpw-dgroup" aria-label="' + esc(name) + '">' + (name ? gtitle(name) : '') + box(rows).replace(/<small>/g, '<small class="ldpw-about">') + '</section>' : ''; };
		/* A NOTE ONLY WHEN IT HAPPENS (2026-12-21, Codex): Floating, and the button is in the site's menu all the same (a phone keeps it in its bar) */
		var door = (dockOn && dkFrame ? (function () { try { return dkFrame.contentDocument; } catch (e) { return null; } }()) : null) || document, dd = door.querySelector('.architrave-panel-opener');
		var kept = !auto && dd && /^(menu|slot)$/.test(dd.getAttribute('data-docked') || ''); /* a phone's bar or its menu */
		/* HIDDEN ON LAYOUT (2026-12-23): the site's Settings button is off for readers there, and this button is that one; the row says so and rests */
		var gone = siteOffer('showSettings') && siteOffer('showSettings').value === 'hide', rest = function (h) { return gone ? h.replace(/<button type="button" role="radio"/g, '<button type="button" role="radio" disabled') : h; };
		var out = (gone ? '<p class="ldpw-hint ldpw-gnote">' + esc(t('Hidden from readers on the Layout page.')) + '</p>' : '') + grp('', row(t('Visible to'), rest(seg('who', gone ? 'me' : bt.who, [['everyone', t('Everyone')], ['me', t('Only me')]], t('Who sees the button')))) +
				row(t('Placement'), seg('bplace', auto ? 'menu' : 'float', [['menu', t('Automatic')], ['float', t('Floating')]], t('Placement'))) + map) +
			grp(t('Look'), auto ? /* in the menu: the icon beside the name, which icon, the name */
				(inMenu ? bSwitch('icon', 'Show icon', bt.icon !== false, false, t('Beside the name in the menu')) : '') + (inMenu && bt.icon === false ? '' : bPop('glyph', 'Icon', bt)) + nameRow(bt) :
				/* floating, in the order one builds a button (2026-12-18, Codex): how big, what it shows, its name, its shape, its colour, its light */
				row(t('Size'), seg('bsize', bt.size, BTN_ORDER.size.map(function (id) { return [id, t(BTN_WORD.size[id])]; }), t('Size'))) + bPop('glyph', 'Icon', bt) + bPop('show', 'Show name', bt) +
				(bt.show !== 'icon' ? nameRow(bt) : '') + row(t('Shape'), seg('bcorners', bt.corners === 'round' ? 'round' : 'site', BTN_ORDER.corners.map(function (id) { return [id, t(BTN_WORD.corners[id])]; }), t('Shape'))) + bPop('color', 'Colour', bt) +
				(AURORA_AWAY || rests ? '' : bSwitch('aurora', 'Aurora', bt.aurora, false, t('A band of light round the button')) + (bt.aurora ? bandRow(bt) : ''))); /* the Aurora is put away for now (2026-12-18, Manuel: "not there yet"); its choice is kept */
		return kept ? out.replace(/(<section class="ldpw-dgroup"[^>]*>)/, '$1<p class="ldpw-hint ldpw-gnote">' + esc(t('On this screen Vibetiles opens from the site’s menu.')) + '</p>') : out;
	}
	/* A SITE SETTING SHOWS AT ONCE (2026-09-28): the engine takes it before the server answers, so the window is drawn
	   now and once more when the answer comes (it waited for the round trip, a slow press on a real site) */
	/* THE ANSWER LEAVES THE FOCUS WHERE THE OWNER WENT (2026-12-19, Codex): a save that comes back while the owner is already on
	   another row draws the page and keeps them there; only a focus still on the control, or lost, goes back to it */
	function btnWrite(p, focus) { render(focus); p.then(function () { var a = document.activeElement, still = !a || a === document.body || !!(focus && a.matches && a.matches(focus)); render(still ? focus : undefined); }, failed); }

	/* ===== CHANGES: what differs from the style as it was saved or published, each with its own way back ===== */
	/* names that stand alone (Undo, Changes, Versions): the row says Main on the Buttons page, Undo says Main buttons */
	var ALONE = { primaryButton: 'Primary buttons', secondaryButton: 'Secondary buttons', tertiaryButton: 'Tertiary buttons', currentItem: 'Current page in menu', links: 'Links in text', buttonColour: 'Button colour', buttonShape: 'Pill buttons' };
	var WIDTH_WORD = { content: 'Content', wide: 'Wide', full: 'Full' };
	var VALUE_WORD = { radius: { none: 'Square', small: 'Small', medium: 'Medium', large: 'Large', xlarge: 'Very large', theme: 'Theme’s own' }, borderWidth: { none: 'None', hairline: 'Hairline', '1': '1 px', '2': '2 px', '3': '3 px', '5': '5 px' }, buttonColour: BUTTON_WORD, titleWidth: WIDTH_WORD, pictureWidth: { content: 'Content', wide: 'Wide', full: 'Wide, first one full' }, buttonShape: { match: 'Off', pill: 'On' } };
	var VALUE_UNIT = { lineLength: ' letters', borderStrength: ' %', frameWidth: ' px', spaceInside: ' px', spaceItems: ' px', spaceSections: ' px', spaceTitle: ' px' };
	var DIAL_WORD = { font: 'Font', weight: 'Weight', size: 'Size', categorySize: 'Category line', letterSpacing: 'Letter spacing', capitals: 'Capitals', italic: 'Italic', lineHeight: 'Line spacing', align: 'Alignment', colour: 'Colour' };
	var TOP_WORD = { face: 'Reading font', sans: 'Interface font', reading: 'Size', leading: 'Line spacing', palette: 'Colour', preset: 'Colour', tint: 'Colour', accent: 'Accent' };
	var TOP_SECTION = { face: 'type', sans: 'type', reading: 'type', leading: 'type', roles: 'type', textEdge: 'type', opening: 'type', palette: 'colour', preset: 'colour', tint: 'colour', accent: 'colour', colours: 'colour', effects: 'effects' };
	function changeName(path) {
		var p = path.split('.'), s = St();
		if (p[0] === 'roles') {
			var r = t(roleMeta(p[1]).label);
			return r + ' › ' + t(DIAL_WORD[p[2]] || p[2]);
		}
		if (p[0] === 'colours') return label('colours.{side}.' + p[2]) + ' › ' + t(p[1] === 'dark' ? 'Dark' : 'Light');
		if (p[0] === 'effects') return t(FX_NAME[p[1]] || p[1]) + ' › ' + label(path);
		/* the row's own name first (LAB_LABEL), so the list says what the page says (2026-10-06, the sweep: most keys showed as code) */
		if (ALONE[p[0]]) return t(ALONE[p[0]]); /* a row's short name says more with its noun when it stands alone */
		if (LAB_LABEL[p[0]] || (setting(p[0]) && setting(p[0]).label)) return label(p[0]);
		var x = setting(p[0]);
		return x && x.label ? nm(x) : TOP_WORD[p[0]] ? t(TOP_WORD[p[0]]) : p[0];
	}
	function changeValue(path, v) {
		var k = path.split('.').pop();
		if (typeof v === 'boolean') return t(v ? 'On' : 'Off');
		if (v === '' || v === null || v === undefined) return t('Default');
		if (isHex(v)) return v.toUpperCase();
		if (St() && St().guest() && GUEST_REST[k] === v) return t('As the theme'); /* as the row's menu says it (Codex) */
		var w = (PICK_WORD[path] && PICK_WORD[path][v]) || (PICK_WORD[k] && PICK_WORD[k][v]) || (LEVEL_WORD[k] && LEVEL_WORD[k][v]) || (k === 'weight' && WEIGHT_LABEL[v]) || (k === 'markercolour' && MARKER_WORD[v]) || (k === 'button' && BUTTON_WORD[v]);
		if (path.indexOf('roles.') === 0 && k === 'size') { var px = (St().typeSizes(path.split('.')[1]).filter(function (x) { return x.id === String(v); })[0] || {}).px; return px ? px + ' px' : String(v); }
		if (path.indexOf('roles.') === 0 && k === 'categorySize') { if (v === 'same') return t('Follows Size'); var cpx = (St().typeSizes('meta', 'categorySize').filter(function (x) { return x.id === String(v); })[0] || {}).px; return cpx ? cpx + ' px' : String(v); }
		if (path.indexOf('roles.') === 0 && k === 'lineHeight' && LINE_WORD[v]) return t(LINE_WORD[v]);
		if (path.indexOf('roles.') === 0 && k === 'letterSpacing' && LETTER_WORD[v]) return t(LETTER_WORD[v]);
		if (path.indexOf('roles.') === 0 && k === 'font') return faceName(v);
		/* the words and units the rows show (2026-10-06, the sweep: "none", "wide", "hairline", a bare "45") */
		if (!w && VALUE_WORD[k]) w = VALUE_WORD[k][v];
		if (!w && VALUE_UNIT[k]) return v + VALUE_UNIT[k];
		return w ? t(w) : k === 'size' ? v + ' px' : String(v);
	}
	/* WHERE A CHANGE IS DRAWN, one answer for the list of changes, the blue dots and Revert <page>
	   (2026-10-01, the panel audit): the three asked the settings list each in their own way, and the
	   list files a row by its old page. The Buttons page's rows were filed under Corners and lines and
	   Colour, the two lights' wells under Colour, the headings' and category line's colours under
	   Colour, and a chosen preset nowhere, so Revert Colour reverted the lights and left the preset. */
	var DRAWN_ON = { pictureFilter: 'pictures', colourOnHover: 'pictures', dimInDark: 'pictures', pictureFrame: 'pictures', frameWidth: 'pictures', pictureEdge: 'pictures', buttonColour: 'buttons', radius: 'corners-and-lines', borderWidth: 'corners-and-lines', borderStrength: 'corners-and-lines', fill: 'corners-and-lines', lineLength: 'layout', titleWidth: 'layout', pictureWidth: 'layout', button: 'buttons', buttonShape: 'corners-and-lines', primaryButton: 'buttons', secondaryButton: 'buttons', tertiaryButton: 'buttons', tags: 'buttons', links: 'buttons', currentItem: 'buttons' };
	var WELL_ON = { button: 'buttons', title: 'type', headings: 'type', meta: 'type' }; /* own colours on Title, Headings and Small text only (2026-12-08) */
	function changeSection(path) {
		var p = path.split('.'), k = p[0], x = setting(k);
		if (k === 'colours') return WELL_ON[p[p.length - 1]] || 'colour';
		return DRAWN_ON[k] || TOP_SECTION[k] || (x && x.section) || '';
	}
	/* WHERE A CHANGE IS IN STEP ONE (the audit: no old page names): Design and the group of its nearest row, or "not shown yet" */
	function designWhere(path) {
		var k = nearKey(path), g = k ? DESIGN_GROUPS.filter(function (x) { return x[1].some(function (r) { return r[0] === k; }); })[0] : null;
		if (!g && areaOf(k) === 'buttons') return t('Design') + ' › ' + t('Links and Buttons');
		if (!g && areaOf(k) === 'pictures') return t('Design') + ' › ' + t('Pictures');
		if (!g && areaOf(k) === 'colour') return t('Design') + ' › ' + t('Colour');
		if (!g && areaOf(k) === 'shape') return t('Design') + ' › ' + t('Space and Shape');
		if (!g && areaHas(k)) return t('Design') + ' › ' + t('Type') + ' › ' + t(k.split('.')[1] === 'body' ? 'Reading text' : 'Headings');
		return g ? t('Design') + ' › ' + t(g[0]) : t('Not shown yet');
	}
	function sectionName(id) { var l = sections().filter(function (x) { return x.id === id; })[0]; return l ? l.name : ''; }
	function changesPage() {
		var s = St(), list = s.changes(), x = s.tile(s.current()), name = nm(x);
		if (!list.length) return '<p class="ldpw-hint ldpw-center">' + esc(t('No changes. {name} is as it was saved.').replace('{name}', name)) + '</p>';
		var was = s.versions && s.versions(), saved = was && was.saved; /* the style as last saved: each change says what it was */
		var at = function (r, path) { return path.split('.').reduce(function (o, k) { return o && typeof o === 'object' ? o[k] : undefined; }, r); };
		return '<section class="ldpw-dgroup">' + gtitle(name + ' · ' + t(list.length === 1 ? 'One change' : '{n} changes').replace('{n}', list.length)) + /* the style and the count, not a paragraph (2026-12-19, Codex) */
			box(list.map(function (c) {
				var sec = changeSection(c.path), where = STEP1 ? designWhere(c.path) : sec ? sectionName(sec) : '', pk = /^colours\.(light|dark)\.(background|text|accent)$/.exec(c.path), old = saved ? at(saved, c.path) : undefined, old0 = old === undefined && pk && saved && saved.preset ? recColours(saved, pk[1])[pk[2]] : old, val = (saved ? changeValue(c.path, old0) + ' → ' : '') + changeValue(c.path, c.value), cn = changeName(c.path);
				return '<div class="ldpw-r"><button type="button" class="ldpw-lb ldpw-golink" data-goto="' + esc(sec) + '" data-f="goto:' + esc(c.path) + '"' + (sec ? '' : ' disabled') + '>' + esc(changeName(c.path)) + '<small>' + (isHex(c.value) ? '<i class="ldpw-dotwell" style="background:' + esc(c.value) + '"></i>' : '') + esc(val + (where ? ' · ' + where : '')) + '</small></button>' +
					'<button type="button" class="ldpw-get" data-revert="' + esc(c.path) + '" data-f="revert:' + esc(c.path) + '" aria-label="' + esc(t('Revert {name}').replace('{name}', cn)) + '">' + esc(t('Revert')) + '</button></div>'; /* each Revert says what it reverts (the audit) */
			}).join('')) +
			'</section><button type="button" class="ldpw-plain ldpw-prune" data-act="revert-all" data-f="act:revert-all">' + esc(t(resetWord(x) + '…')) + '</button>';
	}
	/* THE BAR'S ••• MENU: the page of changes, the search, and the way back for everything */
	var moreCopy = false; /* the ••• menu showing its Copy As rows */
	function barMore() {
		var s = St(), n = s ? s.changes().length : 0;
		var ed = s && s.editable();
		/* THE LAB'S ••• MENU: undo, then the style's own acts, copy and paste, the text size, the way back, then the panel's Settings and the current window */
		var x0 = s && s.tile ? s.tile(s.current()) : null;
		/* DOCKED (2026-12-10, the owner: the column's head was crammed): the head keeps close, undo, ••• and Save; choosing on the
		   page, the page at 100% and Preview as Reader come here (comparing stays on M) */
		/* THE MENU IN FOUR (2026-12-19, Manuel with Codex: fewer, clearer rows): finding (Search, Choose on Page), this style's
		   history (Changes while there are some, Browse Versions… where there are versions, Save As…), carrying it (Copy Style ›,
		   Paste, Share Preview), the window's own pages. What changes the view went to View; Reset Style is on the Changes page
		   and on the style's own menu; Copy Style opens its formats, the link first. */
		if (menu !== 'barmore') moreCopy = false;
		var hasVer = x0 && !x0.host && !TRY();
		MENU.barmore = { label: t('More'), items: moreCopy ? [['<more', t('Copy Style')], null, ['copystyle', t('Style Link') + '  ⌥⌘C'], ['copycss', 'CSS'], ['copyjson', 'JSON'], ['copytheme', 'theme.json']] :
			[['cmdk', t('Search…') + '  ⌘K']].concat(cardOn() ? [['aim', t('Choose on Page') + '  ⌥-click', !ed, '', '', '', aiming]] : [], [null],
				n && x0 && !x0.host ? [['changes', t('Changes') + ' (' + n + ')']] : [], hasVer ? [['versions', t('Browse Versions…')]] : [], TRY() ? [] : [['saveas', t('Save As…'), saveAsOff(x0)]], [null],
				[['copyas', t('Copy Style') + '  ›']], [['pastestyle', t('Paste Style…') + '  ⌥⌘V']], TRY() ? [] : [['share', t('Share Preview…')]],
				TRY() ? [] : [null, ['button', t('Vibetiles Button…')], ['settings', t('Window…')]]).filter(function (x, i, a) { return x || (i && a[i - 1] && i < a.length - 1); }), pick: function (a) {
			if (a === 'copyas') { moreCopy = true; menu = 'barmore'; return; }
			if (a === '<more') { moreCopy = false; menu = 'barmore'; return '[data-pick="barmore|copyas"]'; } /* back up one, on the row it came from */
			if (a === 'aim') { menu = null; if (!prefs.seenAim) { prefs.seenAim = true; savePrefs(); } aimSet(!aiming); render(); return; }
			if (a === 'dock') { menu = null; dockToggle(); return; }
			if (a === 'reader') { window.open(asReaderUrl(), '_blank'); return; }
			if (a === 'redo') { if (s && s.canRedo && s.canRedo()) { lookEnds(s); s.redo(); render('[data-menu="barmore"]'); } }
			else if (a === 'copycss' || a === 'copyjson' || a === 'copytheme') copyCode(a === 'copycss' ? 'css' : a === 'copytheme' ? 'theme' : 'json');
			else if (a === 'changes') { showChanges = true; showVersions = false; editing = null; }
			else if (a === 'saveas') askSaveAs(nm(s.tile(s.current())), '[data-menu="barmore"]');
			else if (a === 'versions') openVersions();
			else if (a === 'starters') { s.restoreStarters().then(function (n) { done(n ? t('Starter styles restored') : t('All starter styles are here')); section = 'styles'; render(); }, failed); }
			else if (a === 'cmdk') openCmd();
			else if (a === 'revertall') askRevertAll();
			else if (a === 'copystyle') copyStyle();
			else if (a === 'pastestyle') askPaste();
			else if (a === 'bigger' || a === 'smaller' || a === 'actual') zoomBy(a);
			else barAct(a);
		} };
		/* THE BLUE DOT (2026-10-05, Manuel: "it would have a blue dot or something"): on ••• while the style has changed since it began, so Reset Style is found */
		var dot = changedSince(x0, n);
		return '<button type="button" class="ldpw-circ' + (dot ? ' has-dot' : '') + '" aria-haspopup="menu" aria-expanded="' + (menu === 'barmore') + '" data-menu="barmore" data-f="menu:barmore" aria-label="' + esc(t('More') + (dot ? ', ' + t('Changed') : '')) + '" title="' + esc(t('More')) + '">' + svg(GLYPH.more) + (dot ? '<i class="ldpw-badge" aria-hidden="true"></i>' : '') + '</button>';
	}
	/* the acts the ••• menus share with the window's own buttons */
	function barAct(a) {
		if (a === 'undo') { var s = St(); if (s && s.canUndo()) { lookEnds(s); s.undo(); render('[data-menu="barmore"]'); } }
		else if (a === 'aim') { var b = win.querySelector('[data-act="aim"]'); if (b) b.click(); }
		else if (a === 'commit') commitPress();
		else if (a === 'share') askShare();
		else if (a === 'button' && !TRY()) { sq = null; section = 'button'; role = null; fontFor = null; area = null; editing = null; showChanges = false; showVersions = false; phoneList = false; render('[data-menu="barmore"]'); }
		else if (a === 'settings' && !TRY()) { sq = null; section = 'settings'; role = null; fontFor = null; area = null; editing = null; showChanges = false; showVersions = false; phoneList = false; render('.ldpw-nav.is-on, [data-menu="barmore"]'); }
		else if (a === 'ask') { asking = true; render('x'); }
	}
	/* on the panel's Settings page: the way back to a style's pages, the search and the current window */
	function settingsMore() {
		MENU.barmore = { label: t('More'), items: [['cmdk', t('Search…') + '  ⌘K'], null].concat(current().id === 'button' ? [] : [['button', t('Vibetiles Button…')]], current().id === 'settings' ? [] : [['settings', t('Window…')]]), pick: function (a) {
			if (a === 'cmdk') openCmd(); else if (a === 'dock') dockToggle(); else if (a === 'bigger' || a === 'smaller' || a === 'actual') zoomBy(a); else barAct(a);
		} };
		return '<button type="button" class="ldpw-circ" aria-haspopup="menu" aria-expanded="' + (menu === 'barmore') + '" data-menu="barmore" data-f="menu:barmore" aria-label="' + esc(t('More')) + '" title="' + esc(t('More')) + '">' + svg(GLYPH.more) + '</button>';
	}
	/* COPY AS CSS OR JSON (the lab's): the look as it stands on the page, for a developer or an AI */
	function copyCode(kind) {
		var s = St(), code = '';
		if (kind === 'json') { try { code = JSON.stringify(JSON.parse(s.exportStyle()), null, 2); } catch (e) { code = ''; } }
		else if (kind === 'theme') code = themeJson();
		else {
			var cs = getComputedStyle(document.documentElement), name = styleName();
			code = '/' + '* ' + name + ', made with Vibetiles *' + '/\n:root {\n' + ['--surface-base', '--surface-canvas', '--surface-raised', '--text-primary', '--text-secondary', '--text-muted', '--accent', '--accent-contrast', '--line', '--radius-sm', '--radius-lg', '--radius-control', '--radius-row', '--font-reading', '--font-sans', '--text-reading-body', '--text-article-title']
				.map(function (k) { var v = cs.getPropertyValue(k).trim(); return v ? '  ' + k + ': ' + v + ';' : ''; }).filter(Boolean).join('\n') + '\n}\n';
		}
		if (!code) { done(t('Could not copy')); render(); return; }
		copyText(code, t(kind === 'css' ? 'CSS Copied' : kind === 'theme' ? 'theme.json Copied' : 'JSON Copied'));
	}
	/* COPY AS THEME.JSON (2026-10-06, the whole-panel pass E2, Manuel: "go with your recommendations"): the style in WordPress's own
	   words, a style variation any block theme and any AI that knows WordPress can use without the plugin. A variation has one side,
	   so it is the side shown now; the other side, the space jobs and the picture looks stay out, and its description says so. */
	function themeJson() {
		var s = St(), cs = getComputedStyle(document.documentElement), v = function (k) { return cs.getPropertyValue(k).trim(); };
		var body = s.type('body') || {}, head = s.type('headings') || {}, title = s.type('title') || {};
		/* read off the page as drawn, so another theme's own faces and sizes come out, not Architrave's tokens */
		var at = function (sels) { var list = sels.split(', '); for (var i = 0; i < list.length; i++) { var e = [].slice.call(document.querySelectorAll(list[i])).filter(function (x) { return !x.closest('#ldp-window, .reading-panel') && x.getClientRects().length; })[0]; if (e) return getComputedStyle(e); } return null; }; /* the first of the list that the page has, in the list's order */
		var pText = at('.wp-block-post-content > p, .entry-content > p, main p'), pUi = at('.wp-block-navigation-item__content, nav a, button'), pH1 = at('h1.wp-block-post-title, h1');
		var face = function (c, slug, name) { return c && c.fontFamily ? { slug: slug, name: name, fontFamily: c.fontFamily } : null; };
		var fonts = [face(pText, 'reading', 'Reading'), face(pUi, 'interface', 'Interface')].filter(Boolean);
		var pal = [['background', 'base', 'Background'], ['background2', 'ground', 'Ground'], ['card', 'card', 'Cards'], ['text', 'contrast', 'Text'], ['mutedText', 'soft', 'Soft text'], ['accent', 'accent', 'Accent']]
			.map(function (c) { return { slug: c[1], name: c[2], color: s.colour(c[0]) }; });
		var pBtn = at('.wp-element-button, .wp-block-button__link, .quire-button.primary'), P = function (slug) { return 'var(--wp--preset--color--' + slug + ')'; }, radius = pBtn ? pBtn.borderTopLeftRadius : v('--radius-control');
		var btn = s.get('buttonColour') === 'text' ? P('contrast') : s.get('buttonColour') === 'own' ? s.colour('button') : P('accent');
		var tj = {
			$schema: 'https://schemas.wp.org/trunk/theme.json', version: 3, title: styleName(),
			description: 'Made with Vibetiles: the ' + (s.side() === 'dark' ? 'dark' : 'light') + ' side only (a style variation has one side). Left out: the other side, the space between parts, picture looks, line and box styles.',
			settings: { color: { palette: pal }, typography: { fontFamilies: fonts } },
			styles: {
				color: { background: P('base'), text: P('contrast') },
				typography: { fontFamily: fonts[0] ? 'var(--wp--preset--font-family--reading)' : undefined, fontSize: pText ? pText.fontSize : body.px ? body.px + 'px' : undefined, lineHeight: pText && /px$/.test(pText.lineHeight) ? String(Math.round(parseFloat(pText.lineHeight) / parseFloat(pText.fontSize) * 100) / 100) : undefined },
				elements: {
					link: { color: { text: P('accent') } },
					heading: { typography: { fontWeight: head.weight ? String(WEIGHT_NUMBER[head.weight] || 600) : undefined }, color: { text: P('contrast') } },
					h1: { typography: { fontSize: pH1 ? pH1.fontSize : title.px ? title.px + 'px' : undefined, fontWeight: pH1 ? pH1.fontWeight : title.weight ? String(WEIGHT_NUMBER[title.weight] || 700) : undefined } },
					button: { color: { background: btn, text: P('base') }, border: radius ? { radius: radius } : undefined },
					caption: { color: { text: P('soft') } }
				}
			}
		};
		return JSON.stringify(tj, null, 2); /* undefined fields fall out */
	}
	function copyStyle() {
		var link = St().shareLink(); if (!link) return;
		copyText(link, t('Style Copied as a Link'));
	}
	function askPaste() {
		asking = { title: t('Paste a Style'), text: t('Paste a style link from any site with Vibetiles. It comes in as a style of your own; the one you are on stays as it is.'), field: '', fieldLabel: t('Style or link'), go: t('Paste'), back: '[data-menu="barmore"]', run: function (v) {
			/* SEEN BEFORE IT COMES IN (2026-12-19, Codex): the link is read first; its name and look are shown, then Add Style */
			var a1 = asking;
			return St().peekLink(v).then(function (rec) {
				if (!rec) throw new Error('no style');
				if (asking !== a1) return 'gone'; /* closed while the link was read: nothing opens again (2026-12-19, Codex) */
				var c = recColours(rec), fonts = rec.roles || {}, fn = function (r) { var f = fonts[r] && fonts[r].font; return f ? String(f).replace(/-/g, ' ').replace(/\b\w/g, function (m) { return m.toUpperCase(); }) : t('As your theme'); };
				var look = [['Background', c.background], ['Text', c.text], ['Accent', c.accent]].filter(function (w) { return isHex(w[1]); });
				setTimeout(function () {
					if (asking) return; /* another question took its place */
					asking = { title: t('Add “{name}”?').replace('{name}', String(rec.label || '').trim().slice(0, 40) || t('Pasted style')), look: look, text: t('Reading font: {a}. Headings: {b}.').replace('{a}', fn('body')).replace('{b}', fn('headings')) + ' ' + t('It comes in as a draft of your own.'), go: t('Add Style'), back: '[data-menu="barmore"]', run: function () {
						return St().importLink(JSON.stringify(rec)).then(function (id) { if (!id) throw new Error('no style'); section = 'colour'; done(t('Style Pasted')); }); /* the style shown is the style added, read once (2026-12-19, Codex) */
					}, fail: t('That style couldn’t be added. Try again.') };
					render('[data-act="ask-go"]');
				}, 0);
				return 'next';
			});
		}, fail: t('That isn’t a style link. Copy one with Copy Style, then paste it here.') };
		render('#ldpw-ask-field');
	}
	/* RESET STYLE (0.34.0, Manuel: "it was clear before where I could find it and now it's not clear anymore"): a style on the site saves itself,
	   so there is no "published" to go back to and Revert to Published stood grey. It goes back to where the style began, which the site
	   keeps; a style of one's own or Original goes back to how it was saved, as it did. Grey only when it already is that. */
	/* (2026-10-05, his second word on it: only there when there is something to go back from; no grey entry, a blue dot instead) */
	/* RESET SAYS WHERE IT GOES (2026-12-19, Codex): a style on the site back to how it was first made, any other back to how it was saved */
	function resetWord(x) { var s = St(); return x && x.site && s.startRecord && s.startRecord(x.id) ? 'Reset to How It Began' : 'Discard Changes'; }
	/* A RECORD'S THREE COLOURS ON THIS SIDE (2026-12-19, Codex): a record names its preset and writes only what differs, so the preset fills the rest */
	function recColours(rec, side) {
		var st = St(), sd = side || (st.side && st.side()) || 'light', c = (rec && rec.colours && rec.colours[sd]) || {};
		var p = rec && rec.preset && st.presetSide ? st.presetSide(rec.preset, sd) : null; /* the preset's colours on that side */
		return { background: c.background || (p && p.paper), text: c.text || (p && p.ink), accent: c.accent || (p && p.accent) };
	}
	function changedSince(x, n) {
		var s = St(); if (!x || x.host) return false;
		var cur = x.id === s.current();
		if (x.site) { var st = s.startRecord ? s.startRecord(x.id) : null; return !!(st && s.startDiffers(st, cur ? null : x.id)); }
		return cur ? !!(n === undefined ? s.changes().length : n) : !!x.edited; /* a tile's menu asks without a count (2026-12-19, Codex) */
	}
	function askRevertAll(tile) {
		var s = St(), x = tile || s.tile(s.current()), st = x && x.site && s.startRecord ? s.startRecord(x.id) : null;
		if (!changedSince(x, x.id === s.current() ? s.changes().length : undefined)) { done(t('Already as it began')); return; } /* a tile's own menu asks about that tile, put on a moment later (2026-10-05) */
		if (st) { asking = { title: t('Reset “{name}” to how it began?').replace('{name}', nm(x)), text: t('Every change goes back to how the style was first made. Undo can bring the changes back.'), go: t('Reset to How It Began'), danger: true, back: '[data-menu="barmore"]', run: function () { if (x.id !== s.current()) s.choose(x.id); s.restoreVersion(st); done(t('Reset')); } }; return; }
		askRevertAllSaved(x);
	}
	function askRevertAllSaved(tile) {
		var s = St(), x = tile || s.tile(s.current());
		asking = { title: t('Discard changes to “{name}”?').replace('{name}', nm(x)), text: t('The style goes back to how it was saved. Undo can bring the changes back.'), go: t('Discard Changes'), danger: true, back: '[data-menu="barmore"]', run: function () { if (x.id !== s.current()) s.choose(x.id); s.revertAll(); done(t('Reverted')); } };
	}

	/* ===== VERSIONS: kept as you work and each time a style is published; one looked at on the page, then Restore (Undo takes it back) ===== */
	function openVersions() {
		if (St().previewing()) St().previewVersion(null); /* a version looked at ends first, so Now is what the page shows (2026-12-19, Codex) */
		showVersions = true; showChanges = false; editing = null; verSel = 'now'; verFail = false; verFromList = false;
		St().keepVersion(); /* what stands now is a version too */
		loadVer();
	}
	/* A SITE THAT DOES NOT ANSWER SAYS SO (2026-12-19, Codex): this browser's versions still show, with a line and Retry, as Preview Links */
	var verFail = false, verFromList = false; /* Versions opened from the phone's list: back goes to the list */
	function loadVer() { St().loadVersions().then(function (ok) { verFail = ok === false; if (open && showVersions) render(); }); }
	function when(ms) {
		if (!ms) return t('Earlier');
		var d = new Date(ms), day = new Date(), y = new Date(Date.now() - 864e5), lang = 'en'; /* the panel speaks English only (2026-10-05), its dates too */
		var hm = d.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
		return (d.toDateString() === day.toDateString() ? t('Today') : d.toDateString() === y.toDateString() ? t('Yesterday') : d.toLocaleDateString(lang, { day: 'numeric', month: 'long' })) + ', ' + hm;
	}
	/* the rows, newest first: Now, the kept ones, and the style as saved or published, each once */
	function versionRows() {
		var s = St(), v = s.versions(); if (!v) return null;
		var base = { key: 'base', record: v.saved, t: v.savedAt, base: true };
		var list = v.list.slice(); if (v.site && v.savedAt) list.push(base);
		list.sort(function (a, b) { return b.t - a.t; });
		if (!(v.site && v.savedAt)) list.push(base);
		var rows = [{ key: 'now', record: v.now, now: true }];
		list.forEach(function (r) { if (r.record && (r.base || s.versionDiff(r.record, rows[rows.length - 1].record).length || s.versionDiff(rows[rows.length - 1].record, r.record).length)) rows.push(r); });
		return { rows: rows, site: v.site, own: v.own };
	}
	function diffWords(a, b) {
		var names = [];
		St().versionDiff(a, b).forEach(function (p) { var n = changeName(p); if (names.indexOf(n) === -1) names.push(n); });
		return names.length ? names.slice(0, 3).join(', ') + (names.length > 3 ? ' ' + t('and {n} more').replace('{n}', names.length - 3) : '') : t('No changes');
	}
	function versionsPage() {
		var s = St(), x = s.tile(s.current()), v = versionRows();
		if (!v) return '<p class="ldpw-hint ldpw-center">' + esc(t('Original has no versions. It is your theme as it is.')) + '</p>';
		var rows = v.rows, sel = rows.some(function (r) { return r.key === verSel; }) ? verSel : 'now';
		return '<p class="ldpw-hint">' + esc(t('Versions of {name} are kept as you work. Choose one to see it on the page.').replace('{name}', nm(x))) + '</p>' +
			box(rows.map(function (r, i) {
				var next = rows[i + 1], on = r.key === sel;
				var name = r.now ? t('Now') : r.base ? (v.site || v.own ? t('Last Saved') : t('As It Comes')) : (r.published ? t('Saved') + ', ' : '') + when(r.t); /* a style on the site saves itself; "Published" said readers saw a draft too (2026-12-19, Codex) */
				var sub = r.base ? (v.site && r.t ? when(r.t) + ' · ' + t(x && x.seen ? 'What readers see' : 'Hidden from readers') : t('Before any of these changes')) : next ? diffWords(r.record, next.record) : '';
				return '<div class="ldpw-r' + (on ? ' is-on' : '') + '"><button type="button" class="ldpw-lb ldpw-golink" data-ver="' + esc(r.key) + '" data-f="ver:' + esc(r.key) + '" aria-pressed="' + on + '">' + esc(name) + '<small>' + esc(sub) + '</small></button>' +
					(on && !r.now ? '<span class="ldpw-acts"><button type="button" class="ldpw-get" data-ver="now" data-f="ver:back">' + esc(t('Back to Now')) + '</button><button type="button" class="ldpw-get" data-restore="' + esc(r.key) + '" data-f="restore">' + esc(t('Restore')) + '</button></span>' : on ? '<span class="ldpw-val">' + esc(t('Showing')) + '</span>' : '') + '</div>'; /* the one on the page says so, and the way back stands beside Restore */
			}).join('')) + (verFail ? box('<div class="ldpw-r"><span class="ldpw-lb ldpw-soft">' + esc(t('Couldn’t load the site’s versions')) + '</span><button type="button" class="ldpw-get" data-act="verretry" data-f="act:verretry">' + esc(t('Retry')) + '</button></div>') : '');
	}
	function pickVersion(key) {
		var v = versionRows(), r = v && v.rows.filter(function (x) { return x.key === key; })[0]; if (!r) return;
		verSel = key;
		St().previewVersion(r.now ? null : r.record);
		render('[data-ver="' + key + '"]');
	}
	function restoreVersion(key) {
		var v = versionRows(), r = v && v.rows.filter(function (x) { return x.key === key; })[0]; if (!r) return;
		St().restoreVersion(r.record); verSel = 'now';
		done(t('Version Restored'));
		render('[data-ver="now"]');
	}

	/* ===== ⌘K: every row of every page, found by its name; a pick opens the page and lights the row ===== */
	var cmd = null; /* { q, sel, index } while the search is open */
	/* THE OLD NAMES (2026-12-08): rows merged or renamed in the slimmer window are found by what they were called, and by the
	   words people type for them. Searched, never shown. */
	var SEARCH_ALSO = {
		'Position@site-layout': 'navigation menu sidebar left right top bottom bar rail', /* @: on that page only; the Vibetiles Button has a Position too (Codex) */
		'Font@site-layout': 'site title name logo font typeface sans serif', 'Size@site-layout': 'site title name logo font size bigger smaller',
		'Search@site-layout': 'search field search box find start end site name more',
		'Text edge': 'justified text justify justification hyphens hyphenation hyphenate ragged alignment',
		'Opening paragraph': 'drop cap dropcap initial letter cap lines first paragraph big first paragraph opening sentence lead',
		'Picture edge': 'picture shadow shadow line border outline',
		'Boxes': 'cards fields raised outlined filled surfaces boxes',
		'Line spacing': 'line height leading lines spacing between lines',
		'Letter spacing': 'tracking kerning character spacing letters',
		'Pill buttons': 'button corners button shape rounded buttons pill',
		'Pictures': 'pictures in the text figure width wide pictures',
		'Picture look': 'filter grayscale black white duotone colour on hover',
		'Frame': 'picture frame frame width border',
		'Between paragraphs': 'paragraph spacing indent indented first line',
		'Colour': 'preview side appearance dark light mode night day automatic palette',
		'Window': 'settings preferences appearance dark light reduce motion sounds tips keyboard shortcuts',
		'Corners': 'radius rounded corners square',
		'Lines': 'border width lines hairline',
		'Vibetiles Button': 'design button floating button panel button button place icon name visible position shape placement'
	};
	function hayOf(e) { return (e.label + ' ' + e.where + ' ' + (e.also || '')).toLowerCase(); }
	/* THE ONE SEARCH (review 2 #7): the sidebar, ⌘K and the title's menu all find a row the same way, by its name, its page,
	   its choices and its old names; a name that starts with what was typed first, then the pages before the rows on them */
	function findSettings(index, q, max) {
		var words = String(q || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
		if (!words.length) return [];
		var hits = (index || []).filter(function (e) { var hay = hayOf(e); return words.every(function (w) { return hay.indexOf(w) !== -1; }); });
		hits.sort(function (a, b) { var A = a.label.toLowerCase().indexOf(words[0]) === 0 ? 0 : 1, B = b.label.toLowerCase().indexOf(words[0]) === 0 ? 0 : 1; return A - B || (a.where ? 1 : 0) - (b.where ? 1 : 0); });
		return hits.slice(0, max);
	}
	/* THE SIDEBAR'S SEARCH (2026-09-28, the lab's): typed in the sidebar, the results stand on the page side,
	   each with where it lives under it; ⌘K keeps its own floating search */
	var sq = null;
	function sqResults() { return findSettings(sq.index, sq.q, 60); }
	function searchPage() {
		var res = sqResults();
		if (!res.length) return '<p class="ldpw-hint ldpw-center">' + esc(t('No results')) + '</p>';
		return box(res.map(function (e, i) { return '<button type="button" class="ldpw-r ldpw-navrow ldpw-sqhit" data-sqhit="' + i + '" data-f="sqhit:' + i + '"><span class="ldpw-lb">' + esc(e.label) + (e.where ? '<small>' + esc(e.where) + '</small>' : '') + '</span></button>'; }).join(''));
	}
	function firstText(el) { var n = el.firstChild; while (n && n.nodeType !== 3) n = n.nextSibling; return (n ? n.textContent : el.textContent).trim(); }
	function buildIndex() {
		var keepSq = sq; sq = null;
		var keep = { area: area, typeFor: typeFor, section: section, role: role, fontFor: fontFor, editing: editing, more: more, showChanges: showChanges, showVersions: showVersions, menu: menu };
		var out = [], seen = {}, holder = document.createElement('div');
		function collect(where, go) {
			holder.innerHTML = pageBody(current());
			holder.querySelectorAll('.ldpw-r > .ldpw-lb, .ldpw-top > .ldpw-lb, .ldpw-navrow > .ldpw-lb, .ldpw-nm').forEach(function (el) {
				if (el.closest('.ldpw-looks')) return; /* a drawn look's name is a choice, not a row */
				var lb = firstText(el), key = lb + '|' + where;
				if (!lb || seen[key]) return;
				seen[key] = 1;
				/* AND WHAT THE ROW HOLDS (2026-12-08, the walk-through: "drop cap", "justif", "shadow" found nothing): the names of its
				   choices, from its menu or its drawn looks, and the old names of the rows merged into it */
				var r = el.closest('.ldpw-r'), also = [];
				if (r) {
					r.querySelectorAll('[data-menu]').forEach(function (p) { var m = MENU[p.getAttribute('data-menu')]; if (m && m.items) m.items.forEach(function (x) { if (x && x[0] !== '@onpage') also.push(String(x[1])); }); /* not a line, not Show on Page (Codex) */ });
					r.querySelectorAll('.ldpw-lk .ldpw-nm').forEach(function (n) { also.push(n.textContent); });
				}
				var sm = el.querySelector && el.querySelector('small'); if (sm) also.push(sm.textContent); /* and its description line (the audit: "mat" finds Frame) */
				var alias = SEARCH_ALSO[lb + '@' + section] || SEARCH_ALSO[lb]; if (alias) also.push(alias);
				out.push({ label: lb, where: where, go: go, also: also.join(' ') });
			});
		}
		editing = null; fontFor = null; area = null; showChanges = false; showVersions = false; menu = null;
		['styles'].concat(STEP1 ? [DESIGN].concat(navOffer() ? [SITE_LAYOUT] : []) : sections().map(function (x) { return x.id; }), TRY() ? [] : ['button', 'settings']).forEach(function (id) {
			section = id; role = null; more = id === 'colour'; fxAll = id === 'effects'; /* what Colour keeps under Show More is found too, and opens it */
			var name = current().name;
			out.push({ label: name, where: '', go: { section: id }, also: SEARCH_ALSO[name] || '' });
			collect(name, { section: id, more: more });
			if (id === DESIGN && St() && St().editable()) { /* the groups' own pages */
				out.push({ label: t('Type'), where: name, go: { section: id, area: 'type', typeFor: 'body' }, also: 'typography fonts text' });
				GROUP_PAGES.type.who.forEach(function (w) { area = 'type'; typeFor = w[0]; collect(name + ' › ' + t('Type') + ' › ' + t(w[1]), { section: id, area: 'type', typeFor: w[0] }); });
				out.push({ label: t('Links and Buttons'), where: name, go: { section: id, area: 'buttons' }, also: 'button buttons primary secondary tertiary tags links menu current' });
				area = 'buttons'; collect(name + ' › ' + t('Links and Buttons'), { section: id, area: 'buttons' });
				out.push({ label: t('Pictures'), where: name, go: { section: id, area: 'pictures' }, also: 'picture pictures image images photo frame mat dim dark' });
				area = 'pictures'; collect(name + ' › ' + t('Pictures'), { section: id, area: 'pictures' });
				out.push({ label: t('Colour'), where: name, go: { section: id, area: 'colour' }, also: 'colour color colours colors background text soft muted grey date caption accent light dark side' });
				area = 'colour'; collect(name + ' › ' + t('Colour'), { section: id, area: 'colour' });
				out.push({ label: t('Space and Shape'), where: name, go: { section: id, area: 'shape' }, also: 'space spacing gap gaps room sections shape corners radius boxes cards outlined raised filled' });
				area = 'shape'; collect(name + ' › ' + t('Space and Shape'), { section: id, area: 'shape' });
				area = null;
			}
			if (id === 'type') roles().forEach(function (r) { if (St().gone('role:' + r.id)) return; role = r.id; more = true; collect(name + ' › ' + t(r.label), { section: 'type', role: r.id }); });
		});
		fxAll = false;
		area = keep.area; typeFor = keep.typeFor; section = keep.section; role = keep.role; fontFor = keep.fontFor; editing = keep.editing; more = keep.more; showChanges = keep.showChanges; showVersions = keep.showVersions; menu = keep.menu;
		MENU = {}; STOP = {}; viewsMenu(); sq = keepSq;
		return out;
	}
	function cmdResults() { return findSettings(cmd.index, cmd.q, 12); }
	function cmdListHTML() {
		if (!cmd.q.trim()) return '<p class="ldpw-hint ldpw-center">' + esc(t('Type the name of a setting, a page or a style.')) + '</p>';
		var res = cmdResults();
		if (!res.length) return '<p class="ldpw-hint ldpw-center">' + esc(t('No results')) + '</p>';
		cmd.sel = Math.min(cmd.sel, res.length - 1);
		return res.map(function (e, i) {
			return '<button type="button" class="ldpw-hit' + (i === cmd.sel ? ' is-sel' : '') + '" role="option" aria-selected="' + (i === cmd.sel) + '" data-hit="' + i + '" id="ldpw-hit-' + i + '"><span>' + esc(e.label) + '</span>' + (e.where ? '<small>' + esc(e.where) + '</small>' : '') + '</button>';
		}).join('');
	}
	function cmdHTML() {
		if (!cmd) return '';
		return '<div class="ldpw-veil ldpw-cmdveil" data-cmdveil><div class="ldpw-cmdk" role="dialog" aria-modal="true" aria-label="' + esc(t('Search Settings')) + '">' +
			'<label class="ldpw-search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg><input type="search" data-cmdq data-f="cmdq" role="combobox" aria-expanded="true" aria-controls="ldpw-cmdlist" aria-activedescendant="ldpw-hit-' + cmd.sel + '" placeholder="' + esc(t('Search Settings')) + '" value="' + esc(cmd.q) + '" autocomplete="off" spellcheck="false"></label>' +
			'<div class="ldpw-cmdlist" id="ldpw-cmdlist" role="listbox">' + cmdListHTML() + '</div>' +
			/* the site search's foot, the same three keys (2026-12-14: the window's search wears the site search's design) */
			'<div class="ldpw-cmdfoot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> ' + esc(t('Navigate')) + '</span><span><kbd>↵</kbd> ' + esc(t('Select')) + '</span><span><kbd>Esc</kbd> ' + esc(t('Close')) + '</span></div></div></div>';
	}
	function openCmd() { cmd = { q: '', sel: 0, index: buildIndex() }; menu = null; render('[data-cmdq]'); }
	function paintCmd() { var l = win.querySelector('.ldpw-cmdlist'); if (l) l.innerHTML = cmdListHTML(); var i = win.querySelector('[data-cmdq]'); if (i) i.setAttribute('aria-activedescendant', 'ldpw-hit-' + cmd.sel); }
	function pickCmd(i) { goTo(cmdResults()[i]); }
	function goTo(e) {
		if (!e) return; sq = null;
		cmd = null; section = e.go.section; role = e.go.role || null; fontFor = null; area = e.go.area || null; if (e.go.typeFor) typeFor = e.go.typeFor; editing = null; showChanges = false; showVersions = false; more = !!(e.go.role || e.go.more); phoneList = false;
		try { sessionStorage.setItem(KEY, section); } catch (x) { /* private window */ }
		if (section === 'effects' && e.where) fxFind = '>' + esc(e.label) + '<';
		render();
		if (!e.where) { var nav = focusSeen('[data-sec="' + section + '"]'); if (nav) nav.focus({ preventScroll: true }); return; }
		/* the row itself: scrolled to, lit for a moment, its control focused */
		var hit = null;
		win.querySelectorAll('.ldpw-scroll .ldpw-lb, .ldpw-scroll .ldpw-nm').forEach(function (el) { if (!hit && firstText(el) === e.label) hit = el; });
		if (!hit) { var ab = (e.go.area || section === SITE_LAYOUT) && focusSeen(e.go.area === 'buttons' ? '[data-menu="buttonColour"]' : e.go.area === 'colour' ? '.ldpw-scroll :is([data-seg="view"][aria-checked="true"], [data-edit])' : e.go.area === 'shape' ? '[data-stop="space"]' : e.go.area === 'pictures' ? '.ldpw-scroll .ldpw-box :is([aria-checked="true"], input):not([disabled])' : '.ldpw-dgroup > .ldpw-seg [aria-checked="true"]'); if (ab) ab.focus({ preventScroll: true }); return; }
		var rowEl = hit.closest('.ldpw-r, .ldpw-stile, .ldpw-tile') || hit;
		rowEl.scrollIntoView({ block: 'center' });
		rowEl.classList.add('is-found'); setTimeout(function () { rowEl.classList.remove('is-found'); }, 1600);
		var ctl = rowEl.matches('button') ? rowEl : rowEl.querySelector('[role="radio"][aria-checked="true"]') || rowEl.querySelector('input[type="range"]:not([disabled])') || rowEl.querySelector('button:not([disabled]):not([aria-disabled="true"]), input:not([disabled])') || win.querySelector('.ldpw-scroll [data-onoff="pictureFrame"] [aria-checked="true"]'); /* an off row (Frame width without a frame): the switch that wakes it (Codex) */ /* a slider before the value beside it (Codex); a group: its chosen option (review 14 #4) */
		if (ctl) ctl.focus({ preventScroll: true });
	}

	/* ===== THE FRAME ===== */
	function navButton(x) {
		var on = x.id === current().id && !(phone() && phoneList) && !(sq && sq.q.trim()); /* while searching no page is chosen, as the lab's */
		return '<button type="button" class="ldpw-nav' + (on ? ' is-on' : '') + '" data-sec="' + esc(x.id) + '" data-f="sec:' + esc(x.id) + '"' + (on ? ' aria-current="page"' : '') + '>' + mark(x.id) + '<span class="ldpw-lb">' + esc(x.name) + '</span></button>';
	}
	/* HOLD TO COMPARE (the prototype's, Photos' M key): as long as the button or M is held, the page shows the style as it was saved */
	var comparing = false, comparePill = null;
	function compareOn() {
		var s = St(), v = s && s.versions && s.versions();
		if (comparing || noStyle() || !v || !v.saved || !s.changes().length) return;
		comparing = true; s.previewVersion(v.saved);
		if (!comparePill) { comparePill = document.createElement('div'); comparePill.id = 'ldp-compare'; comparePill.setAttribute('role', 'status'); comparePill.setAttribute('data-ldp-own', ''); document.body.appendChild(comparePill); }
		comparePill.textContent = t('{name} without your changes').replace('{name}', s.name()); comparePill.hidden = false;
		var b = win && win.querySelector('[data-act="compare"]'); if (b) b.classList.add('is-aim');
	}
	function compareOff() {
		if (!comparing) return; comparing = false; St().previewVersion(null);
		if (comparePill) comparePill.hidden = true;
		var b = win && win.querySelector('[data-act="compare"]'); if (b) b.classList.remove('is-aim');
	}
	/* ONE TAB STOP THAT CAN BE SEEN (review 16 #1): the chosen style folded away under Drafts, or a font search that hides the
	   chosen face, left the group with no stop at all; the first one seen takes it */
	function rovingFix() {
		if (!win || RD()) return;
		['.ldpw-scroll .ldpw-tile[data-style]', '.ldpw-scroll .ldpw-frow'].forEach(function (q) {
			var all = [].slice.call(win.querySelectorAll(q)), seen = all.filter(function (x) { return x.getClientRects().length; });
			if (!seen.length || seen.some(function (x) { return x.tabIndex === 0; })) return;
			all.forEach(function (x) { x.tabIndex = -1; }); seen[0].tabIndex = 0;
		});
	}
	/* IS SOMEONE TYPING (the audit: P, M and ? fired from fields): the focused element, followed into the preview's frame, an
	   open shadow root or a frame of the page; a frame we may not look into (an embed) counts as typing */
	function typingNow(d) {
		var a = d.activeElement, n = 0;
		while (a && n++ < 8) {
			if (a.shadowRoot && a.shadowRoot.activeElement) { a = a.shadowRoot.activeElement; continue; }
			if (a.tagName === 'IFRAME' || a.tagName === 'FRAME') { var cd = null; try { cd = a.contentDocument; } catch (e) { cd = null; } if (!cd) return true; a = cd.activeElement; continue; }
			break;
		}
		return !!a && ((/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'range' && a.type !== 'checkbox' && a.type !== 'radio' && a.type !== 'button') || a.isContentEditable || /^(textbox|searchbox|combobox)$/.test(a.getAttribute && a.getAttribute('role') || ''));
	}
	document.addEventListener('pointerdown', function (e) {
		var b = win && e.target.closest && e.target.closest('#ldp-window [data-act="compare"]'); if (!b || b.disabled) return;
		e.preventDefault(); compareOn();
		var up = function () { document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); compareOff(); };
		document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
	}, true);
	document.addEventListener('keydown', function (e) {
		var typing = typingNow(document); /* an editable block is typing too (review 10 #10); so is a field in the preview, a shadow root or an embed (the audit) */
		if (!open || RD() || typing || e.metaKey || e.ctrlKey || e.altKey || cmd || asking) return;
		if ((e.key === 'm' || e.key === 'M') && !e.repeat) compareOn();
		if ((e.key === 'p' || e.key === 'P') && !e.repeat && !e.shiftKey && dockAble()) { e.preventDefault(); dockToggle(); } /* THE DOCK: preview beside, or the page at 100% */
	});
	document.addEventListener('keyup', function (e) { if (e.key === 'm' || e.key === 'M') compareOff(); });
	window.addEventListener('blur', compareOff);
	/* CHOOSE ON THE PAGE (the prototype's: Keynote's inspector follows the selection): with the aim on, or
	   with ⌥ held, a thing on the page shows its setting's name; clicked, the window opens that row and lights it.
	   The first match wins, so the specific parts come before the paragraph and the page. */
	var TARGETS = [
		/* THE DOOR ITSELF (0.56.35; Manuel, 2026-10-11: "I cannot select the wipe tile button"): the square in the rail's foot
		   and the floating button open the Button page, which is where they are set. They were shut out below, with the
		   window's own parts, so the pointer found nothing on them. */
		['.architrave-panel-opener, [data-live-design-slot], [data-reading-panel-open]', 'button', '', 'Vibetiles button'],
		['mark', 'colour', 'highlight', 'Highlighter'],
		/* THE CONTENT'S OWN BUTTONS TOO (2026-10-07, the pick audit): a Buttons block in an article is drawn as a main or an other
		   button (style.css THE BUTTONS), but no row here named it, so it fell through to Colour. .rail-newsletter-trigger was dead. */
		['.quire-button.primary, [data-ldp-button="main"], .quire-icon-button.filled, :is(.wp-block-post-content, .entry-content) .wp-block-button:not(.is-style-outline) > .wp-block-button__link', 'buttons', 'primaryButton', 'Primary buttons'],
		['.quire-button.ghost', 'buttons', 'tertiaryButton', 'Tertiary buttons'],
		['.quire-button, [data-ldp-button="secondary"], .wp-block-button.is-style-outline > .wp-block-button__link', 'buttons', 'secondaryButton', 'Secondary buttons'],
		['.article-tags a, .taxonomy-post_tag a', 'buttons', 'tags', 'Tags'],
		/* THE SITE'S NAME BEFORE THE CHOSEN ITEM (2026-10-02, Manuel: "on the page title I would like to have the setting for the page title but instead I get the button"): on the home page WordPress marks the name's link aria-current="page", so the Chosen item row below caught it. It follows Headings since the seven roles (lab/the-site-name.html). */
		['.wp-block-site-title', 'type', 'role:headings', 'Site name'],
		[':is(.sidebar-column, .mobile-panel, .wp-block-navigation) :is(.current-menu-item > a, .current-menu-item > .wp-block-navigation-item__content, [aria-current="page"]), .quire-segmented .is-active', 'buttons', 'currentItem', 'Current page in menu'], /* the menu's only: the page numbers' current one carries aria-current too and this row does not style it (his find, 2026-12-18) */
		/* A CAPTION BEFORE ITS PICTURE (2026-10-07, the pick audit): the picture's box swallowed the caption inside it, which Small text sizes. */
		['.wp-block-image figcaption, .wp-element-caption', 'type', 'role:meta', 'Small text'],
		['.article-media, .post-media, .wp-block-post-featured-image, .wp-block-image, .wp-block-post-content img', 'pictures', 'pictureFilter', 'Pictures'],
		['.wp-block-search__input, .comment-form textarea, .comment-form input:not([type="submit"]):not([type="checkbox"]), .quire-input, .quire-textarea, .quire-search-field, input.mailpoet_text, .wp-block-jetpack-subscriptions input[type="email"]', 'corners-and-lines', 'cards', 'Boxes'], /* the fields Boxes styles, no others (Codex, 2026-12-20) */
		[':is(.wp-block-post-content, .entry-content, .comment-content, .wp-block-comment-content, .comments-mentions-list) a:not(.wp-element-button, .wp-block-button__link, .quire-button, .card-cover)' /* the same links the style rules reach: a link card's cover is the card, not a link in the text (his find, 2026-12-18) */, 'buttons', 'links', 'Links in text'],
		/* THE SEVEN ROLES (2026-10-02): each part opens the role it answers to; the comments' parts too. Code before
		   the paragraph it sits in. */
		/* THE SECTIONS BAR'S KEY CAPS ARE INTERFACE, not code (the pick audit, 2026-10-07): before the kbd row below. */
		['.post-sections-key', 'type', 'role:interface', 'Interface'],
		['code, pre, kbd', 'type', 'role:code', 'Code'],
		['.wp-block-comment-author-name, .wp-block-comment-date, .wp-block-comment-reply-link', 'type', 'role:meta', 'Small text'],
		['.comment-form, .comment-respond form, .form-submit', 'type', 'role:interface', 'Interface'],
		['.wp-block-comments-title, .comment-reply-title, .comments-side-title', 'type', 'role:headings', 'Headings'],
		/* THE SMALL LINES THE TITLE CARRIES (Manuel, 2026-10-07, the About page's date: "i cant pick it"): style.css hands these to Small text, but no row here claimed them, so the date fell through to the page's Colour. Before the title, since the date sits inside the title's head. */
		['.page-updated, .head-count, .head-kind-sans, .listen-time, .post-gallery-caption, .author-box .wp-block-post-author__bio', 'type', 'role:meta', 'Small text'],
		/* THE WORDS INSIDE THE CARDS (2026-10-07, the pick audit: "every text style should be reached"): the cards' own boxes
		   used to stand above these rows and closest() took the words with the box. A card's name is Interface (the link
		   card's tokens), its grey line Small text, the support box's and the readers' note's words Reading text. */
		['.post-link-card .card-title, .theme-card .card-title, p.release-group-title, .release-route-title', 'type', 'role:interface', 'Interface'],
		['.post-link-card .card-sub, .theme-card .card-sub, p.release-checked, p.release-archive-banner, .related-row-date, .readers-note-date', 'type', 'role:meta', 'Small text'],
		['.support-box-text, .readers-note-body, .head-desc', 'type', 'role:body', 'Reading text'],
		/* an h1 inside the content is a heading of the text, not the page's title (style.css hands it the sub tokens) */
		['.wp-block-post-content > h1', 'type', 'role:headings', 'Headings'],
		['h1, .wp-block-post-title', 'type', 'role:title', 'Title'],
		[':is(.wp-block-post-content, .entry-content) :is(h2, h3, h4, h5, h6), .wp-block-heading', 'type', 'role:headings', 'Headings'],
		['.article-kicker, .post-kicker, .taxonomy-category', 'type', 'role:meta', 'Small text'], /* the category line follows Small text's size again (2026-12-08) */
		['.article-meta, .post-meta, .wp-block-post-date, .wp-block-post-terms, figcaption', 'type', 'role:meta', 'Small text'],
		/* EVERY TEXT THE LIST LEFT OUT (Manuel, 2026-10-07, the footer's credit: "where else can I not pick text?"). Found by
		   tools/check-pick-map.js on thirteen kinds of page: each text's own row is the one whose size moves it, measured,
		   not guessed. Before the quote, the navigation and the paragraph, which caught some of these under the wrong row. */
		/* THE LIGHTBOX'S WORDS (Manuel, 2026-10-07, Elmastudio Site 0.2.21): its title is Headings and its line Small text, unlike the newsletter page's card below. */
		/* THE FLOATING CARD ON THE COLLAPSED RAIL (the pick audit, 2026-10-07): its head and hint are the newsletter part of
		   Interface (style.css), neither the lightbox's nor the page's; and the page's "check your inbox" line is Interface too. */
		['.rail-promo .rail-newsletter-door-head, .rail-promo .rail-newsletter-door-hint, .rail-newsletter-door.is-page .inbox', 'type', 'role:interface', 'Interface'],
		['.rail-newsletter-lightbox .rail-newsletter-door-head', 'type', 'role:headings', 'Headings'],
		['.rail-newsletter-lightbox .rail-newsletter-door-hint', 'type', 'role:meta', 'Small text'],
		['.rail-newsletter-door-head', 'type', 'role:title', 'Title'],
		['.wp-block-post-excerpt, .rail-newsletter-door-hint, .empty-note', 'type', 'role:body', 'Reading text'],
		/* THE ROUTE CARD'S GREY LINE (Manuel, 2026-10-07, the Vibetiles page: "how is that possible that that little text is reading text?"): a paragraph in the content, so the paragraph row below caught it, while Small text is what sizes it. */
		['blockquote cite, .ruler-label small, .arch-row-date, .wp-block-post-author__name, .release-route-kind, .release-routes-note, .entry-content:has(.rail-newsletter-door.is-page) > p.wp-block-paragraph', 'type', 'role:meta', 'Small text'],
		['.post-more, .arch-row-title, .paper-credit, .comment-replying-to, .comment-badge, .about-numbers-row, .theme-switch, .theme-count, .empty-back, .sent-word', 'type', 'role:interface', 'Interface'],
		['blockquote', 'type', 'role:quote', 'Quotes'],
		['.wp-block-comment-content, .comment-content', 'type', 'role:body', 'Reading text'],
		/* THE SMALL WORDS THAT HAD NO ROW OF THEIR OWN HERE (Manuel, 2026-10-01: "I can't click that little text with our tool to find out which setting it is"): the rail's section titles fell through to the whole rail as Interface, and the plate at the page's foot to Colour. */
		['.quire-nav-section-heading, .quire-nav-section-head', 'type', 'role:interface', 'Interface'],
		/* THE NEWSLETTER CARD ABOVE MORE (Manuel, 2026-10-07: "I cannot select the text in the newsletter button. It selects the whole sidebar."): the card is new since Elmastudio Site 0.2.10 and no row named it, so the sidebar caught it. Its two lines are a row's and a section title's, sized by Interface. */
		/* THE WORDS, THEN THE CARD (0.56.35; Manuel, 2026-10-11: "by hovering over the newsletter button, it only shows me the text
		   ... I want to get into that and also find which style the card has"): the two lines are Interface, the card's ground
		   and More's are the Cards row, which they follow since 1.4.93. ⇧ steps out from the words to the card (targetOf). */
		['.rail-newsletter-field-words, .rail-foot > .rail-more-trigger > span', 'type', 'role:interface', 'Interface'],
		['.rail-newsletter-field, .rail-foot > .rail-more-trigger', 'corners-and-lines', 'cards', 'Boxes'],
		/* THE SECTIONS BAR (the pick audit, 2026-10-07): a div, not a nav; its name and toggle are Interface, its list of sections reads in the Reading text. */
		['.post-sections-list', 'type', 'role:body', 'Reading text'],
		['.post-sections-phone-name, .post-sections-phone-toggle, .post-sections-bar', 'type', 'role:interface', 'Interface'],
		['nav, .wp-block-navigation, .sidebar-column', 'type', 'role:interface', 'Interface'],
		[':is(.wp-block-post-content, .entry-content) :is(p, li, td, th, summary)', 'type', 'role:body', 'Reading text'],
		/* THE CARDS THEMSELVES COME AFTER THEIR WORDS (2026-10-07, the pick audit; the route card first, 2026-10-07 morning):
		   the texts answer to their type rows above, the card's own ground to Cards. Above the words, closest() took every
		   word in a link card, a theme card, the support box, the release panel or a coloured group with the box. */
		['.release-route, .post-link-card, .post-neighbour, .support-box, .release-panel, .theme-card, .wp-block-post-content .wp-block-group.has-background, .entry-content .wp-block-group.has-background', 'corners-and-lines', 'cards', 'Boxes'],
		['main, .content-column, .wp-site-blocks, body', 'colour', '', 'Colour']
	];
	var aiming = false, aimBox = null, aimEl = null;
	/* EVERY SETTING ON THE WAY UP (0.56.35; Manuel, 2026-10-11: "I want to get into that and also find which style the card
	   has ... a common problem in other areas as well"). The first match in the list is what it always was; behind it stand
	   the matches that contain it, inner to outer: a word in a card, then the card, then the page. ⇧ held steps one out,
	   and the label says which one ⇧ would show, so the way out is never a guess. */
	function targetsOf(el) {
		if (!el || !el.closest || !win || win.contains(el) || el.closest('#wpadminbar, .reading-panel, #ldp-dock')) return [];
		var hits = [];
		for (var i = 0; i < TARGETS.length; i++) {
			var hit = el.closest(TARGETS[i][0]);
			if (hit && !hits.some(function (h) { return h.el === hit; })) hits.push({ el: hit, section: TARGETS[i][1], key: TARGETS[i][2], label: TARGETS[i][3], focus: TARGETS[i][4] });
		}
		if (!hits.length) return hits;
		var first = hits[0], outer = hits.slice(1).filter(function (h) { return h.el !== first.el && h.el.contains(first.el); });
		outer.sort(function (a, b) { return a.el === b.el ? 0 : (a.el.contains(b.el) ? 1 : -1); });
		return [first].concat(outer);
	}
	function targetOf(el, out) {
		var all = targetsOf(el); if (!all.length) return null;
		var x = all[Math.min(out ? 1 : 0, all.length - 1)];
		x.next = !out && all[1] ? all[1] : null;
		return x;
	}
	function aimShow(x) {
		if (!x) { if (aimBox) aimBox.hidden = true; return; }
		if (!aimBox) { aimBox = document.createElement('div'); aimBox.id = 'ldp-aim'; aimBox.innerHTML = '<span></span>'; aimBox.setAttribute('data-ldp-own', ''); document.body.appendChild(aimBox); }
		var r = inPage(rectOf(x.el)), sec = sections().filter(function (y) { return y.id === x.section; })[0];
		var secName = function (id) { var y = sections().filter(function (z) { return z.id === id; })[0]; return y ? y.name : (id === 'button' ? t('Vibetiles Button') : t('Colour')); };
		aimBox.hidden = false;
		aimBox.style.cssText = 'left:' + (r.left - 3) + 'px;top:' + (r.top - 3) + 'px;width:' + (r.width + 6) + 'px;height:' + (r.height + 6) + 'px';
		aimBox.classList.toggle('is-below', r.top < 60);
		aimBox.firstChild.innerHTML = esc(t(x.label)) + '<small>' + esc(secName(x.section)) + '</small>' + (x.next ? '<small class="ldp-aim-out">⇧ ' + esc(t(x.next.label)) + '</small>' : '');
	}
	/* THE AIM INSIDE THE PREVIEW TOO (the audit): the crosshair over the preview's page, and the card says it is on */
	function aimFrame(on) {
		var d = pageDoc(); if (d === document || !d.documentElement) return;
		d.documentElement.classList.toggle('ldp-aiming', on);
		if (!d.getElementById('ldp-aim-css')) { var st = d.createElement('style'); st.id = 'ldp-aim-css'; st.textContent = 'html.ldp-aiming, html.ldp-aiming * { cursor: crosshair !important; }'; (d.head || d.documentElement).appendChild(st); }
	}
	function aimSet(on) { var was = aiming; aiming = on; document.documentElement.classList.toggle('ldp-aiming', on); aimFrame(on); if (was !== on && win && open && cardOn()) render(); if (!on) aimShow(null); var b = win && win.querySelector('[data-act="aim"]'); if (b) { b.classList.toggle('is-aim', on); b.setAttribute('aria-pressed', String(on)); } }
	function openTarget(x) {
		sq = null; cmd = null; /* a page asked for by name leaves the search (2026-10-01, the panel audit: the results stayed in front) */
		section = x.section; role = null; fontFor = null; area = null; editing = null; showChanges = false; showVersions = false; phoneList = false; more = false;
		if (x.key.indexOf('role:') === 0) role = x.key.slice(5);
		if (x.section === 'effects' && x.key.indexOf('role:') !== 0) fxFind = '="' + x.key + '"';
		try { sessionStorage.setItem(KEY, section); } catch (e) { /* private window */ }
		farNote = false;
		if (!open) { show(); render(); } else render(); /* drawn again after show(): a window built beforehand (prime) still showed the page it was built on, so ⌥-click on a heading opened on Styles */
		if (STEP1 && current().id === DESIGN) { landNear(x.key || (x.section === 'colour' ? 'colours.light.background' : '')); flashOn(x.el); return; } /* step one: the nearest shown row (review 14 #1) */
		var k = x.key.indexOf('role:') === 0 ? '' : x.key, ctl = k ? win.querySelector('.ldpw-scroll :is([data-look="' + k + '"].is-on, [data-menu="' + k + '"], [data-stop="' + k + '"], [data-set="' + k + '"])') : x.focus ? win.querySelector('.ldpw-scroll :is(' + x.focus + ')') : null;
		var rowEl = ctl && ctl.closest('.ldpw-r');
		if (rowEl) { rowEl.scrollIntoView({ block: 'center' }); rowEl.classList.remove('is-glow'); void rowEl.offsetWidth; rowEl.classList.add('is-glow'); ctl.focus({ preventScroll: true }); }
		flashOn(x.el);
	}
	function flashOn(el) { if (el && el.animate && !still()) el.animate([{ outline: '2px solid ' + inkOf(el), outlineOffset: '3px' }, { outline: '2px solid transparent', outlineOffset: '3px' }], { duration: 700, easing: 'ease-out' }); }
	/* MARKS (2026-10-06, lab/the-preview-explains.html): a row of the Buttons page points at the page behind the window.
	   Hovering it outlines every part it styles there, its name on the first, as Safari's inspector does; hovering never
	   scrolls the page, the row's "2 on this page" does. A part is the row's when the choose-on-the-page list (TARGETS)
	   gives it that row, so the two directions can never disagree. */
	var MARKED = { primaryButton: 1, secondaryButton: 1, tertiaryButton: 1, tags: 1, links: 1, currentItem: 1 }, marksOf = null, markBoxes = [];
	function onPage(key) {
		var out = [];
		TARGETS.forEach(function (tg) {
			if (tg[2] !== key) return;
			pageDoc().querySelectorAll(tg[0]).forEach(function (el) { var x = targetOf(el); if (x && x.key === key && x.el === el && out.indexOf(el) < 0 && seen(el)) out.push(el); });
		});
		return out;
	}
	/* ONLY WHAT A READER COULD SEE counts: not hidden, not see-through, not in a drawer pushed off the side (the
	   newsletter card waits off the right edge) or a part that is put away (inert, aria-hidden) */
	function seen(el) {
		if (!el.getClientRects().length || el.closest('[inert], [aria-hidden="true"]')) return false;
		if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
		var r = el.getBoundingClientRect(); return r.right > 0 && r.left < el.ownerDocument.defaultView.innerWidth;
	}
	function marksShow(key) {
		if (marksOf === key) return;
		marksHide(); if (!key || RD() || phone()) return;
		marksOf = key;
		var pw = pageDoc().defaultView, vh = pw.innerHeight, vw = pw.innerWidth, wr = win.getBoundingClientRect(), boxes = [];
		onPage(key).forEach(function (el) {
			var r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) return; /* only what is on screen */
			r = inPage(rectOf(el)); /* in the dock's preview: where it stands on this screen, kept on the preview */
			var b = document.createElement('div'); b.className = 'ldp-mark'; b.setAttribute('aria-hidden', 'true'); b.setAttribute('data-ldp-own', '');
			b.style.cssText = 'left:' + (r.left - 3) + 'px;top:' + (r.top - 3) + 'px;width:' + (r.width + 6) + 'px;height:' + (r.height + 6) + 'px';
			boxes.push({ b: b, r: r, under: r.right > wr.left && r.left < wr.right && r.bottom > wr.top && r.top < wr.bottom });
			document.body.appendChild(b); markBoxes.push(b);
		});
		/* THE NAME ON THE FIRST ONE THE WINDOW DOES NOT COVER (a part under the window hid its own name) */
		var host = boxes.filter(function (x) { return !x.under; })[0] || boxes[0];
		if (host) { host.b.innerHTML = '<span>' + esc(t(ALONE[key] || label(key))) + '</span>'; var bar = document.getElementById('wpadminbar'), roof = bar && bar.getClientRects().length ? bar.getBoundingClientRect().bottom : 0; host.b.classList.toggle('is-below', host.r.top - roof < 34); } /* no room above (the admin bar): the name goes under */
	}
	function marksHide() { marksOf = null; markBoxes.forEach(function (b) { b.remove(); }); markBoxes = []; }
	window.addEventListener('scroll', function (e) { if (win && e.target && e.target.nodeType === 1 && win.contains(e.target)) { menuFollow(e.target); return; } marksHide(); }, true);
	/* AN OPEN MENU STAYS AT ITS BUTTON (2026-12-21, Manuel: "when I open a menu and then I swipe, the drop-down menu ... should stick to
	   the button where it comes from"): the window's list scrolled under a menu that stood still. It moves with its button now, on
	   the side it opened on, and closes once its button has left the list's sight, as a Mac's menu does. Its own scroll is its own. */
	function menuFollow(sc) {
		if (!menu || !win) return;
		var m = win.querySelector('.ldpw-menu'); if (!m || m.contains(sc)) return;
		var b = [].filter.call(win.querySelectorAll('[data-menu="' + menu + '"]'), function (x) { return x.getClientRects().length; })[0]; if (!b || !sc.contains(b)) return;
		var r = b.getBoundingClientRect(), v = sc.getBoundingClientRect();
		if (r.bottom < v.top || r.top > v.bottom) { var had = m.contains(document.activeElement), k0 = menu; menu = null; render(had ? '[data-menu="' + k0 + '"]' : undefined); return; } /* the keyboard goes back to the button it came from (Codex) */
		placeMenu(true);
	} /* the page moved; the window's own list scrolling moves nothing on the page */
	window.addEventListener('resize', marksHide);
	function mayAim(e) { return !RD() && (aiming || e.altKey) && !phone() && St() && St().editable && St().editable(); }
	/* THE SAME PRESSES ON THE PAGE AND IN THE DOCK'S PREVIEW (2026-12-10): wirePicks(document) here, wirePicks(frame's) when the preview loads */
	function wirePicks(d) {
		d.addEventListener('pointermove', function (e) { aimEl = e.target; if (mayAim(e)) aimShow(targetOf(e.target, e.shiftKey)); else if (aimBox && !aimBox.hidden) aimShow(null); }, true);
		/* ⇧ pressed or let go while the pointer rests: the label steps out or back without a move (0.56.35). */
		d.addEventListener('keydown', function (e) { if (e.key === 'Shift' && aimEl && mayAim(e)) aimShow(targetOf(aimEl, true)); }, true);
		d.addEventListener('keyup', function (e) { if (e.key === 'Shift' && aimEl && mayAim(e)) aimShow(targetOf(aimEl, false)); }, true);
		d.addEventListener('click', function (e) {
			if (!mayAim(e)) return;
			var x = targetOf(e.target, e.shiftKey); if (!x) return; /* a press on the window stays the window's */
			e.preventDefault(); e.stopPropagation(); aimSet(false); openTarget(x);
		}, true);
		d.addEventListener('keydown', function (e) { if (aiming && e.key === 'Escape' && !menu && !cmd && !asking) { e.stopPropagation(); aimSet(false); } }, true); /* a menu or a search over it closes first (review 15 #1) */
		if (d !== document) d.defaultView.addEventListener('scroll', function () { marksHide(); aimShow(null); }, true); /* the preview moved */
	}
	wirePicks(document);
	/* ON A PHONE (the prototype's): press and hold a thing on the page, and its setting opens; there is no ⌥ on a phone */
	(function () {
		var timer = null, x0 = 0, y0 = 0;
		document.addEventListener('pointerdown', function (e) {
			if (!phone() || e.button > 0 || !St() || !St().editable || !St().editable()) return;
			var x = targetOf(e.target); if (!x || x.section === 'colour' && !x.key) return;
			x0 = e.clientX; y0 = e.clientY;
			timer = setTimeout(function () { timer = null; aimShow(x); if (navigator.vibrate) navigator.vibrate(12); setTimeout(function () { aimShow(null); openTarget(x); }, 260); }, 520);
		}, true);
		document.addEventListener('pointermove', function (e) { if (timer && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 10) { clearTimeout(timer); timer = null; } }, true);
		document.addEventListener('pointerup', function () { clearTimeout(timer); timer = null; }, true);
		document.addEventListener('pointercancel', function () { clearTimeout(timer); timer = null; }, true);
	})();
	/* the style the pages change, named over them as the prototype does */
	function styleName() { var s = St(), x = s && s.tile ? s.tile(s.current()) : null; return x ? nm(x) : ''; }
	/* THE SIDEBAR HIDES (the prototype's, ⌃⌘S): the window narrows to its page; the close and the way back sit in the bar */
	/* THE VIEWS (the lab's sidebar button, as Keynote's): the window with or without its sidebar, then the extra views */
	function viewsMenu() {
		var s = St(), n = s && s.changes ? s.changes().length : 0;
		var dockItem = dockAble() && (dockOn || anyFits()) ? [['dock', t(dockOn ? 'Show Full Page' : 'Show Side by Side') + '  P', false, '', 'dock']] : [];
		MENU.views = { label: t('View'), items: (dockOn || STEP1 ? [] : [['side', t(noSide() ? 'Show Sidebar' : 'Hide Sidebar') + '  ⌃⌘S', false, '', 'sidebar']]).concat(dockItem, TRY() ? [] : [['reader', t('Preview as Reader'), false, '', 'reader']], zoomItems().length ? [null].concat(zoomItems()) : []), pick: function (a) { /* View holds what changes the view (2026-12-19, Codex): side by side, as a reader, the text size */
			if (a === 'bigger' || a === 'smaller' || a === 'actual') { zoomBy(a); return; }
			if (a === 'dock') { menu = null; dockToggle(); return; }
			if (a === 'side') sideToggle(); /* one item that says what it will do, as Finder's (2026-10-06, the whole-panel pass A11) */
			else if (a === 'changes') { sq = null; showChanges = true; showVersions = false; editing = null; }
			else if (a === 'versions') { sq = null; openVersions(); }
			else if (a === 'reader') window.open(asReaderUrl(), '_blank');
		} };
	}
	function sideToggle() {
		if (STEP1) return; /* step one has no sidebar to show */
		if (narrow && !keepSide && !prefs.noSide) { keepSide = true; place(); render('.ldpw-nav.is-on'); return; } /* the owner wants it back, over the text */ if (prefs.x !== null) prefs.x = +prefs.x + (prefs.noSide ? -1 : 1) * Math.max(150, Math.min(260, +prefs.sideW || 200)); /* the right edge stays where it is */ prefs.noSide = !prefs.noSide; savePrefs(); place(); render(prefs.noSide ? '[data-act="side"]' : '.ldpw-nav.is-on'); }
	function sideHTML() {
		var shutter = '<button type="button" class="ldpw-closer" data-act="close" data-f="act:close" aria-label="' + esc(t('Close')) + '" title="' + esc(t('Close')) + '">' + svg(GLYPH.close) + '</button>'; /* the lab's: on a phone the name first and the × at the right */
		return '<nav class="ldpw-side" aria-label="' + esc(t('Sections')) + '">' +
			'<div class="ldpw-shead">' + (phone() ? '' : shutter) + '<b id="' + (noSide() ? 'ldpw-side-title' : 'ldpw-title') + '"' + (phone() ? '' : ' class="ldpw-sr"') + '>' + esc(t('Vibetiles')) + '</b>' + (phone() ? shutter : '<button type="button" class="ldpw-circ is-plain ldpw-sidebtn" aria-haspopup="menu" data-menu="views" data-f="menu:views" aria-label="' + esc(t('View')) + '" title="' + esc(t('View')) + '">' + svg(GLYPH.side) + '</button>') + '</div>' +
			(phone() && STEP1 ? '<div class="ldpw-side-in ldpw-plist">' + tops().map(function (p) { return '<button type="button" class="ldpw-nav" data-sec="' + esc(p[0]) + '" data-f="sec:' + esc(p[0]) + '"><span class="ldpw-lb">' + esc(t(p[1])) + '</span><span class="ldpw-chev" aria-hidden="true"></span></button>'; }).join('') + plistMore() + topBarRow() + '</div>' : /* words and a › (2026-12-21, Manuel: the circle for Design said nothing; no marks rather than made-up ones, Codex the same) */ /* THE PHONE'S LIST IS THE DESKTOP'S TABS (2026-12-21, Manuel: one list of the right pages, each opens deeper): Design, Layout, Styles in TOP's order, no group titles, no search; Search, Vibetiles Button and Window are in each page's •••, as on the desk */
			'<div class="ldpw-side-in">' + '<label class="ldpw-sfind"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg><input type="search" data-sideq data-f="sideq" value="' + esc(sq ? sq.q : '') + '" placeholder="' + esc(t('Search')) + '" aria-label="' + esc(t('Search')) + '" autocomplete="off" spellcheck="false">' + (sq && sq.q ? '<button type="button" class="ldpw-sqx" data-act="sqclear" data-f="act:sqclear" aria-label="' + esc(t('Clear Search')) + '">' + svg(GLYPH.close) + '</button>' : '') + '</label>' + /* the lab's: the search scrolls with the list */
				/* THE STYLE'S PAGES under "<name> Style" (2026-10-06, Manuel: the word "style" as part of the section title) */
				'<div class="ldpw-gt"><span>' + esc(styleName() ? t('{name} Style').replace('{name}', styleName()) : t('Style')) + '</span>' + editedWord(St()) + '</div>' + (STEP1 ? tops().filter(function (p) { return p[0] !== SITE_LAYOUT; }).map(function (p) { return navButton({ id: p[0], name: t(p[1]) }); }).join('') : navButton({ id: 'styles', name: t('Styles') }) + sections().map(navButton).join('')) + /* the lab's: Edited beside the style's name */
				/* BUTTON AND SETTINGS IN ONE SECTION, "More" (2026-10-06, Manuel: "we don't need two sections"); Settings is still in the ••• menu and on ⌘, too */
				(TRY() ? '' : '<div class="ldpw-gt">' + esc(t('More')) + '</div>' + (navOffer() ? navButton({ id: SITE_LAYOUT, name: t('Layout') }) : '') /* the site's, not the style's */ + navButton({ id: 'button', name: t('Vibetiles Button') }) + navButton({ id: 'settings', name: t('Window') })) + /* no More for a visitor trying the window (0.56.0) */
			'</div>') + /* the way back to the current window is in the ••• menu, as the lab has them */
			(phone() ? '' : '<span class="ldpw-grip" data-grip role="separator" aria-orientation="vertical" aria-label="' + esc(t('Sidebar width')) + '"></span>') + /* no tooltip, as the lab's */
		'</nav>';
	}
	/* THE PANEL'S OWN SETTINGS (the prototype's prefsPage): only for this person on this computer, kept in the
	   browser; readers never see them. The window's appearance, glass, accent and motion; sounds; tips; the keys. */
	/* <<< OWNER ONLY */
	/* EACH PERSON THEIR OWN (2026-12-21, Manuel with Codex): one key for the whole browser was shared by every WordPress login and
	   every site of a network on it. The key names the site and the person now (window.php hands them over); the old shared one
	   is the start of each person's, once. */
	var PREF_WHO = (window.LiveDesignWindowFiles && window.LiveDesignWindowFiles.who) || '', PREF_KEY = PREF_WHO ? 'ldpw-prefs:' + PREF_WHO : 'ldpw-prefs';
	var prefs = (function () { var d = { dock: true, look: 'auto', glass: false, accent: 'blue', motion: 'full', sound: 'off', tips: true, seenAim: false, noSide: false, sideW: 200, zoom: 1, x: null, y: null, pageW: null, h: null, fold: {} }; /* x, y, pageW, h: where the window was moved and how it was sized (2026-09-28, the lab's) */ try { var o = JSON.parse(localStorage.getItem(PREF_KEY) || localStorage.getItem('ldpw-prefs') || '{}'); for (var k in o) if (Object.prototype.hasOwnProperty.call(d, k)) d[k] = o[k]; } catch (e) { /* private window: the defaults */ } d.glass = false; /* WARM AND SOLID (2026-12-08): no glass, whatever was kept */ return d; })();
	var ACCENT = { blue: ['Blue', '#0a84ff', '#007aff'], purple: ['Purple', '#bf5af2', '#9f45d6'], pink: ['Pink', '#ff375f', '#e6254d'], red: ['Red', '#ff453a', '#e0342b'], orange: ['Orange', '#ff9f0a', '#e07b00'], yellow: ['Yellow', '#ffd60a', '#c9a400'], green: ['Green', '#30d158', '#24a846'], graphite: ['Graphite', '#8e8e93', '#6e6e73'] }; /* the lab's: the dark shade and the light one */
	/* THE WINDOW'S LIGHT AND DARK ARE THE THEME'S (2026-12-10, one design language with Architrave): on Architrave the
	   window takes the page's side (data-theme …-dark), whatever style is on; on another theme it follows the computer.
	   The window's own Appearance choice left with the Mac look (a saved prefs.look is ignored). */
	function winLook() {
		if (window.architravePanelGuest) return 'auto';
		var root = document.documentElement, th = root.getAttribute('data-theme') || '';
		if (/-dark$/.test(th)) return 'dark';
		if (/-light$/.test(th) || !th) return 'light';
		var cs = getComputedStyle(root).colorScheme || '';
		return /dark/.test(cs) && !/light/.test(cs) ? 'dark' : 'light';
	}
	function uiDark() { var l = winLook(); return l === 'dark' || (l === 'auto' && !!systemDark && systemDark.matches); }
	function accentHex(k) { var a = ACCENT[k] || ACCENT.blue; return uiDark() ? a[1] : a[2]; }
	/* THE BUTTON FOLLOWS THE WINDOW (2026-09-28, the lab's applyDoor): a floating button in the panel's colours
	   is dark when the window is dark, light when it is light, glass when it is glass. In the site's menu, or
	   in the site's own colours, it keeps what it wears there. */
	var systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
	function doorLook() {
		var dark = uiDark();
		Array.prototype.forEach.call(document.querySelectorAll('.architrave-panel-opener'), function (d) {
			var mine = d.getAttribute('data-color') === 'panel' && d.getAttribute('data-match') === 'false' && !d.hasAttribute('data-docked');
			if (!mine) { d.style.removeProperty('--opener-face'); d.style.removeProperty('--opener-ink'); d.removeAttribute('data-ldpw-glass'); return; }
			d.style.setProperty('--opener-face', prefs.glass ? (dark ? 'rgba(44,44,46,.62)' : 'rgba(255,255,255,.62)') : (dark ? '#1f1e1c' : '#faf9f5'));
			d.style.setProperty('--opener-ink', prefs.glass ? (dark ? '#f5f5f7' : '#1d1d1f') : (dark ? '#ecebe6' : '#1a1915')); /* the lab's: the ink that reads best on the face */
			d.toggleAttribute('data-ldpw-glass', !!prefs.glass);
			if (!d.__ldpwWatched && window.MutationObserver) { d.__ldpwWatched = true; new MutationObserver(function () { doorLook(); }).observe(d, { attributes: true, attributeFilter: ['data-docked', 'data-color', 'data-match'] }); }
		});
	}
	if (systemDark && systemDark.addEventListener) systemDark.addEventListener('change', function () { doorLook(); });
	function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) { /* kept for this visit only */ } doorLook(); applyPrefs(); }
	/* ONE RULE FOR MOTION (2026-12-21, Manuel with Codex): the computer's Reduce motion and the window's own were asked apart, some
	   moves heard only one of them, and the switch said Off while the computer had motion reduced. Now every move asks still(); the
	   switch shows it, and where the computer reduces motion it stays on, as the computer says. */
	var sysStill = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
	function sysReduce() { return !!(sysStill && sysStill.matches); }
	function still() { return prefs.motion === 'reduced' || sysReduce(); }
	if (sysStill && sysStill.addEventListener) sysStill.addEventListener('change', function () { applyPrefs(); if (open && section === 'settings') render(); });
	/* LIGHT AND DARK IN ONE STEP (2026-09-28): the round buttons fade their colour for hover (.2 s) and the switches
	   theirs (.28 s), so on a change of appearance they arrived after the rest of the window. For the frame of the
	   change nothing in the window fades. */
	function reskin() {
		if (!win) return;
		win.classList.add('is-reskin'); void win.offsetWidth;
		requestAnimationFrame(function () { requestAnimationFrame(function () { win.classList.remove('is-reskin'); }); });
	}
	try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (winLook() === 'auto') reskin(); }); } catch (e) { /* an old browser: the fades stay */ }
	/* the page turns light or dark (its own control, the computer on Auto): the window turns with it */
	try { new MutationObserver(function () { if (win) { applyPrefs(); doorLook(); if (dkStage) dockLayout(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) { /* no observer */ }
	/* THE SIDEBAR STEPS ASIDE FOR THE TEXT (2026-12-08, approved change 3): where the whole window would cover the reading
	   column and the window without its sidebar would not, it opens without it (the title is then the way to the sections,
	   as with Hide Sidebar). For this visit only, never saved; Show Sidebar brings it back. */
	var narrow = false, keepSide = false;
	function noSide() { return (STEP1 && !phone()) || !!prefs.noSide || (narrow && !keepSide) || !!dockOn; } /* step one: one page, no sidebar on a desk */ /* docked, the column has no room for the sidebar: the title is the way to the sections */
	function applyPrefs() {
		if (!win) return;
		var lk = winLook();
		if ((win.getAttribute('data-ui') || 'auto') !== lk) reskin();
		if (lk === 'auto') win.removeAttribute('data-ui'); else win.setAttribute('data-ui', lk);
		win.toggleAttribute('data-glass', !!prefs.glass);
		win.toggleAttribute('data-still', still());
		win.classList.toggle('is-noside', noSide() && !phone());
		win.style.setProperty('--ldpw-sidew', Math.max(150, Math.min(260, +prefs.sideW || 200)) + 'px');
		win.style.setProperty('--ldpw-blue', accentHex(prefs.accent)); /* the light window takes the light shade, as the lab's */
	}
	/* BIGGER TEXT (the prototype's ⌘+, ⌘−, ⌘0): the page, not the window, a little larger or smaller while the window is open; the owner's own, never the style's */
	function zoomBy(m) {
		var z = +prefs.zoom || 1;
		z = m === 'actual' ? 1 : Math.round((z + (m === 'bigger' ? 0.1 : -0.1)) * 10) / 10;
		prefs.zoom = Math.max(0.8, Math.min(1.4, z)); savePrefs(); zoomPage(); render();
	}
	function zoomPage() {
		var el = document.getElementById('ldpw-zoom'), z = open ? +prefs.zoom || 1 : 1;
		if (z === 1) { if (el) el.remove(); return; }
		if (!el) { el = document.createElement('style'); el.id = 'ldpw-zoom'; document.head.appendChild(el); }
		el.textContent = 'body > :not([id^="ldp"]):not(script):not(style) { zoom: ' + z + '; }';
	}
	function zoomItems() { var z = +prefs.zoom || 1; return dockOn ? [] : [['bigger', t('Bigger Text'), z >= 1.4], ['smaller', t('Smaller Text'), z <= 0.8], ['actual', t('Actual Size'), z === 1]]; } /* the page's text under the floating window; beside the preview the rows are not offered, they moved nothing there */
	/* THE AURORA'S COLOURS (the prototype's BANDS): the light under the Vibetiles button, a site setting (button.band) */
	var BANDS = { dusk: ['Dusk', 'oklch(60% .2 258), oklch(72% .13 232), oklch(58% .21 292), oklch(72% .14 345), oklch(56% .19 275)'], ocean: ['Ocean', 'oklch(62% .15 235), oklch(78% .12 200), oklch(58% .15 255), oklch(82% .1 185), oklch(60% .16 220)'], meadow: ['Meadow', 'oklch(72% .17 145), oklch(85% .15 115), oklch(66% .15 170), oklch(82% .14 95), oklch(64% .16 150)'], candy: ['Candy', 'oklch(72% .19 350), oklch(84% .12 30), oklch(70% .18 320), oklch(88% .12 90), oklch(68% .2 300)'], ember: ['Ember', 'oklch(64% .21 30), oklch(80% .16 65), oklch(60% .22 15), oklch(85% .14 90), oklch(58% .2 40)'], mono: ['Silver', 'oklch(88% 0 0), oklch(62% 0 0), oklch(95% 0 0), oklch(52% 0 0), oklch(78% 0 0)'] };
	function bandRow(bt) {
		var cur = BANDS[bt.band] ? bt.band : 'dusk';
		return row(t('Light colours'), '<span class="ldpw-dots" role="radiogroup" aria-label="' + esc(t('Light colours')) + '">' + Object.keys(BANDS).map(function (k) { var on = cur === k; return '<button type="button" class="ldpw-dotc is-band' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-band="' + k + '" data-f="band:' + k + '" style="--c:linear-gradient(135deg, ' + BANDS[k][1] + ')" aria-label="' + esc(t(BANDS[k][0])) + '" title="' + esc(t(BANDS[k][0])) + '"></button>'; }).join('') + '</span>', esc(t(BANDS[cur][0])));
	}
	/* >>> OWNER ONLY: the readers' build (panel-reader.js, tools/build-plugin.py) keeps only empty stand-ins for what is declared here */
	var KEYS = [['Close the window', 'Esc'], ['Search', '⌘K or ⌘F'], ['Undo', '⌘Z'], ['Redo', '⇧⌘Z'], ['Show or hide the sidebar', '⌃⌘S'], ['Side by side, or the full page', 'P'], ['Copy, paste a style', '⌥⌘C, ⌥⌘V'], ['Choose on the page', '⌥-click'], ['Compare with no changes', 'Hold M'], ['Move a slider a step', '← →'], ['Put a setting back', 'Click its value'], ['This list', '?']];
	/* A MAC'S SIGNS ON A MAC; ELSEWHERE THE KEYS' NAMES (2026-12-21, Codex): ⌘ is Ctrl there, ⌥ Alt, ⇧ Shift; ⌃⌘S stays a Mac's */
	var MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
	function keyWords(k) { return MAC ? k : k.replace(/⌃⌘/g, 'Ctrl+').replace(/⇧⌘/g, 'Shift+Ctrl+').replace(/⌥⌘/g, 'Alt+Ctrl+').replace(/⌘/g, 'Ctrl+').replace(/⌥-/g, 'Alt+').replace(/⌥/g, 'Alt+').replace(/⇧/g, 'Shift+'); }
	function showKeys() { asking = { title: t('Keyboard Shortcuts'), keys: KEYS.filter(function (k) { return !((STEP1 || phone()) && k[1] === '⌃⌘S') && !(phone() && k[1] === 'P'); }).map(function (k) { return [k[0], keyWords(k[1])]; }) /* only what works here, in this computer's words (2026-12-21, Codex) */ /* step one has no sidebar: ⌃⌘S does nothing, so it is not listed (the audit) */, go: t('Done'), back: '[data-act="keys"]', run: function () {} }; render('[data-act="ask-go"]'); }
	function settingsPage() {
		var psw = function (k, on, lb, locked) { return '<button type="button" class="ldpw-tog" role="switch" aria-checked="' + !!on + '" data-pref="' + k + '" data-f="pref:' + k + '" aria-label="' + esc(lb) + '"' + (locked ? ' disabled title="' + esc(t('Set on this computer')) + '"' : '') + '><span aria-hidden="true"></span></button>'; };
		/* THE DESIGN PAGE'S GRAMMAR (2026-12-14, the owner: the Sounds choice ran the whole row and its note wrapped onto three lines,
		   Keyboard Shortcuts looked like a field holding "?"): each group a .ldpw-dgroup, a name and its quiet line in the 196 column,
		   the control on the right; Keyboard Shortcuts a field that says what it does, ? as its note */
		var grp = function (name, rows, note) { return '<section class="ldpw-dgroup" aria-label="' + esc(name) + '">' + gtitle(name) + (note || '') + box(rows).replace(/<small>/g, '<small class="ldpw-about">') + '</section>'; }; /* one line a row, as Design (2026-12-15): the second line is heard, not seen */
		/* TWO GROUPS (2026-12-18, Manuel and Codex): what the owner prefers, and help; the button has its own page from the ••• menu */
		/* where it is kept, said under the group it is about (2026-12-21: a loose line over everything, Manuel) */
		var note = '<p class="ldpw-hint ldpw-gnote">' + esc(t('Saved in this browser.')) + (sysReduce() ? ' ' + esc(t('Motion is reduced on this computer.')) : '') + '</p>'; /* why Reduce motion cannot be turned off, said where it shows (Codex) */
		return grp(t('Preferences'), row(t('Reduce motion'), psw('motion', still(), t('Reduce motion'), sysReduce()), esc(t(sysReduce() ? 'Set on this computer' : 'Fewer moving parts in this window'))) +
				row(t('Sounds'), pop('psound', t('Sounds'), prefs.sound, [['off', t('Off')], ['clicks', t('Clicks')], ['all', t('Clicks and hover')]], function (id) { prefs.sound = id; savePrefs(); if (id !== 'off') sound('on'); }), esc(t('Soft ticks as you change things'))) +
				row(t('Tips'), psw('tips', prefs.tips, t('Tips')), esc(t('Small hints the first time you meet something'))), note) +
			(phone() ? '' : grp(t('Help'), '<div class="ldpw-r ldpw-rowpress" data-press="keys"><span class="ldpw-lb">' + esc(t('Keyboard Shortcuts')) + '<small>' + esc(t('Or press ? in the window')) + '</small></span><button type="button" class="ldpw-get ldpw-wkeys" data-act="keys" data-f="act:keys">' + esc(t('Show')) + '</button></div>')); /* the whole row opens it (Codex); a phone has no keys to list */ /* a button that says what it does, not a field (2026-12-18) */
	}
	/* SOUNDS (the prototype's): small tones made on the spot; Clicks at first (prefs), Off in Settings */
	/* <<< OWNER ONLY */
	var actx = null, lastTick = {}, lastHover = 0, hoverKey = null;
	/* A BROWSER KEEPS SOUND ASLEEP UNTIL A PRESS (2026-09-28): a context first made by a hover, or by a window that
	   opened without a click, starts suspended and stayed so, and every sound after it was silent. It is woken on
	   each tone and on the first press or key anywhere, which is when the browser lets it wake. */
	function wake() { try { if (actx && actx.state === 'suspended') actx.resume(); } catch (e) { /* no sound here */ } }
	['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { if (prefs.sound === 'off') return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } wake(); }, true); });
	/* MADE BEFORE THE FIRST PRESS, WHILE THE PAGE IS IDLE (2026-10-02, Manuel: "check the panel opening speed on my
	   phone"). Chrome takes 5 to 120 ms to make the sound engine the first time, at a phone's speed, and that was done
	   inside the first press, so the first opening of a visit waited for it (80 to 150 ms against 30 to 70 after).
	   Made while the page is idle it rests asleep, plays nothing, and the first press only wakes it, as above. */
	if (prefs.sound !== 'off' && (window.AudioContext || window.webkitAudioContext)) {
		var soundSoon = function () { if (actx || prefs.sound === 'off') return; try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no sound here */ } };
		var whenIdle = function () { if (window.requestIdleCallback) window.requestIdleCallback(soundSoon, { timeout: 4000 }); else setTimeout(soundSoon, 1500); };
		if (document.readyState === 'complete') whenIdle(); else window.addEventListener('load', whenIdle);
	}
	function tone(f1, f2, dur, vol, type) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); wake(); var t0 = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
		o.type = type || 'sine'; o.frequency.setValueAtTime(f1, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
		g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
		o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02); } catch (e) { /* no sound here */ } }
	function sound(kind) {
		if (prefs.sound === 'off' || (kind === 'hover' && prefs.sound !== 'all')) return;
		({ tick: function () { tone(2200, 0, 0.018, 0.02, 'triangle'); }, on: function () { tone(660, 990, 0.07, 0.05); }, off: function () { tone(990, 620, 0.07, 0.045); },
			tap: function () { tone(1400, 1100, 0.03, 0.03, 'triangle'); }, open: function () { tone(330, 660, 0.16, 0.04); }, close: function () { tone(660, 330, 0.14, 0.035); },
			hover: function () { tone(2400, 0, 0.02, 0.02, 'triangle'); },
			snap: function () { tone(1500, 900, 0.035, 0.045, 'triangle'); tone(300, 200, 0.05, 0.035); } /* the button clicking onto its place: a small click over a soft knock (2026-09-28) */ })[kind](); /* hover as loud as the slider's tick (2026-09-28): at 3000 Hz, 12 ms and .008 it measured 12 dB under a click and could not be heard */
	}
	/* HOVER SOUNDS (the lab's "Clicks and hover"): a faint tick as the pointer crosses a row, a tile or a menu item */
	document.addEventListener('pointerover', function (e) {
		var st = e.target.closest && e.target.closest('#ldp-window .ldpw-stile'); /* a style card and its ••• are one item */
		var item = st ? st.querySelector('.ldpw-tile') : e.target.closest && e.target.closest('#ldp-window :is(.ldpw-nav, .ldpw-navrow, .ldpw-tile, .ldpw-menu button, .ldpw-cmdlist button, .ldpw-lk), [data-reading-panel-open]');
		/* ONE TICK PER ITEM (2026-09-28): crossing the parts inside a tile (its picture, its lines, its name) ticked
		   each time, a Geiger counter over the style cards; now only entering another item ticks. An item is known
		   by what it does (data-f), so a redraw under the pointer is not a new one. */
		var key = item ? (item.getAttribute('data-f') || item.getAttribute('data-menu-item') || item) : null;
		if (key === hoverKey) return; hoverKey = key;
		if (!item || !open || prefs.sound !== 'all') return;
		var n = Date.now(); if (n - lastHover < 60) return; lastHover = n; sound('hover');
	});
	/* >>> OWNER ONLY: the readers' build (panel-reader.js, tools/build-plugin.py) keeps only empty stand-ins for what is declared here */
	/* A COLOUR'S EDITOR OPENS UNDER ITS ROW (2026-12-10): the page as it is, the menu in it; a colour with no row on the page
	   (an own colour chosen in a menu) gets the editor as the page, as before */
	var inlineEdit = false;
	function editInline() { return !!editing && inlineEdit; }
	function withEditor(page) {
		if (!editing) { inlineEdit = false; return page(); }
		var h = page();
		inlineEdit = h.indexOf('data-edit="' + editing + '"') !== -1;
		return inlineEdit ? h : editorPage();
	}
	function pageBody(x) {
		inlineEdit = false;
		if (sq && sq.q.trim()) return searchPage();
		if (x.id === 'settings') return settingsPage();
		if (showChanges && St()) return changesPage();
		if (showVersions && St()) return versionsPage();
		if (x.id === SITE_LAYOUT) return siteLayoutPage();
		if (x.id === 'styles' && St()) return stylesPage();
		if (x.id === 'button' && St()) return editing === 'door.own' ? editorPage() : buttonPage();
		if (x.id === DESIGN && St()) return fontFor ? (editing ? editorPage() : fontPage()) : withEditor(inArea() ? areaPage : designPage); /* step one's one page; a font row opens the list over it */
		if (x.id === 'colour' && St()) return withEditor(colourPage);
		var PAGES = { 'corners-and-lines': shapePage, buttons: buttonsPage, pictures: picturesPage, effects: effectsPage };
		if (PAGES[x.id] && St()) return withEditor(PAGES[x.id]); /* A WELL OPENS ITS EDITOR ON EVERY PAGE (Manuel, 2026-09-30: the two lights on Effects "just move up to the top of the screen"): the head said Light, the page stayed Effects, scrolled to its top. The same for the button colour on Buttons and the highlighter's own on Pictures */
		if (x.id === 'type' && St()) return fontFor ? (editing ? editorPage() : fontPage()) : withEditor(typePage); /* typePage() draws the chosen tab's rolePage() under its tabs */
		var can = host.canOpenCurrent && host.canOpenCurrent(x.id);
		return '<div class="ldpw-box ldpw-empty">' +
			'<p class="ldpw-empty-title">' + esc(t('Not built yet')) + '</p>' +
			'<p class="ldpw-empty-text">' + esc(t('This part of the new window is not built yet. Until it is, it opens in the current window.')) + '</p>' +
			(can ? '<button type="button" class="ldpw-blue" data-act="current" data-sec="' + esc(x.id) + '" data-f="act:current">' + esc(t('Open in the Current Window')) + '</button>' : '') +
		'</div>';
	}
	/* THE TITLE AS A MENU OF THE SECTIONS (the lab's), while the sidebar is hidden */
	function secsTitle(x, name, sub) {
		var ids = ['styles'].concat(sections().map(function (y) { return y.id; }), TRY() ? [] : ['button', 'settings']);
		if (STEP1) ids = ['styles', DESIGN].concat(navOffer() ? [SITE_LAYOUT] : [], TRY() ? [] : ['button', 'settings']);
		var nameOf = function (id) { var was = section; section = id; var nm = current().name; section = was; return nm; }, s0 = St();
		var items = [['styles', nameOf('styles')], ['#', s0 ? s0.name() : '']].concat(STEP1 ? [[DESIGN, t('Design')]].concat(navOffer() ? [[SITE_LAYOUT, t('Layout')]] : []) : sections().map(function (y) { return [y.id, y.name]; }), TRY() ? [] : [['#', t('More')], ['button', nameOf('button')], ['settings', nameOf('settings')]]);
		MENU.secs = { label: t('Sections'), value: x.id, search: true, items: items, pick: function (id) {
			if (id.indexOf('hit:') === 0) { var e = MENU.secs.hits[+id.slice(4)]; menuQ = ''; goTo(e); return; }
			sq = null; section = id; phoneList = false; editing = null; role = null; fontFor = null; area = null; more = false; showChanges = false; showVersions = false;
			try { sessionStorage.setItem(KEY, id); } catch (e) { /* private window */ }
			render('[data-menu="secs"]');
		} };
		return '<div class="ldpw-ttl"><button type="button" class="ldpw-ttlmenu" aria-haspopup="menu" aria-expanded="' + (menu === 'secs') + '" data-menu="secs" data-f="menu:secs" aria-label="' + esc(name + ', ' + t('choose a section')) + '"><b>' + esc(name) + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button></div>';
	}
	/* THE DOCKED HEAD (2026-12-10, the owner, after Claude Design's inspector): text tabs at the left, the chosen one on a soft
	   fill, the close at the right; under it one quiet line with the style's name (or the page's own name and the way
	   back, deeper in) and Undo, ••• and Save. Choosing on the page, the page at 100% and Preview as Reader are in •••. */
	/* ONE WINDOW, DOCKED OR FLOATING (2026-12-11, the owner: "it changed the layout. Why is that?"): at 100% the window
	   floats over the page, since nothing is beside it, but it is the same card: the same two tabs, the same line under
	   them, the same width, at the right edge where it stood. The older floating bar stays for the phone, the readers
	   and the windows before step one. */
	function cardOn() { return dockOn || (STEP1 && !phone() && !RD() && !(win && win.classList.contains('is-reader'))); } /* a phone keeps its list first, then a page (2026-12-21, Manuel: a vertical list reads better on a phone than the tabs) */
	function dockBar(x, s, name, deep, built, undo) {
		var onStyles = x.id === 'styles' && !deep && !editing && !(sq && sq.q.trim());
		secsTitle(x, name, ''); /* fills MENU.secs, the sections' menu the second tab opens */
		var secName = x.id === 'styles' ? t('Sections') : x.name;
		var onDesign = x.id === DESIGN && !(sq && sq.q.trim());
		var tabs = STEP1 ? tops().map(function (p) { return [p[0], t(p[1]), p[0] === 'styles' ? onStyles : p[0] === DESIGN ? onDesign : x.id === p[0] && !deep && !editing]; }).map(function (b) { /* step one: the pages of TOP, in its order, no menu of sections */
			return '<button type="button" class="ldpw-nav ldpw-tab' + (b[2] ? ' is-on' : '') + '" data-sec="' + b[0] + '" data-f="sec:' + b[0] + '"' + (b[2] ? ' aria-current="page"' : '') + '>' + esc(b[1]) + '</button>';
		}).join('') : '<button type="button" class="ldpw-nav ldpw-tab' + (onStyles ? ' is-on' : '') + '" data-sec="styles" data-f="sec:styles"' + (onStyles ? ' aria-current="page"' : '') + '>' + esc(t('Styles')) + '</button>' +
			'<button type="button" class="ldpw-tab ldpw-tabmenu' + (x.id !== 'styles' ? ' is-on' : '') + '" aria-haspopup="menu" aria-expanded="' + (menu === 'secs') + '" data-menu="secs" data-f="menu:secs" aria-label="' + esc(secName + ', ' + t('choose a section')) + '">' + esc(secName) + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>';
		var site = x.id === SITE_LAYOUT && !(sq && sq.q.trim()), aside = STEP1 && x.id !== 'styles' && x.id !== DESIGN && x.id !== SITE_LAYOUT && !editing && !deep; /* Settings, Design Button: their own name and a way back to Design (the audit B2) */
		var back = editing || deep ? '<button type="button" class="ldpw-circ is-plain" data-act="back" data-f="act:back" aria-label="' + esc(t('Back')) + '">' + svg(GLYPH.back) + '</button>' : aside ? '<button type="button" class="ldpw-circ is-plain" data-sec="' + DESIGN + '" data-f="sec:back" aria-label="' + esc(t('Back')) + '">' + svg(GLYPH.back) + '</button>' : '';
		if (aside) undo = ''; /* the window's own pages hold nothing of a style: no Undo, no Save As (2026-12-15) */
		var line = aside ? x.name : site ? t('Whole Site') : editing || deep || (sq && sq.q.trim()) ? name : s ? s.name() + (editedWord(s, true) ? ' · ' + editedWord(s, true) : '') : '';
		return '<div class="ldpw-bar ldpw-dbar"><div class="ldpw-tabs" role="group" aria-label="' + esc(t('Sections')) + '">' + tabs + '</div>' + '<button type="button" class="ldpw-closer" data-act="close" data-f="act:close3" aria-label="' + esc(t('Close')) + '" title="' + esc(t('Close')) + '">' + svg(GLYPH.close) + '</button>' +
			(s && s.editable() && s.canUndo() && prefs.tips && !prefs.seenAim && tipRoom && section !== 'settings' ? /* never over the Window page, where Tips was just turned on (Codex) */ '<div class="ldpw-tip" role="note"><b>' + esc(t(MAC ? 'Hold ⌥ and click anything on the page' : 'Hold Alt and click anything on the page')) + '</b><span>' + esc(t('It opens its setting here, even with the window closed. Or turn on Choose on Page in •••.')) + '</span><button type="button" class="ldpw-plain ldpw-gotit" data-act="tipoff" data-f="act:tipoff">' + esc(t('Got it')) + '</button></div>' : '') + '</div>' +
			'<div class="ldpw-dsub">' + back + '<div class="ldpw-ttl" id="' + (noSide() ? 'ldpw-title' : 'ldpw-dtitle') + '"><b>' + esc(line) + '</b></div>' + (aiming ? '<button type="button" class="ldpw-aimon" data-act="aim" data-f="act:aimon" aria-pressed="true" title="' + esc(t('Stop choosing on the page')) + '">' + esc(t('Choosing')) + '</button>' : '') + statHTML() + undo + (!dockOn && !phone() ? '<button type="button" class="ldpw-circ is-plain" aria-haspopup="menu" aria-expanded="' + (menu === 'views') + '" data-menu="views" data-f="menu:views3" aria-label="' + esc(t('View')) + '" title="' + esc(t('View')) + '">' + svg(GLYPH.side) + '</button>' : '') /* the full page keeps its View: side by side again, as a reader, the text size (2026-12-19, Codex) */ + (built && s && !aside ? barMore() : settingsMore()) + (phone() ? '' : site ? navCommit() : built && s && !aside ? commit() : '') /* on a phone the blue button stands at the foot, where a thumb finds it (foot()), and only there */ + '</div>';
	}
	var tipRoom = true; /* the first tip waits while a picker, a menu or a question is open (2026-12-16: it covered the colour just being chosen) */
	function detailHTML() {
		tipRoom = !editing && !menu && !asking && !cmd;
		var x = current(), s = St(), built = BUILT.indexOf(x.id) !== -1 && (x.id === 'settings' || s);
		var deep = showChanges || showVersions || ((x.id === 'type' || x.id === DESIGN) && !!fontFor) || !!inArea();
		var body = pageBody(x), editing0 = editing; if (editInline()) editing = null; /* an editor under its row: the page keeps its own title and no way back */
		var name = sq && sq.q.trim() ? t('Search') : showChanges ? t('Changes') : showVersions ? t('Versions') : editing ? label(editing) : x.id !== 'type' && x.id !== DESIGN ? x.name : fontFor ? (fontFor === 'body' || fontFor === 'interface' ? t(fontFor === 'body' ? 'Reading Font' : 'Interface Font') : x.id === DESIGN && fontFor === 'headings' ? t('Heading Font') : t('Font')) : inArea() ? t(GROUP_PAGES[area].name) : x.name;
		var sub = x.id === SITE_LAYOUT ? t('Whole Site') : (showChanges || showVersions) && s ? s.name() : x.id === 'button' ? t('Site') : x.id === 'styles' && s ? s.name() + (editedWord(s, true) ? ' · ' + editedWord(s, true) : '') : editing ? (editing === 'door.own' ? t('Vibetiles Button') : editing === 'colours.{side}.button' ? t('Buttons') : /title|headings|meta/.test(editing) && role ? t('Type') + ' › ' + t(roleMeta(role).label) : x.id !== 'colour' && x.id !== 'type' ? x.name : t('Colour')) : fontFor ? (role ? t('Type') + ' › ' + t(roleMeta(fontFor).label) : t('Type')) : role ? t('Type') : built && s && x.id !== 'settings' ? s.name() : x.settings ? t('{n} settings').replace('{n}', x.settings) : '';
		/* on a phone Design, its groups, Styles and the search stand under their title alone (2026-12-22, Manuel: a line there said nothing he needed) */
		var plain = !editing && !showChanges && !showVersions && !fontFor, psub = !phone() ? '' : sq && sq.q.trim() || plain && (x.id === 'styles' || x.id === DESIGN) ? '' : esc(sub);
		var back = editing || deep || phone();
		var undo = built && s && !noStyle() ? '<button type="button" class="ldpw-circ" data-act="undo" data-f="act:undo"' + (s.canUndo() ? '' : ' disabled') + ' aria-label="' + esc(undoName()) + '" title="' + esc(undoName()) + '">' + svg(GLYPH.undo) + '</button>' : '';
		var out = '<div class="ldpw-detail">' + (cardOn() ? dockBar(x, s, name, deep, built, undo) : 
			'<div class="ldpw-bar">' + (noSide() && !phone() ? '<button type="button" class="ldpw-closer" data-act="close" data-f="act:close3" aria-label="' + esc(t('Close')) + '">' + svg(GLYPH.close) + '</button>' + (dockOn ? '' : '<button type="button" class="ldpw-circ is-plain" aria-haspopup="menu" data-menu="views" data-f="menu:views2" aria-label="' + esc(t('View')) + '" title="' + esc(t('View')) + '">' + svg(GLYPH.side) + '</button>') : '') + (back ? '<button type="button" class="ldpw-circ is-plain" data-act="' + (editing || deep ? 'back' : 'list') + '" data-f="act:back" aria-label="' + esc(t('Back')) + '">' + svg(GLYPH.back) + '</button>' : '') +
				(phone() ? '<span class="ldpw-ttl" aria-hidden="true"></span>' /* the name stands over the page on a phone (below) */ : noSide() && !deep && !editing && !(sq && sq.q.trim()) ? secsTitle(x, name, sub) : '<div class="ldpw-ttl"><b>' + esc(name) + '</b>' + (sub && (noSide() || editing || deep) ? '<small>' + esc(sub) + '</small>' : '') + '</div>') + /* the lab's: without the sidebar the title is the way to the other sections */ /* the lab's: the style's name stands over the sidebar's group, so under the title only while the sidebar is hidden */
				(s && s.editable() && s.canUndo() && !phone() && prefs.tips && !prefs.seenAim && tipRoom && section !== 'settings' ? /* never over the Window page, where Tips was just turned on (Codex) */ '<div class="ldpw-tip" role="note"><b>' + esc(t(MAC ? 'Hold ⌥ and click anything on the page' : 'Hold Alt and click anything on the page')) + '</b><span>' + esc(t('It opens its setting here, even with the window closed. Or turn on Choose on Page in •••.')) + '</span><button type="button" class="ldpw-plain ldpw-gotit" data-act="tipoff" data-f="act:tipoff">' + esc(t('Got it')) + '</button></div>' : '') + (!phone() && dockAble() && !dockOn ? '<button type="button" class="ldpw-circ is-plain" data-act="dock" data-f="act:dock" aria-pressed="' + dockOn + '" aria-label="' + esc(t(dockOn ? 'Show Full Page' : 'Show Side by Side')) + '" title="' + esc(t(dockOn ? 'Show the page at 100% (P)' : 'Show the page beside the window (P)')) + '">' + svg(GLYPH.dock) + '</button>' : '') + (s && s.editable() && !phone() && !dockOn ? '<button type="button" class="ldpw-circ is-plain' + (aiming ? ' is-aim' : '') + '" data-act="aim" data-f="act:aim" aria-pressed="' + aiming + '" aria-label="' + esc(t('Choose on the Page')) + '" title="' + esc(t('Click anything on the page to open its setting. Or hold ⌥ and click.')) + '">' + svg(GLYPH.aim) + '</button>' : '') + (s && s.editable() && built && !dockOn && !phone() ? '<button type="button" class="ldpw-circ is-plain' + (comparing ? ' is-aim' : '') + '" data-act="compare" data-f="act:compare" aria-label="' + esc(t('Hold to Compare')) + '" title="' + esc(t('Hold to see the page without your changes (hold M)')) + '"' + (s.changes().length ? '' : ' disabled') + '>' + svg(GLYPH.compare) + '</button>' : '') + statHTML() + undo + (built && s && !noStyle() ? barMore() : settingsMore()) /* the lab's: the style's ••• on its Settings page too */ + (phone() && x.id === SITE_LAYOUT ? navCommit() : built && s && !noStyle() ? commit() : '') /* ON A PHONE TOO, in the bar beside •••, where the desk has it (2026-12-21, Manuel: a row for one button wasted the screen); no Hold to Compare there, a phone's bar has no room for it */ +
				(phone() ? '<button type="button" class="ldpw-closer" data-act="close" data-f="act:close2" aria-label="' + esc(t('Close')) + '">' + svg(GLYPH.close) + '</button>' : '') + '</div>') +
			'<div class="ldpw-scroll">' + (phone() ? '<div class="ldpw-ptitle"><b>' + esc(name) + '</b>' + (psub ? '<small>' + psub + '</small>' : '') + '</div>' : '') /* THE NAME OVER THE PAGE ON A PHONE (2026-12-21): in the bar it was cut to "Space an…" beside Undo, •••, Save As and Close; here it has the width, as a phone's settings title their pages */ + body + '</div>' + foot(x, s, deep, built) + menuHTML() + (offer && !note ? offerHTML() : '') +
		'</div>';
		editing = editing0;
		return out;
	}
	/* UNDO SAYS WHAT IT TAKES BACK ("Undo Highlighter"), in today's window's words */
	var WHAT = { paragraphs: 'Paragraphs', piccorners: 'Picture corners', pictureshadow: 'Picture shadow', pictureEdge: 'Picture edge', subcolour: 'Section headings', opening: 'Opening paragraph', textEdge: 'Text edge', widefigures: 'Wide pictures in the text', lines: 'Lines', line: 'Lines', linestyle: 'Line style', hairlines: 'Fine lines', darkground: 'Dark ground', fills: 'Fills', fill: 'Fills', rounded: 'Rounded corners', corners: 'Corner size', buttonShape: 'Pill buttons', tagsMatchButtons: 'Tags follow the buttons', primaryButton: 'Main buttons', secondaryButton: 'Other buttons', tertiaryButton: 'Quiet buttons', tags: 'Tags', currentItem: 'Chosen item', fullpicture: 'Picture width', quotes: 'Quotes', notes: 'Notes', fields: 'Boxes', linewidth: 'Line width', cards: 'Boxes', soft: 'Softer reading text', softlevel: 'Softer reading text', quietlevel: 'Softer reading text', smallsoft: 'Small text', links: 'Links', categories: 'Categories',
		justify: 'Justified text', hyphenate: 'Hyphens', dropcap: 'Drop cap', capLines: 'Drop cap height', capface: 'Drop cap font', pictures: 'Picture effects', picturedim: 'Dim in the dark',
		pictureframe: 'Frame around pictures', picturefade: 'Fade the edges', fadeedges: 'Fade the edges', marker: 'Highlighter', markercolour: 'Highlighter', button: 'Button colour', pillbuttons: 'Pill buttons', widepicture: 'Wide top picture', widehead: 'Wide title', measure: 'Line length', space: 'Space', framewidth: 'Frame width', framepattern: 'Frame pattern', palette: 'Colour', tint: 'Colour', preset: 'Colour', colours: 'Colour', accent: 'Colour',
		face: 'Font', sans: 'Font', reading: 'Size', leading: 'Line spacing', reset: 'Reset everything', version: 'Restore' };
	/* a step's name: the old engine's words above, else the setting's own name as its row says it (2026-10-06, the sweep:
	   radius, the picture keys, the widths and every AI step fell back to a bare Undo or "Undo Restore") */
	function whatName(w) {
		if (!w) return '';
		if (ALONE[w]) return t(ALONE[w]);
		if (LAB_LABEL[w] || (setting(w) && setting(w).label && w.indexOf('{') === -1)) return label(w); /* the row's name before the old engine's (the reviewer: Undo said Button shape where the row says Corners) */
		if (WHAT[w]) return t(WHAT[w]);
		if (w === 'changes') return t('Changes');
		if (w.indexOf('roles.') === 0 || w.indexOf('colours.') === 0 || LAB_LABEL[w] || (setting(w) && setting(w).label) || TOP_WORD[w]) return changeName(w);
		return '';
	}
	function redoName() { var w = whatName(St() && St().redoWhat ? St().redoWhat() : ''); return w ? t('Redo {what}').replace('{what}', w) : t('Redo'); }
	function undoName() { var w = whatName(St() ? St().undoWhat() : ''); return w ? t('Undo {what}').replace('{what}', w) : t('Undo'); }
	function sheetHTML() {
		if (asking !== true) {
			var a = asking;
			return '<div class="ldpw-veil"><div class="ldpw-sheet" role="alertdialog" aria-modal="true" aria-labelledby="ldpw-ask-title"' + (a.text ? ' aria-describedby="ldpw-ask-text"' : '') + '>' +
				'<p class="ldpw-sheet-title" id="ldpw-ask-title">' + esc(a.title) + '</p>' +
				(a.look && a.look.length ? '<div class="ldpw-asklook">' + a.look.map(function (w) { return '<span><i class="ldpw-dotwell" style="background:' + esc(w[1]) + '"></i>' + esc(t(w[0])) + '</span>'; }).join('') + '</div>' : '') + /* a pasted style's colours (2026-12-19) */
				(a.text ? '<p id="ldpw-ask-text">' + esc(a.text) + '</p>' : '') +
				(a.keys ? '<div class="ldpw-keys">' + a.keys.map(function (k) { return '<div><span>' + esc(t(k[0])) + '</span><kbd>' + esc(t(k[1])) + '</kbd></div>'; }).join('') + '</div>' : '') +
				(a.field !== undefined ? '<label class="ldpw-field-label" for="ldpw-ask-field">' + esc(a.fieldLabel || t('Name')) + '</label><input id="ldpw-ask-field" class="ldpw-field" data-f="askfield" value="' + esc(a.field) + '" maxlength="' + (a.fieldLabel ? 20000 : 40) + '" autocomplete="off" spellcheck="false">' : '') +
				'<p class="ldpw-err" role="alert"' + (a.err ? '' : ' hidden') + '>' + esc(a.err || '') + '</p>' +
				'<div class="ldpw-row">' + (a.keys ? '' : '<button type="button" class="ldpw-plain" data-act="cancel"' + (a.busy ? ' disabled' : '') + '>' + esc(t('Cancel')) + '</button>') + '<button type="button" class="' + (a.danger ? 'ldpw-red' : 'ldpw-blue') + '" data-act="ask-go"' + (a.busy ? ' disabled' : '') + '>' + esc(a.go) + '</button></div>' +
			'</div></div>';
		}
		return '<div class="ldpw-veil"><div class="ldpw-sheet" role="alertdialog" aria-modal="true" aria-labelledby="ldpw-ask-title" aria-describedby="ldpw-ask-text">' +
			'<p class="ldpw-sheet-title" id="ldpw-ask-title">' + esc(t('Go back to the current window?')) + '</p>' +
			'<p id="ldpw-ask-text">' + esc(t('The panel opens as before the next time you open it. Your styles, changes and readers stay exactly as they are.')) + '</p>' +
			'<p class="ldpw-err" role="alert" hidden>' + esc(t('Could not save. Try again.')) + '</p>' +
			'<div class="ldpw-row"><button type="button" class="ldpw-plain" data-act="cancel">' + esc(t('Cancel')) + '</button><button type="button" class="ldpw-blue" data-act="goback">' + esc(t('Go Back')) + '</button></div>' +
		'</div></div>';
	}

	/* <<< OWNER ONLY */
	/* THE READERS' WINDOW (2026-09-28, the lab's readerHTML): what a visitor gets from the button. Their
	   text size, their side, the styles the owner offers (the default first), Copy Style when allowed.
	   Every pick is the reader's own and stays in their browser, as the small panel's did. */
	function RD() { return !!(host && host.reader); }
	/* THE TRY MODE (0.56.0, Manuel: the project page's button opened the readers' sheet, "that's sad and also not coming across"):
	   a visitor on the site's try page gets this whole window. What only an owner can do is left out (Shown to Readers and the
	   order, Make Default, Save As, Versions, Share, the Button and Settings pages), the page's storage is a copy in memory
	   (inc/site-styles.php), and the host has no route or nonce, so nothing reaches the site. */
	function TRY() { return !!(host && host.tryMode); }
	var readerCopied = false, readerLink = ''; /* readerLink: the link shown to copy by hand when the browser would not (2026-12-19) */
	/* A STYLE'S FONT IN ITS SAMPLE ONLY WHEN THE PAGE HAS IT ALREADY (2026-12-19, Codex): the owner's tiles draw from the small
	   "Aa" copies; a reader's window never fetches a whole face for two letters, so one not yet on the page shows in the window's own */
	function readerFace(stack) {
		if (typeof tileFace === 'function') return tileFace(stack);
		var fam = String(stack).split(',')[0].trim().replace(/^["']|["']$/g, '');
		try { return document.fonts && document.fonts.check('12px "' + fam + '"') && [].some.call(document.fonts, function (f) { return f.family.replace(/["']/g, '') === fam && f.status === 'loaded'; }) ? stack : ''; } catch (e) { return ''; }
	}
	/* TOP BAR FOR THE OWNER TOO (2026-12-21, Codex: "owners need access too"): the owner's phone list ends with it, below
	   Design, Layout and Styles, a choice for this phone as the readers' window has it; the theme keeps it */
	/* VERSIONS AND WINDOW ON THE PHONE'S LIST (2026-12-22, Manuel: "this list is quite short. It could be longer for those settings
	   items"; yes to the two): a group of their own under the three pages, 24 apart, as the desk's sidebar keeps Window under More.
	   Versions only where the style keeps them (the ••• menu's rule); neither for a visitor trying the window. */
	function plistMore() {
		if (TRY()) return '';
		var s = St(), x0 = s && s.tile ? s.tile(s.current()) : null, row = function (attr, f, word) { return '<button type="button" class="ldpw-nav" ' + attr + ' data-f="' + f + '"><span class="ldpw-lb">' + esc(word) + '</span><span class="ldpw-chev" aria-hidden="true"></span></button>'; };
		return '<div class="ldpw-pmore">' + (x0 && !x0.host ? row('data-act="plistver"', 'act:plistver', t('Versions')) : '') + row('data-sec="settings"', 'sec:settings', t('Window')) + '</div>';
	}
	function topBarRow() {
		if (!phone() || !window.architraveTopBar) return '';
		return '<div class="ldpw-ptop"><p class="ldpw-gtitle">' + esc(t('Top bar')) + '</p>' + seg('topbar', window.architraveTopBar.get(), [['hide', t('Hide on scroll')], ['show', t('Always show')]], t('Top bar')) + '</div>';
	}
	function readerHTML() {
		var r = host.reader, s = St(), st = s ? s.styles() : { shown: [], original: null }, ids = r.sizes(), at = ids.indexOf(r.size());
		var list = (st.original ? [st.original] : []).concat(st.shown); /* Original first, then the owner's order; the badge goes by each tile's isDefault, as in the owner's grid (0.49.1: the reader's bridge has no readerFirst, so it fell to the first tile) */
		/* A MENU LIKE MORE'S (2026-12-10, the theme's Aa window: assets/css/reading-window.css, assets/js/tiny-panel.js):
		   Appearance first, then Text size, each under a small quiet title; Appearance three words in one grey track with
		   the chosen one on a pill of the window's own ground; Text size a minus square, the size's name, a plus square.
		   No bar and no close on a desk (a click outside or Escape shuts it, as a menu); the phone's sheet keeps its bar
		   with the close. The styles the owner offers and Copy Style follow as rows of the same kind. The buttons keep
		   data-seg / data-rsize / data-rstyle / data-rcopy, so the presses and the arrows work as before. */
		var looks = '<div class="ldpw-rw-looks" role="radiogroup" aria-label="' + esc(t('Appearance')) + '">' + [['auto', t('Automatic')], ['light', t('Light')], ['dark', t('Dark')]].map(function (o) {
			var on = o[0] === r.side();
			return '<button type="button" class="ldpw-rw-look' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-seg="rside" data-v="' + o[0] + '" data-f="seg:rside:' + o[0] + '">' + esc(o[1]) + '</button>';
		}).join('') + '</div>';
		var sizeOf = function (id) { var n = r.sizeName ? r.sizeName(id) || '' : ''; return t(n === 'Default' ? 'Normal' : n); }, sizeName = sizeOf(ids[at]), sizeRest = r.sizeRest ? r.sizeRest() : '', sizeAway = !!sizeRest && ids[at] !== sizeRest;
		/* TEXT SIZE ON A SLIDER (2026-12-21, Manuel with Codex: no − and + anywhere, the owner's window took sliders): a small A and a
		   large A at its ends, a dot for each of the theme's steps, the size's name on the title's line; away from the site's own size
		   that name is the way back, as a value is in the owner's window. The site's middle size is called Normal here, so Default
		   names only the default style. */
		var stepper = '<div class="ldpw-rw-size" role="group" aria-label="' + esc(t('Text size')) + '"><span class="ldpw-rw-a" aria-hidden="true">A</span><span class="ldpw-rw-rail" style="--f:' + (ids.length > 1 ? Math.max(0, at) / (ids.length - 1) : 0) + '">' +
			ids.map(function (x, k) { return '<i style="--f:' + (ids.length > 1 ? k / (ids.length - 1) : 0) + '"></i>'; }).join('') + '<b class="ldpw-knob" aria-hidden="true"></b>' +
			'<input type="range" min="0" max="' + Math.max(0, ids.length - 1) + '" step="1" value="' + Math.max(0, at) + '" data-rrange data-f="rrange" aria-label="' + esc(t('Text size')) + '" aria-valuetext="' + esc(sizeName) + '"></span><span class="ldpw-rw-a ldpw-rw-a-lg" aria-hidden="true">A</span></div>';
		var anyOn = list.some(function (id) { var y = s.tile(id); return y && y.on; });
		var rows = list.length > 1 ? '<p class="ldpw-rw-group">' + esc(t('Style')) + '</p><div class="ldpw-rw-rows" role="radiogroup" aria-label="' + esc(t('Styles')) + '">' + list.map(function (id) {
			var x = s.tile(id); if (!x) return '';
			var stop = x.on || (!anyOn && id === list[0]); /* the styles are one stop for Tab, the arrows walk them (2026-12-19, Codex) */
			var aa = '<span class="ldpw-rw-aa" aria-hidden="true" style="background:' + esc(x.paper || 'transparent') + ';color:' + esc(x.ink || 'inherit') + (x.face && readerFace(x.face) ? ';font-family:' + esc(readerFace(x.face)) : '') + '">Aa</span>'; /* each style in its own paper, ink and font, so a name is not all there is to go by */
			return '<button type="button" class="ldpw-rw-row' + (x.on ? ' is-on' : '') + '" role="radio" aria-checked="' + x.on + '" tabindex="' + (stop ? 0 : -1) + '" data-rstyle="' + esc(id) + '" data-f="rstyle:' + esc(id) + '">' + aa + '<span class="ldpw-rw-nm">' + esc(nm(x)) + '</span>' + (x.isDefault ? '<span class="ldpw-rw-note">' + esc(t('Default')) + '</span>' : '') + '<span class="ldpw-rw-tick" aria-hidden="true">' + (x.on ? svg(GLYPH.check) : '') + '</span></button>';
		}).join('') + '</div>' : '';
		var shut = '<button type="button" class="ldpw-closer" data-act="close" data-f="act:close" aria-label="' + esc(t('Close')) + '">' + svg(GLYPH.close) + '</button>';
		/* THE OWNER'S PREVIEW AS READER keeps a line that says so and its Done; a visitor's desk window has no bar */
		var pv = !!r.preview, bar = phone() || pv;
		/* the window's name is always there for a screen reader: in the bar where there is one, else unseen (review 11 #2) */
		return '<div class="ldpw-detail ldpw-rw">' + (bar ? '' : '<b id="ldpw-title" class="ldpw-sr">' + esc(t('Settings')) + '</b>') + (bar ? '<div class="ldpw-bar">' +
				'<div class="ldpw-ttl"><b id="ldpw-title" tabindex="-1">' + esc(t(pv ? 'Preview as Reader' : 'Settings')) + '</b></div>' +
				(pv ? '<button type="button" class="ldpw-blue" data-act="endpreview" data-f="act:endpreview">' + esc(t('Done')) + '</button>' : '') + (phone() && !pv ? shut : '') + '</div>' : '') + /* the preview has one way out, Done; a swipe down still puts the sheet away (2026-12-21, Codex) */
				(pv ? '<p class="ldpw-rw-pvnote">' + esc(t('Your choices won\'t be saved.')) + '</p>' : '') +
			'<div class="ldpw-scroll">' +
				(r.oneSide && r.oneSide() ? '' : '<p class="ldpw-rw-group">' + esc(t('Appearance')) + '</p>' + looks) + /* not where every reader gets one side */
				'<p class="ldpw-rw-group">' + esc(t('Text size')) + (sizeAway ? '<button type="button" class="ldpw-rw-sizename is-away" data-rrest="1" data-f="rsize:0" aria-label="' + esc(t('Reset text size')) + '" title="' + esc(t('Reset text size')) + '">' + esc(sizeName) + '</button>' : '<span class="ldpw-rw-sizename" data-rname>' + esc(sizeName) + '</span>') + '</p>' + stepper +
				/* TOP BAR, A PHONE'S ONLY (2026-12-21, Manuel with Codex): the theme's bar slides away while reading down or always
				   shows; the theme keeps the choice (window.architraveTopBar), so the row is drawn where a theme offers one */
				(phone() && window.architraveTopBar ? '<p class="ldpw-rw-group">' + esc(t('Top bar')) + '</p><div class="ldpw-rw-looks ldpw-rw-two" role="radiogroup" aria-label="' + esc(t('Top bar')) + '">' + [['hide', t('Hide on scroll')], ['show', t('Always show')]].map(function (o) {
					var on = o[0] === window.architraveTopBar.get();
					return '<button type="button" class="ldpw-rw-look' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-seg="rtopbar" data-v="' + o[0] + '" data-f="seg:rtopbar:' + o[0] + '">' + esc(o[1]) + '</button>';
				}).join('') + '</div>' : '') +
				rows +
				(function () { /* THE TWO ACTS TOGETHER under one line (2026-12-19, Codex): Copy Style Link, and the site's keyboard shortcuts on a desk where the theme prints them, in the owner's preview too, so it shows what visitors get */
					var cp = r.canCopy() ? '<button type="button" class="ldpw-rw-row" data-rcopy data-f="rcopy"><span class="ldpw-rw-nm">' + esc(t(readerCopied ? 'Link Copied' : 'Copy Style Link')) + '</span></button>' +
						(readerLink ? '<label class="ldpw-rw-link"><span>' + esc(t('Copy this link:')) + '</span><input type="text" readonly value="' + esc(readerLink) + '" data-f="rlink" aria-label="' + esc(t('Style link')) + '"></label>' : '') : ''; /* the browser would not copy: the link itself, selected, to copy by hand (2026-12-19, Codex) */
					var ks = !phone() && document.getElementById('shortcuts-sheet') ? '<button type="button" class="ldpw-rw-row ldpw-rw-keys" data-shortcuts-open aria-haspopup="dialog" data-f="rkeys"><span class="ldpw-rw-nm">' + esc(t('Keyboard shortcuts')) + '</span><kbd aria-hidden="true">?</kbd></button>' : '';
					return cp || ks ? '<div class="ldpw-rw-rows ldpw-rw-sep">' + cp + ks + '</div>' : '';
				}()) +
			'</div></div>';
	}
	function readerClick(b) {
		var r = host.reader;
		/* DONE (2026-09-28): the preview opened in a tab of its own, so Done closes it and the owner is back where they
		   were; if the browser keeps the tab (it was not opened by the panel), the page loads again as the owner.
		   Going to the same page looked like nothing had happened.
		   The tab is opened WITHOUT noopener (2026-09-28): with it, browsers refused window.close and every Done fell
		   back to a full reload, slow enough to look broken; the window also hides at once so the press shows. */
		if (b.getAttribute('data-act') === 'endpreview') { hide(); try { window.close(); } catch (e) { /* kept */ }
			setTimeout(function () { var u = new URL(window.location.href); u.searchParams.delete('ldp-as-reader'); window.location.href = u.toString(); }, 150); return true; }
		/* the shortcuts row: the window closes and the theme's shortcuts window opens; the focus comes back to the square (2026-12-14) */
		if (b.hasAttribute('data-shortcuts-open')) { var sqb = [].filter.call(document.querySelectorAll('[data-reading-panel-open]'), function (x) { return x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'; })[0] || null;
			hide(); if (window.ArchitraveShortcuts) window.ArchitraveShortcuts.open(sqb); return true; }
		if (b.hasAttribute('data-rrest')) { if (r.sizeRest) r.setSize(r.sizeRest()); render('[data-rrange]'); return true; } /* the Reset goes away with the press: the keys stand on + */
		if (b.getAttribute('data-seg') === 'rtopbar') { if (window.architraveTopBar) window.architraveTopBar.set(b.getAttribute('data-v')); render('[data-seg="rtopbar"][data-v="' + b.getAttribute('data-v') + '"]'); return true; }
		if (b.getAttribute('data-seg') === 'rside') { var sdF = '[data-seg="rside"][data-v="' + b.getAttribute('data-v') + '"]'; r.setSide(b.getAttribute('data-v')); render(sdF);
			/* LIGHT STAYS CHOSEN (review 11, found testing #6): the theme marks its own side buttons a moment after the press, and Light
			   from Automatic on a light system changes no colour that would draw the window again, so the window kept Automatic;
			   the window now watches those buttons and draws again when the theme marks one */
			sideWatch(sdF); return true; }
		if (b.hasAttribute('data-rstyle')) { readerLink = ''; St().choose(b.getAttribute('data-rstyle')); render('[data-rstyle="' + b.getAttribute('data-rstyle') + '"]'); return true; }
		if (b.hasAttribute('data-rcopy')) {
			var link = r.link();
			var byHand = function () { if (!open || r.link() !== link) return; readerLink = link; render('[data-f="rlink"]'); var f = win.querySelector('[data-f="rlink"]'); if (f) f.select(); };
			if (!link) return true;
			if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(function () { if (!open || r.link() !== link) return; readerLink = ''; readerCopied = true; render('[data-rcopy]'); setTimeout(function () { readerCopied = false; if (open) render(); }, 1400); }, byHand); else byHand();
			return true;
		}
		return false;
	}
	/* A REBUILD KEEPS WHERE YOU WERE: the focused part (by its data-f) and the page's scroll. */
	/* ONLY WHAT CHANGED IS DRAWN AGAIN (2026-09-28): the whole window was thrown away and made anew on every
	   press (65 ms on the Colour page). The new drawing is laid over the old one part by part: equal parts stay
	   as they are, an element that only changed an attribute keeps itself (so a knob or a pill slides by its own
	   transition), and only a part that is really different is replaced. */
	function syncAttrs(x, y) {
		for (var i = x.attributes.length - 1; i >= 0; i--) { var n = x.attributes[i].name; if (!y.hasAttribute(n)) x.removeAttribute(n); }
		for (var j = 0; j < y.attributes.length; j++) { var a = y.attributes[j]; if (x.getAttribute(a.name) !== a.value) x.setAttribute(a.name, a.value); }
		if (x.tagName === 'INPUT' && (x !== document.activeElement || (x.type === 'range' && !holding))) { /* a slider that has the focus but is not held follows too: after an Undo its handle stayed behind (2026-12-16) */ var v = y.getAttribute('value'); if (v !== null && x.value !== v) x.value = v; if (x.type === 'checkbox' || x.type === 'radio') x.checked = y.hasAttribute('checked'); }
	}
	function patchKids(a, b) {
		var A = [].slice.call(a.childNodes), B = [].slice.call(b.childNodes);
		if (A.length !== B.length) { a.replaceChildren.apply(a, B); return; }
		for (var i = 0; i < A.length; i++) {
			var x = A[i], y = B[i];
			if (x.isEqualNode(y)) continue;
			if (x.nodeType === 1 && y.nodeType === 1 && x.tagName === y.tagName && x.tagName !== 'svg') { syncAttrs(x, y); patchKids(x, y); }
			else if (x.nodeType === 3 && y.nodeType === 3) x.nodeValue = y.nodeValue;
			else a.replaceChild(y, x);
		}
	}
	function patchInto(el, html) {
		var tpl = document.createElement('template'); tpl.innerHTML = html;
		if (!el.firstChild) { el.appendChild(tpl.content); return; }
		patchKids(el, tpl.content);
	}
	/* A SWITCH OR A SEGMENT MOVES FIRST (2026-09-28, the lab's): the knob slides and the pill glides on
	   the element that was pressed, and the window is drawn again once they have arrived */
	var settleUntil = 0, settleTimer = 0, settleFocus;
	/* A CHOSEN VALUE THAT CANNOT BE CHOSEN (review 2 #6): a guest's saved Big opening (or categories above the title) is ticked
	   and disabled, and a disabled item takes no focus, so the keys stayed on the opener; the menu's first choice that can be
	   pressed takes it instead */
	/* WHERE THE FOCUS GOES BACK TO (Codex review 12 #2, #6): the first of the selectors given that is on screen, never a twin hidden in the sidebar */
	function focusSeen(q) {
		var qs = [].concat(q);
		for (var i = 0; i < qs.length; i++) { var all = win.querySelectorAll(qs[i]); for (var j = 0; j < all.length; j++) if (all[j].getClientRects().length) return all[j]; }
		return null;
	}
	function canTake(f) { return f && f.disabled && f.closest && f.closest('.ldpw-menu') ? f.closest('.ldpw-menu').querySelector('[data-pick]:not([disabled])') || f : f; }
	var sideObs = null, sideF;
	function sideWatch(f) {
		sideF = f; if (sideObs || !window.MutationObserver) return;
		sideObs = new MutationObserver(function () { var f = sideF; sideF = undefined; if (open && RD()) render(f && win.contains(document.activeElement) ? f : undefined); }); /* the press's own focus once; later marks (a style chosen) keep where the focus is */
		[].forEach.call(document.querySelectorAll('[data-quire-modes="palette"]'), function (p) { sideObs.observe(p, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] }); });
	}
	function render(focus) {
		paintFlush(); /* a slider's step still waiting for its frame is written before anything is drawn again (Codex) */
		if (!win) return;
		if (dockOn) dockSides();
		var wait = settleUntil - Date.now();
		if (wait > 0) { if (focus !== undefined) settleFocus = focus; clearTimeout(settleTimer); settleTimer = setTimeout(function () { var f = settleFocus, a = document.activeElement; settleFocus = undefined; settleUntil = 0; if (f && a && a !== document.body && ![].concat(f).some(function (q) { return a.matches(q); })) f = undefined; /* the owner moved on while it waited: they stay where they went (2026-12-19, Codex) */ render(f); }, wait); return; }
		if (RD()) {
			var had0 = document.activeElement && win.contains(document.activeElement) ? document.activeElement.getAttribute('data-f') : null;
			win.classList.add('is-reader'); win.classList.toggle('is-phone', phone()); win.classList.remove('is-list'); applyPrefs(); win.classList.add('is-noside');
			/* patched in place, as the owner's window, so the Appearance pill slides from where it stood (2026-09-28:
			   it was drawn anew and jumped) */
			var rWas = {}; win.querySelectorAll('.ldpw-seg').forEach(function (g) { var k = g.querySelector('[data-seg]'); if (k) rWas[k.getAttribute('data-seg')] = g.style.getPropertyValue('--i'); });
			patchInto(win, readerHTML() + (phone() ? '<div class="ldpw-grab" aria-hidden="true"></div>' : ''));
			var rMoved = []; win.querySelectorAll('.ldpw-seg').forEach(function (g) { var k = g.querySelector('[data-seg]'), now = g.style.getPropertyValue('--i'), was = k ? rWas[k.getAttribute('data-seg')] : undefined; if (was !== undefined && was !== now) { g.style.setProperty('--i', was); rMoved.push(function () { g.style.setProperty('--i', now); }); } });
			if (rMoved.length) { void win.offsetWidth; rMoved.forEach(function (f) { f(); }); }
			var f0 = focus ? focusSeen(focus) : had0 ? win.querySelector('[data-f="' + had0 + '"]') : null;
			f0 = canTake(f0);
			if (f0) f0.focus({ preventScroll: true });
			return;
		}
		var small = phone(), pageKey = function () { return [current().id, role, fontFor, inArea(), editing && !editInline() ? editing : '', showChanges, showVersions].join('|'); }; /* an editor under its row keeps the page where it stands (review 12 #2, 13 #2: asked after the page is drawn, when it is known whether the editor stands inline) */
		if (!showVersions && !comparing && St() && St().previewing()) St().previewVersion(null); /* a look at a version ends when its page is left */
		if (!menu) { menuQ = ''; menuIndex = null; }
		MENU = {}; STOP = {}; viewsMenu();
		var a = document.activeElement, had = a && win.contains(a) ? a.getAttribute('data-f') : null;
		var sc = win.querySelector('.ldpw-scroll'), top = sc ? sc.scrollTop : 0;
		win.classList.toggle('is-phone', small);
		win.classList.toggle('is-list', small && phoneList); if (small && open) sheetSize(); /* the list and a page have their own heights */
		applyPrefs();
		/* AT ONCE, AND STILL MOVING (2026-09-28): the window is drawn the moment a switch or segment is pressed; each
		   knob and each segment's pill starts where the old one stood and slides to its place, so nothing waits */
		var wasSeg = {}, wasSw = {};
		win.querySelectorAll('.ldpw-seg').forEach(function (g) { var k = g.querySelector('[data-seg]'); if (k) wasSeg[k.getAttribute('data-seg')] = g.style.getPropertyValue('--i'); });
		win.querySelectorAll('.ldpw-tog[data-f]').forEach(function (x) { wasSw[x.getAttribute('data-f')] = x.getAttribute('aria-checked'); });
		patchInto(win, sideHTML() + detailHTML() + (asking ? sheetHTML() : '') + cmdHTML() + (small ? '<div class="ldpw-grab" aria-hidden="true"></div>' : ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'].map(function (d) { return '<div class="ldpw-rz' + (d.length > 1 ? ' is-c' : '') + '" data-dir="' + d + '" aria-hidden="true"></div>'; }).join(''))); /* the edges and corners that size the window */
		alignSliders();
		var moved = [];
		win.querySelectorAll('.ldpw-seg').forEach(function (g) { var k = g.querySelector('[data-seg]'), now = g.style.getPropertyValue('--i'), was = k ? wasSeg[k.getAttribute('data-seg')] : undefined; if (was !== undefined && was !== now) { g.style.setProperty('--i', was); moved.push(function () { g.style.setProperty('--i', now); }); } });
		win.querySelectorAll('.ldpw-tog[data-f]').forEach(function (x) { var now = x.getAttribute('aria-checked'), was = wasSw[x.getAttribute('data-f')]; if (was !== undefined && was !== now) { x.setAttribute('aria-checked', was); moved.push(function () { x.setAttribute('aria-checked', now); }); } });
		if (moved.length) { void win.offsetWidth; moved.forEach(function (f) { f(); }); }
		/* EACH TAB KEEPS ITS PLACE (the audit): leaving a page notes how far down it was; coming back to Styles or Design goes there again */
		if (dockOn && dkG && dockGeom().W !== dkG.W) dockLayout(); /* Layout keeps the preview wide */
		if (current().id === SITE_LAYOUT) dockSpares(); else if (dkFrames.length > 1) dockDrop();
		[].forEach.call(win.querySelectorAll('.ldpw-nav[data-sec="' + SITE_LAYOUT + '"]'), function (n) { n.classList.toggle('is-waiting', navPicked()); });
		var page = pageKey(); sc = win.querySelector('.ldpw-scroll');
		if (lastPage && page !== lastPage) tabTop[lastPage] = top;
		if (sc) sc.scrollTop = page === lastPage ? top : (tabTop[page] || 0);
		lastPage = page; dirty = false;
		var hxf = win.querySelector('[data-hex]'); if (hexBad && hxf && hexBad.k === editing) { hxf.value = hexBad.v; cnotePaint('', true); } else hexBad = null; /* a redraw keeps the warning while the field holds no colour (review 16 #5) */
		rovingFix();
		placeMenu();
		markChanged();
		var f = cmd ? win.querySelector('[data-cmdq]') : asking ? win.querySelector('#ldpw-ask-field, [data-act="goback"], [data-act="ask-go"]') : focus ? focusSeen(focus) : had ? win.querySelector('[data-f="' + had + '"]') : null;
		f = canTake(f);
		if (f) { f.focus({ preventScroll: true }); if (f.id === 'ldpw-ask-field' && f.select) f.select(); } /* the lab's: the name ready to be typed over */
	}
	/* CHANGED MARKS (the prototype's markChanged): a small blue dot on every section, row and role
	   changed in this style since it was saved, so a page says where it differs */
	/* THE CHANGES ON ONE PAGE (the lab's Revert <page> at the foot) */
	function pagePaths(secId) {
		var s = St(); if (!s || !s.changes || !s.editable()) return [];
		return s.changes().map(function (c) { return c.path; }).filter(function (p) { return changeSection(p) === secId; });
	}
	function markChanged() {
		var s = St(); if (!s || !s.changes || !s.editable()) return;
		var paths = s.changes().map(function (c) { return c.path; }), secs = {};
		paths.forEach(function (p) {
			var k = p.split('.')[0];
			var sec = changeSection(p);
			if (k === 'effects') k = p; /* a detail's row is named by its whole path */
			if (sec) secs[sec] = 1;
			/* a slider that carries two settings is found by either: the second is its data-pair (grain strength, a line's width, the corners' size) */
			var sel = k === 'colours' ? '[data-edit="colours.{side}.' + p.split('.').pop() + '"]' : k === 'roles' ? '[data-role="' + p.split('.')[1] + '"]' : '[data-set="' + k + '"], [data-onoff="' + k + '"], [data-menu="' + k + '"], [data-stop="' + k + '"], [data-look="' + k + '"], [data-level="' + k + '"], [data-pair="' + k + '"]';
			if (k === 'roles') sel += ', [data-stop="' + p + '"], [data-rset="' + p.split('.').pop() + '"]' + (p.split('.').pop() === 'font' ? ', [data-font="' + p.split('.')[1] + '"]' : ''); /* a font's row (Design, step one) */
			win.querySelectorAll('.ldpw-scroll :is(' + sel + ')').forEach(function (el) {
				if (el.hasAttribute('data-rset') && p.split('.')[1] !== role) return; /* a role's switch stands under the chosen tab only */
				var r = el.closest('.ldpw-r'); if (r) r.classList.add('is-changed'); else if (el.classList.contains('ldpw-rtab')) el.classList.add('is-changed');
			});
		});
		win.querySelectorAll('.ldpw-nav[data-sec]').forEach(function (n) { n.classList.toggle('is-changed', !!secs[n.getAttribute('data-sec')]); });
	}
	/* A change from anywhere repaints once a frame, but never under a held slider or a field being typed in. */
	function changed() {
		if (!open) { if (primed && win) { win.classList.remove('is-primed'); win.hidden = true; } primed = false; primeSoon(); return; }
		var a = document.activeElement;
		if (holding || cmd || (a && win.contains(a) && a.matches('input[type="text"], input:not([type])'))) { dirty = true; return; }
		if (frame) return;
		frame = requestAnimationFrame(function () { frame = 0; render(); });
	}
	function placeMenu(keep) {
		var m = win && win.querySelector('.ldpw-menu'), b = m && [].filter.call(win.querySelectorAll('[data-menu="' + menu + '"]'), function (x) { return x.getClientRects().length; })[0]; /* the one on screen: the hidden sidebar holds a twin */
		if (!m || !b) return;
		/* THE WHOLE MENU IN SIGHT (2026-09-28): at 70% of the window the ••• menu hid its last rows, Settings among
		   them, behind a scroll nobody saw. It may now be as tall as the window: below the button if it fits, above
		   if that fits, else moved up until it does, as a Mac menu at the screen's edge. */
		/* A MENU MAY LEAVE THE WINDOW (2026-12-11): in a short window the ••• menu still hid its last rows, Reset Style
		   among them, behind a scroll nobody saw. The menu is now held by the screen, not the window: it keeps its
		   place at the button and may be as tall as the screen; only a menu taller than the screen scrolls. The
		   left and right edges stay the window's. */
		var W = win.getBoundingClientRect(), bar = document.getElementById('wpadminbar'), S = { top: bar && getComputedStyle(bar).position === 'fixed' ? Math.max(0, bar.getBoundingClientRect().bottom) : 0, bottom: window.innerHeight }; /* never under WordPress's own bar */ m.style.position = 'fixed'; m.style.maxHeight = Math.round(S.bottom - S.top - 16) + 'px';
		var w = { top: 0, left: 0, right: document.documentElement.clientWidth }, r = b.getBoundingClientRect(), h = m.offsetHeight;
		var top = r.bottom - w.top + 4, floor = S.bottom - 8, ceil = S.top + 8;
		var up = r.top - w.top - h - 4, side = m.getAttribute('data-side');
		if (keep && side === 'above' && up >= ceil) top = up; /* scrolled: the side it opened on stays while it fits there (no jump across the button) */
		else if (keep && side === 'below' && top + h <= floor) { /* stays below */ }
		else if (top + h > floor) { top = up >= ceil ? up : Math.max(ceil, floor - h); m.setAttribute('data-side', 'above'); } /* it turns only where its rows would leave the screen (Codex) */
		else m.setAttribute('data-side', 'below');
		m.style.top = Math.round(top) + 'px';
		/* MORE BELOW IS SHOWN: a menu taller than the screen fades out at its foot with a small arrow until its end is reached */
		var more = function () { m.classList.toggle('is-more', m.scrollHeight - m.scrollTop - m.clientHeight > 4); }; m.onscroll = more; more();
		if (r.left - W.left < W.width / 3) { m.style.left = Math.round(Math.max(8 - (w.left - W.left), r.left - w.left)) + 'px'; m.style.right = 'auto'; } /* a button on the left (the sidebar's): the menu opens to the right of it */
		else { m.style.right = Math.round(Math.min(w.right - r.right, Math.max(8, w.right - 8 - m.offsetWidth))) + 'px'; m.style.left = 'auto'; } /* never past the screen's left edge: on a phone ••• stands left of the save button (2026-12-22) */
	}

	/* THE READING COLUMN, where a theme has one: the article's text on Architrave and on a block theme, else the list of
	   posts. Read from the page each time; nothing is assumed about the theme. */
	function textColumn() {
		var sel = ['.single-post-article', '.wp-block-post-content', '.entry-content', 'main .wp-block-post-template', 'main .wp-block-query'];
		for (var i = 0; i < sel.length; i++) {
			var els = document.querySelectorAll(sel[i]);
			for (var j = 0; j < els.length; j++) { var r = els[j].getBoundingClientRect(); if (r.width >= 240 && r.height > 0 && !(win && win.contains(els[j]))) return textInside(els[j], r); }
		}
		return null;
	}
	/* THE TEXT ITSELF, NOT ITS BOX (2026-12-09, review 7 #4): a block theme's Post Content block is as wide as the page and
	   holds its text in a narrower column (Twenty Twenty-Five), so the box said "no room beside it" where there was plenty.
	   The column is where the text lines stand: the outermost edges of its paragraphs, headings and lists. */
	function textInside(el, box) {
		/* THE COLUMN MOST LINES SHARE (review 9 #5): each line's own box counts (review 8 #6: a paragraph in a full-width
		   Group kept at the content width stands in the column like any), and the column is the left and right edge most of
		   them share, so one paragraph set as wide as the page farther down does not widen it. Lists and quotes, stepped in,
		   are not counted; a line set wide or full itself, or in a picture or a table, is not the text. */
		var lines = el.querySelectorAll('p, h1, h2, h3, h4, h5, h6'), seen = {}, best = null;
		for (var i = 0; i < lines.length && i < 60; i++) {
			if (lines[i].matches('.alignfull, .alignwide') || lines[i].closest('figure, table')) continue;
			var r = lines[i].getBoundingClientRect(); if (r.width < 120 || !r.height) continue;
			var k = Math.round(r.left / 4) + '|' + Math.round(r.right / 4); /* within 4 px is one edge */
			var c = seen[k] || (seen[k] = { n: 0, left: r.left, right: r.right }); c.n++;
			if (!best || c.n > best.n || (c.n === best.n && c.right - c.left < best.right - best.left)) best = c; /* most lines; a tie goes to the narrower */
		}
		if (!best || best.right - best.left < 240) return box;
		return { left: best.left, right: best.right, width: best.right - best.left, top: box.top, bottom: box.bottom, height: box.height };
	}
	/* THE PAGE STAYS WHERE IT IS (2026-12-18, Manuel with Codex: "every time I change something, that screen slides up"): a
	   change never moves the page; the person chose where to look. Its parts are found on purpose, with Show on Page in a
	   row's menu. Before, from 2026-12-08, the first changed part was scrolled into view after every change. */
	var pressAt = 0;
	/* WHERE IT STANDS: over the door, right edges together, below the site's own toolbar;
	   on a phone, a sheet from the foot. */
	function place() {
		if (!win) return;
		if (phone()) { if (dockOn) dockClose(); ['left', 'top', 'bottom', 'width', 'max-height'].forEach(function (k) { win.style.removeProperty(k); }); sheetSize(); return; }
		/* THE DOCK (2026-12-10): a column at the right, as tall as the screen under the toolbar; the preview beside it.
		   A screen grown too small for the preview floats the window; grown back, it docks again. */
		if (open && !RD()) {
			if (dockOn && !holding && !dockFit()) dockClose();
			else if (!dockOn && dockWanted() && dockFit()) dockOpen();
		}
		win.classList.toggle('is-card', cardOn());
		if (dockOn) { var dg = dockGeom(); frameAt(window.innerWidth - DOCK_W, dg.roof, DOCK_W, Math.round(window.innerHeight - dg.roof) + 'px', ''); dockLayout(); return; } /* flush at the right, top to foot under the toolbar */
		var iw = window.innerWidth, ih = window.innerHeight, bar = document.getElementById('wpadminbar');
		var roof = 8 + (bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0);
		var wasNarrow = narrow; narrow = false;
		var w = Math.min(RD() ? 448 : (prefs.noSide || STEP1 ? 0 : Math.max(150, Math.min(260, +prefs.sideW || 200))) + (+prefs.pageW || (STEP1 ? 480 : 448)), iw - 16), h = ih - roof - 8; /* the lab's: the sidebar and a 448 page, as tall as the screen allows */
		var r = door && door.getBoundingClientRect && door.getClientRects().length ? door.getBoundingClientRect() : { top: ih - 16, bottom: ih - 16, right: iw - 16 };
		var left = Math.max(8, Math.min(iw - w - 8, r.right - w));
		var below = r.top <= ih / 2, top = below ? r.bottom + 8 : roof;
		if (door && door.getAttribute && door.getAttribute('data-docked') === 'menu' && below) { left = Math.max(8, iw - 16 - w); top = r.bottom + 10; } /* the lab's: a button in the menu opens the window just below the menu, at the screen's right edge, so the article stays in view */
		top = Math.max(roof, Math.min(ih - 320 - 8, top));
		h = below ? ih - top - 8 : Math.max(320, r.top - 8 - roof); /* below the button down to the foot, or above it up to the roof */
		/* A FLOATING BUTTON IS COVERED BY THE WINDOW (2026-09-28, the lab's): the window's corner sits on the button's
		   corner, so the button becomes the window where it stands and nothing of the blob is left outside it */
		var pl = door && door.getAttribute && !door.hasAttribute('data-docked') ? door.getAttribute('data-place') : '';
		if (pl && pl !== 'auto' && door.classList && door.classList.contains('architrave-panel-opener')) {
			h = ih - roof - 8;
			left = /left/.test(pl) ? r.left : /center/.test(pl) ? r.left + r.width / 2 - w / 2 : r.right - w;
			left = Math.max(8, Math.min(iw - w - 8, left));
			top = /^bottom/.test(pl) ? r.bottom - h : /^top/.test(pl) ? r.top : r.top + r.height / 2 - h / 2;
			top = Math.max(roof, Math.min(ih - 8 - h, top));
		}
		var card = cardOn(); /* the floating card: the docked card's width and place, at the right edge, top to foot */
		if (card) { w = Math.min(DOCK_W, iw - 16); left = Math.max(8, iw - w - FLOAT_EDGE); top = roof + FLOAT_EDGE - 8; h = ih - top - FLOAT_EDGE; }
		/* MOVED OR SIZED BY HAND (the lab's): the place and size stand, kept on screen */
		if (prefs.x !== null && prefs.y !== null) { left = Math.max(8, Math.min(+prefs.x, iw - w - 8)); top = Math.max(roof, Math.min(+prefs.y, ih - 120)); h = ih - top - 8;
			if (card) { top = Math.max(roof, Math.min(top, ih - FLOAT_EDGE - Math.min(480, ih - roof - FLOAT_EDGE))); h = ih - top - FLOAT_EDGE; } } /* THE CARD IS NEVER SQUASHED (the audit A3): dragged low it stopped being a window, 112 px of head; it now keeps 480 of height on screen */
		if (prefs.h && !RD() && !card) h = Math.max(320, Math.min(+prefs.h, ih - top - 8));
		/* CLEAR OF THE TEXT (2026-12-08, approved change 3): unless the owner placed it by hand, the window stands beside the
		   reading column, not over it: the button's side if there is room, else the other side, else without its sidebar */
		if (!RD() && (prefs.x === null || prefs.y === null)) {
			var col = textColumn();
			if (col) {
				var page = card ? w : +prefs.pageW || (STEP1 ? 480 : 448), tries = [[w, left], [w, FLOAT_EDGE], [w, iw - 8 - w]];
				if (!prefs.noSide && !keepSide) tries.push([page, Math.max(8, Math.min(iw - 8 - page, left + w - page))], [page, 8], [page, iw - 8 - page]);
				var clear = tries.filter(function (c) { return c[1] >= 8 && c[1] + c[0] <= iw - 8 && (c[1] + c[0] <= col.left - 12 || c[1] >= col.right + 12); })[0];
				if (clear) { narrow = clear[0] < w; w = clear[0]; left = clear[1]; }
				else if (!card && left + w > col.left && left < col.right) left = col.left - 8 >= iw - 8 - col.right ? 8 : iw - 8 - w; /* no room either side: the side with more of it */
			}
		}
		if (narrow !== wasNarrow) { applyPrefs(); if (win.querySelector('.ldpw-bar')) setTimeout(function () { if (win) render(); }, 0); } /* the bar draws the title as the sections' menu without the sidebar */
		/* THE READERS' WINDOW IS AS TALL AS WHAT IT HOLDS, AND WHOLE ON SCREEN (2026-09-28): it was placed as if 520 px
		   tall, so a longer list of styles ran off the foot of the screen. Its own height is measured and it stands
		   above the button (its foot on the button's foot when the button floats), below it when the button is high,
		   and scrolls inside only when the screen is shorter than it. */
		if (RD()) {
			/* IT STANDS WHERE MORE'S MENU STANDS (2026-12-10, the theme's Aa window, tiny-panel.js anchor()): beside a rail,
			   as wide as from More's left to the square's right and 8 over More's top; in a bar or anywhere else, 259 wide
			   (More's menu), its right edge on the button's, 4 (a bar) or 8 from it */
			var rFoot = door && door.closest ? door.closest('.rail-foot') : null, more = rFoot ? rFoot.querySelector(rFoot.classList.contains('has-search') ? '.sidebar-search' : '.rail-more-trigger') : null; /* the search in More's place (Architrave 1.6.14) */
			var mb = more && more.getClientRects().length ? more.getBoundingClientRect() : null, bc = document.body.classList;
			var inBar = bc.contains('has-frame') && (bc.contains('nav-top') || bc.contains('nav-bottom')), gap = inBar ? 4 : 8, rw = 259, aTop = r.top, aBot = r.bottom;
			if (mb && !inBar) { var lf = Math.min(mb.left, r.left); rw = Math.round(Math.max(mb.right, r.right) - lf); left = lf; aTop = mb.top; }
			else { if (rFoot) { var fb = rFoot.getBoundingClientRect(); aTop = fb.top; aBot = fb.bottom; } left = r.right - rw; }
			rw = Math.min(rw, iw - 16); left = Math.max(8, Math.min(iw - rw - 8, left));
			/* NO SPOT KEPT FROM A DRAG (2026-12-11): the spot is shared with the owner's window in this browser, so an owner
			   who once moved theirs saw the readers' window open at that spot, mid-sidebar. The readers' window is More's
			   menu's twin and always opens on the button. */
			if (aTop < ih / 2) { top = Math.max(roof, aBot + gap); frameAt(left, top, rw, 'auto', Math.round(ih - top - 8) + 'px'); return; }
			/* WHAT IT COVERS FADES (2026-12-11, Manuel: "different corner radius on the four corners"): the search field's
			   grey stood behind the window's foot and filled its two lower corners, so they read square. Architrave fades the
			   sidebar's end for its own Aa window on `data-aa-open`; the readers' window asks for the same while it is open. */
			if (rFoot && !inBar && open) { document.body.setAttribute('data-aa-open', ''); aaSet = true; } /* not while it is only built for next time (prime()) */
			var foot = pl && pl !== 'auto' ? Math.min(ih - 8, r.bottom) : aTop - gap;
			/* ITS FOOT IS PINNED, NOT ITS TOP (Manuel, 2026-12-11: the window "sitting somewhere in the middle of the screen"):
			   the top was worked out from the height at opening, and a window that grew shorter afterwards floated up, its
			   foot 230 over More. Held by `bottom` it stays 8 over More whatever its height becomes. */
			frameAt(left, roof, rw, 'auto', Math.round(foot - roof) + 'px');
			win.style.top = 'auto'; win.style.bottom = Math.round(ih - foot) + 'px'; return;
		}
		frameAt(left, top, w, Math.round(h) + 'px', '');
	}
	/* one property at a time: the window's own custom properties (the sidebar's width, the accent) stay */
	function frameAt(left, top, w, h, maxH) { var st = win.style; st.bottom = ''; st.left = Math.round(left) + 'px'; st.top = Math.round(top) + 'px'; st.width = Math.round(w) + 'px'; st.height = h; st.maxHeight = maxH; }
	/* >>> OWNER ONLY: the readers' build (panel-reader.js, tools/build-plugin.py) keeps only empty stand-ins for what is declared here */
	/* ===== SIDE BY SIDE (the dock, 2026-12-10; edge to edge since 2026-12-15) =====
	   On a desktop the window stops covering the page: it stands as a column at the right, and the page is shown
	   beside it in a frame of the same address (?ldp-dock=1, plugin/panel.php) at the width of the room that is left. The frame has its own viewport, so the
	   theme's breakpoints, fixed parts and scrollers behave as on the real page. EVERYTHING STAYS HERE: the style is
	   changed, saved and undone in this page as always; the frame only wears it. Every change of this page's root
	   (its attributes, its properties, the colour sheet) is copied onto the frame's once a frame, and anything the
	   frame's own scripts write over it is copied back. Choose on the Page, ⇧ and the rows' marks work inside the
	   frame through the same list (TARGETS). P or ••• shows the full page with
	   the window floating as before; the same again docks it. Where the frame does not load, or the preview would be
	   smaller than DOCK_MIN, the window floats as before. Phones keep the sheet. */
	/* TWO PANES, EDGE TO EDGE (2026-12-15, Manuel's go after the Claude app's panes; it replaced the shrunk preview in its
	   grey margin): the page at its real width, no frame and no corner, the window flush at the right with one line between.
	   The line drags, 360 to 600 and never less than 400 left for the page; the width is kept in this browser, a double
	   click puts it back. One row of 48 over the page: View, reload, a new tab, and Hide Design. */
	var DOCK_HEAD = 48, DOCK_MIN = 0.45, DOCK_PAGE = 400, FLOAT_EDGE = 12; /* the row over the page; a tablet's or phone's least scale; the page's least width; the floating window's inset */
	var DOCK_W0 = window.innerWidth < 1600 ? 400 : 480, DOCK_W = DOCK_W0, dkMenu = null, dkSplit = null; /* a laptop of 1440 keeps 1040 for the page, the desktop layout */
	try { var dw0 = +localStorage.getItem('ldp-dockw'); if (dw0 >= 360) DOCK_W = Math.min(600, dw0); } catch (x) { /* private window */ }
	function dockAll(sel) { return [].slice.call(document.querySelectorAll('#ldp-dock ' + sel + ', .ldp-dock-menu ' + sel)); }
	function dockMenuHTML() {
		var row = function (attr, label, body, radio) { return '<button type="button" class="ldp-dock-row" ' + attr + ' role="' + (radio ? 'menuitemradio' : 'menuitem') + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>' + (function (i) { return i < 0 ? '<span>' + esc(label) + '</span>' : '<span>' + esc(label.slice(0, i)) + '</span><kbd>' + esc(label.slice(i + 2).trim()) + '</kbd>'; })(label.indexOf('  ')) + (radio ? '<svg class="ldp-dock-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17 19 7"/></svg>' : '') + '</button>'; };
		return '<div class="ldp-dock-mlabel">' + esc(t('Preview Size')) + '</div>' +
			row('data-dock-size="desk" aria-checked="false"', t('Desktop'), '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', 1) +
			row('data-dock-size="tablet" aria-checked="false"', t('Tablet'), '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/>', 1) +
			row('data-dock-size="phone" aria-checked="false"', t('Phone'), '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', 1) +
			'<div class="ldp-dock-mlabel">' + esc(t('Preview Side')) + '</div>' +
			row('data-dock-side="auto" aria-checked="false"', t('Auto'), '<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 7.5 19.8 7.5M12 12h9M12 16.5h7.8"/>', 1) +
			row('data-dock-side="light" aria-checked="false"', t('Light'), '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', 1) +
			row('data-dock-side="dark" aria-checked="false"', t('Dark'), '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>', 1) +
			/* WHAT CHANGES THE VIEW IS HERE (2026-12-19, Manuel with Codex): the full page and the reader's eye left the ••• menu */
			'<div class="ldp-dock-mlabel">' + esc(t('Page')) + '</div>' +
			row('data-dock="full"', t('Show Full Page') + '  P', '<rect x="3" y="4" width="18" height="16" rx="2"/>') +
			(TRY() ? '' : row('data-dock="reader"', t('Preview as Reader'), '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'));
	}
	/* THE WINDOW'S OWN COLOURS (2026-12-15, Manuel: a dark menu left, a light one right): the row over the page and the View menu
	   stand outside the window, so they are handed its names, read from it as it stands now */
	function dockWear(el) { if (!win || !el) return; var wc = getComputedStyle(win); ['bg', 'ink', 'soft', 'hover', 'press', 'line', 'focus', 'pop', 'pop-hover', 'pop-edge', 'pop-depth', 'soft-pop'].forEach(function (k) { el.style.setProperty('--ldpw-' + k, wc.getPropertyValue('--ldpw-' + k)); }); }
	function dockMenuBack() { dockMenuToggle(null, false); var b = dkFoot && dkFoot.querySelector('.ldp-dock-viewbtn'); if (b) b.focus({ preventScroll: true }); } /* closed, and the keyboard stands on View again */
	function dockMenuToggle(btn, force) {
		if (!dkMenu) return;
		var show = force !== undefined ? force : dkMenu.hidden;
		dkMenu.hidden = !show;
		[].forEach.call(document.querySelectorAll('.ldp-dock-viewbtn'), function (b) { b.setAttribute('aria-expanded', String(show)); });
		if (!show || !btn) return;
		var r = btn.getBoundingClientRect();
		dockWear(dkMenu);
		dkMenu.style.top = Math.round(r.bottom + 4) + 'px';
		dkMenu.style.left = Math.round(r.left) + 'px';
		dockSides(); dockAll('[data-dock-size]').forEach(function (b) { var z0 = b.getAttribute('data-dock-size'); b.setAttribute('aria-checked', String(z0 === dkSize)); b.disabled = !sizeFits(z0); });
		var at = dkMenu.querySelector('[aria-checked="true"]') || dkMenu.querySelector('.ldp-dock-row'); if (at) at.focus({ preventScroll: true });
	}
	document.addEventListener('click', function (e) {
		var v = e.target.closest && e.target.closest('.ldp-dock-viewbtn');
		if (v) { e.preventDefault(); e.stopPropagation(); dockMenuToggle(v); return; }
		if (dkMenu && !dkMenu.hidden && !(e.target.closest && e.target.closest('.ldp-dock-menu'))) dockMenuToggle(null, false);
	}, true);
	document.addEventListener('keydown', function (e) {
		if (!dkMenu || dkMenu.hidden) return;
		if (e.key === 'Escape' || e.key === 'Tab') { e.stopImmediatePropagation(); if (e.key === 'Escape') e.preventDefault(); dockMenuBack(); return; } /* at once: the window's own Escape listens here too, and one press closes one thing */
		if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
		e.preventDefault(); e.stopImmediatePropagation();
		var rows = [].slice.call(dkMenu.querySelectorAll('.ldp-dock-row:not(:disabled)')), n = rows.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
		if (rows.length) rows[(n + rows.length) % rows.length].focus({ preventScroll: true });
	}, true);
	var dockOn = false, dkFailed = false, dkStage = null, dkBox = null, dkFrame = null, dkFoot = null, dkReady = false, dkTimer = 0;
	var dkTurn = 0, navBad = {};
	var dkFrames = []; /* the preview, and on Layout one more page ready for each other place of the navigation */
	var dkG = null, dkWrote = null, dkOut = null, dkIn = null, dkRaf = 0, dkAnchor = null, dkSrc = '';
	var DK_SKIP = /^data-(ldp-|rail-|bar-|focus|door-|first-paint|scroll|peek|sections|contents)/; /* the page's own state, not the look */
	var DK_HEAD = ['architrave-own-colours', 'architrave-font-files-css']; /* the colour sheet and the fetched fonts' sheet */
	function dockAble() { return !!host && !RD() && !TRY() && !phone() && !dkFailed && !!window.URL; }
	function dockWanted() { return dockAble() && prefs.dock !== false; }
	function pageDoc() { return dockOn && dkReady && dkFrame && dkFrame.contentDocument ? dkFrame.contentDocument : document; }
	/* THE PREVIEW FILLS THE ROOM LEFT OF THE COLUMN (2026-12-10, the owner: no grey bands above and below): fitted by width,
	   the page's whole width at the preview's scale, and the frame's own viewport as tall as the room / the scale, so the
	   preview reaches from the top margin to the quiet line at its foot. */
	var dkSize = 'desk';
	/* THE PREVIEW FITS BY A SMALLER WIDTH TOO (review 15 #2): where the screen's own width would stand under DOCK_MIN, a tablet's
	   or a phone's may still fit; the preview takes the first that does, so its size buttons can be reached at all */
	/* a size fits when the preview stands at DOCK_MIN or more at it; review 16 #3: a size that does not fit is offered as off,
	   never chosen and then swapped behind one's back, and the preview is offered at all only where one size fits */
	function sizeFits(z) { var was = dkSize; dkSize = z; var g = dockGeom(), ok = g.aw >= DOCK_PAGE && g.s >= DOCK_MIN; dkSize = was; return ok; }
	function anyFits() { return ['desk', 'tablet', 'phone'].some(sizeFits); }
	function dockFit() {
		if (sizeFits(dkSize)) return true;
		var to = ['desk', 'tablet', 'phone'].filter(sizeFits)[0];
		if (!to) return false;
		dkSize = to; return true;
	}
	function dockGeom() {
		var iw = window.innerWidth, ih = window.innerHeight, bar = document.getElementById('wpadminbar');
		var roof = bar && bar.getClientRects().length ? Math.max(0, Math.round(bar.getBoundingClientRect().bottom)) : 0;
		var aw = iw - DOCK_W, ah = ih - roof - DOCK_HEAD;
		/* THREE WIDTHS (2026-12-11, the owner: "change the size"): the room's own, a tablet's (820) or a phone's (390). The
		   frame is that wide for real, so the page lays itself out as on that device; a narrower one stands in the middle
		   of the room, at 100% where it fits. The label line keeps the room's whole width. */
		var W = dkSize === 'phone' ? 390 : dkSize === 'tablet' ? 820 : open && current().id === SITE_LAYOUT ? Math.max(aw, NAV_WIDE, Math.min(dkLine, aw / DK_LEAST)) : Math.max(aw, Math.min(dkLine, aw / DK_LEAST)) /* a width found in a larger window never asks for more than this one can show (Codex) */ /* on Layout the preview is never so narrow that the page shows its phone menu: it stands a little smaller instead */, s = Math.max(0, Math.min(aw / W, 1)), H = Math.max(1, Math.round(ah / (s || 1))), pw = Math.round(W * s);
		return { roof: roof, W: W, H: H, s: s, pw: pw, ph: ah, aw: aw, hx: 0, x: Math.max(0, Math.round((aw - pw) / 2)), y: roof + DOCK_HEAD };
	}
	/* A MARK STAYS ON THE PREVIEW (2026-12-21, Codex): a part half scrolled away drew its outline over the preview's bar */
	function inPage(r) {
		if (!dockOn || !dkG || !dkBox) return r;
		var p = dkBox.getBoundingClientRect(), l = Math.max(r.left, p.left), t0 = Math.max(r.top, p.top), rt = Math.min(r.right, p.right), bt = Math.max(t0, Math.min(r.bottom, p.bottom));
		return { left: l, top: t0, right: Math.max(l, rt), bottom: bt, width: Math.max(0, rt - l), height: bt - t0 };
	}
	/* where a part of the frame stands on this page's screen */
	function rectOf(el) {
		var r = el.getBoundingClientRect();
		if (el.ownerDocument === document || !dkG) return r;
		var s = dkG.s, ox = dkG.x, oy = dkG.y;
		return { left: ox + r.left * s, top: oy + r.top * s, right: ox + r.right * s, bottom: oy + r.bottom * s, width: r.width * s, height: r.height * s };
	}
	function dockSrc() {
		var u = new URL(window.location.href); u.hash = '';
		['ldp-window', 'ldp-as-reader', 'ldp-try'].forEach(function (k) { u.searchParams.delete(k); });
		if (navOffer()) u.searchParams.set('nav', navPos()); /* every preview names its place: read again after a save, it stays the place it stands for (Codex) */
		if (srchOffer()) u.searchParams.set('ldp-search', srchPos()); /* and the search's, by a name of its own: a page's own ?search= stays its own (Codex) */
		var gone = SITE_ROWS.filter(function (x) { return siteOffer(x[0]); });
		if (gone.length) u.searchParams.set('ldp-hide', gone.filter(function (x) { return siteVal(x[0]) === 'hide'; }).map(function (x) { return siteOffer(x[0]).key; }).join()); /* the whole list, so what is saved does not count here */
		var pair = namePair(); if (pair) ['nameFace', 'nameSize'].forEach(function (n) { u.searchParams.set('ldp-' + siteOffer(n).key, pair[n]); });
		u.searchParams.set('ldp-dock', '1'); return u.toString();
	}
	function dockBuild() {
		if (dkStage) return;
		dkStage = document.createElement('div'); dkStage.id = 'ldp-dock'; dkStage.hidden = true;
		var ic = function (act, label, body) { return '<button type="button" class="ldp-dock-btn" data-dock="' + act + '" aria-label="' + esc(label) + '" title="' + esc(label) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg></button>'; };
		/* THE LABEL LINE OVER THE PREVIEW (the owner, after Claude Design): the page's name, its size and zoom, quietly, and three small acts */
		dkStage.innerHTML = '<div class="ldp-dock-head">' +
			/* ONE VIEW MENU (2026-12-15): what the preview shows, its size and its side, stands behind one word; they set nothing */
			'<button type="button" class="ldp-dock-btn ldp-dock-viewbtn" aria-haspopup="menu" aria-expanded="false"><span>' + esc(t('View')) + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><span class="ldp-dock-acts">' +
			ic('reload', t('Reload the Preview'), '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>') +
			ic('tab', t('Open in a New Tab'), '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>') +
			'</span><button type="button" class="ldp-dock-btn ldp-dock-hide" data-dock="hide" aria-label="' + esc(t('Hide Design')) + '" title="' + esc(t('Hide Design')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg></button></div><div class="ldp-dock-page"><iframe title="' + esc(t('Preview of this page')) + '"></iframe></div>';
		dkFoot = dkStage.firstChild; dkBox = dkStage.lastChild; dkFrame = dkBox.firstChild;
		dkFrame._pos = navKey(); dkFrames = [dkFrame]; dockHear(dkFrame);
		var dockClick = function (e) {
			if (e.target.closest && e.target.closest('.ldp-dock-row')) setTimeout(dockMenuBack, 0);
			var z = e.target.closest && e.target.closest('[data-dock-size]');
			if (z) { e.stopPropagation(); if (z.disabled || !sizeFits(z.getAttribute('data-dock-size'))) return; dkSize = z.getAttribute('data-dock-size'); dockLayout(); place(); if (open && (current().id === SITE_LAYOUT || current().id === 'button')) { render(); setTimeout(function () { if (open) render(); }, 400); } /* the notes; the button docks again a moment later */ return; }
			var sd = e.target.closest && e.target.closest('[data-dock-side]');
			if (sd) { e.stopPropagation(); var s0 = St(), v0 = sd.getAttribute('data-dock-side'); if (!s0) return; s0.setView(v0); viewWant = v0; dockSides(); if (open) render(); setTimeout(function () { viewWant = null; dockSides(); if (open) render(); }, 600); return; } /* drawn from the press, then from the page, as the row is */
			var b = e.target.closest && e.target.closest('[data-dock]'); if (!b) return;
			e.stopPropagation(); var a = b.getAttribute('data-dock');
			if (a === 'hide') { hide(true); return; }
			if (a === 'full') { dockToggle(); return; }
			if (a === 'reader') { window.open(asReaderUrl(), '_blank'); return; }
			if (a === 'tab') window.open(window.location.href, '_blank');
			else if (a === 'reload') { /* the place in the preview first, then the preview is let go (review 10 #4) */
				dkAnchor = dkReady ? dockAnchorOf(dkFrame.contentDocument) : dkAnchor;
				dkReady = false; dkStage.classList.remove('is-ready'); dockArm(); dockDrop(); dkTurn++; dkFrame._there = false; dkFrame._wrote = null;
				try { dkFrame.contentWindow.location.reload(); } catch (x) { dkFrame.setAttribute('src', dkSrc); }
			}
		};
		dkStage.addEventListener('click', dockClick);
		dkMenu = document.createElement('div'); dkMenu.className = 'ldp-dock-menu'; dkMenu.setAttribute('role', 'menu'); dkMenu.setAttribute('data-ldp-own', ''); dkMenu.setAttribute('aria-label', t('View')); dkMenu.hidden = true;
		dkMenu.innerHTML = dockMenuHTML(); dkMenu.addEventListener('click', dockClick);
		document.body.appendChild(dkMenu);
		dkSplit = document.createElement('div'); dkSplit.className = 'ldp-dock-split'; dkSplit.tabIndex = 0; dkSplit.setAttribute('role', 'separator'); dkSplit.setAttribute('aria-orientation', 'vertical'); dkSplit.setAttribute('aria-label', t('Drag to resize')); dkSplit.setAttribute('aria-valuemin', '360'); dkSplit.title = t('Drag to resize'); dkStage.appendChild(dkSplit);
		var hot = function (on) { document.documentElement.classList.toggle('ldp-split-hot', !!on); };
		var wide = function (w) { DOCK_W = Math.round(Math.max(360, Math.min(600, window.innerWidth - DOCK_PAGE, w))); place(); }; /* 600 at most: wider, the rows only stretch */
		var keep = function () { try { localStorage.setItem('ldp-dockw', String(DOCK_W)); } catch (x) { /* private window */ } };
		dkSplit.addEventListener('pointerenter', function () { hot(true); });
		dkSplit.addEventListener('pointerleave', function () { if (!dkStage.classList.contains('is-dragging')) hot(false); });
		/* THE LINE DRAGS ONLY WHILE HELD (2026-12-15, Manuel: "it drags by just hovering"): the moves are read on the
		   document and end the moment no button is down, whatever missed the release (the page's frame, a window
		   change); one move a frame, so the page reflows smoothly. */
		dkSplit.addEventListener('pointerdown', function (e) {
			if (e.button > 0) return; e.preventDefault(); dkStage.classList.add('is-dragging'); hot(true); dkBox.style.pointerEvents = 'none';
			var raf = 0, lastX = e.clientX;
			var step = function () { raf = 0; wide(window.innerWidth - lastX); };
			var mv = function (ev) { if (!ev.buttons) { up(); return; } lastX = ev.clientX; if (!raf) raf = requestAnimationFrame(step); };
			var up = function () {
				document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); window.removeEventListener('blur', up);
				if (raf) { cancelAnimationFrame(raf); step(); }
				dkStage.classList.remove('is-dragging'); hot(dkSplit.matches(':hover')); dkBox.style.pointerEvents = ''; keep();
			};
			document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true); window.addEventListener('blur', up);
		});
		dkSplit.addEventListener('keydown', function (e) { var d = e.key === 'ArrowLeft' ? 16 : e.key === 'ArrowRight' ? -16 : 0; if (!d) return; e.preventDefault(); e.stopPropagation(); wide(DOCK_W + d); keep(); });
		dkSplit.addEventListener('dblclick', function () { wide(DOCK_W0); try { localStorage.removeItem('ldp-dockw'); } catch (x) { /* private window */ } }); /* a double click puts the line back */
		dkStage.addEventListener('wheel', function (e) { if (e.target === dkFrame) return; var d = pageDoc(); if (d === document) return; var sc = dockScroller(d.elementFromPoint(d.defaultView.innerWidth / 2, d.defaultView.innerHeight / 2) || d.body, d); sc.scrollTop += e.deltaY / (dkG ? dkG.s : 1); e.preventDefault(); }, { passive: false }); /* the grey around the preview scrolls the preview, not the page under it */
		dkStage.setAttribute('data-ldp-own', ''); document.body.appendChild(dkStage);
	}
	function dockSides() { var s = St(); if (!dkFoot || !s) return; var v = viewWant || s.view(); dockAll('[data-dock-side]').forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-dock-side') === v)); }); }
	/* A LINE TOO LONG FOR THE ROOM (2026-12-16, Manuel's go: the last steps of Line length did nothing beside the window): the
	   preview takes a page just wide enough for the line that was chosen and stands a little smaller, as Layout does. Only once
	   the length was touched or is not the theme's own, so a page as it came stays at its full size; a tablet's or a phone's
	   width is never changed. */
	var dkLine = 0, dkLineSig = '', dkLineOn = false, DK_LEAST = 0.6; /* the least scale */
	function lineRoom() {
		if (!dockOn || !dkReady || !dkFrame || !dkStage) return false;
		var s = St(), len = String(s.get('lineLength')), body = s.type('body'), aw = window.innerWidth - DOCK_W, on = dkSize === 'desk' && (dkLineOn || len !== String((setting('lineLength') || {}).def));
		var sig = [on, len, body.size, body.font, aw, dkTurn, on && current().id === SITE_LAYOUT, document.documentElement.style.getPropertyValue('--panel-measure') /* another theme's column, worked out a frame later (Codex) */].join(), was = dkLine;
		if (sig === dkLineSig) return false;
		dkLineSig = sig; dkLine = 0;
		if (on) {
			var d = pageDoc(), w = d.defaultView, p = d.querySelector('.wp-block-post-content > p') || d.querySelector('.entry-content > p, .single-post-article p') /* the writing, never a banner's line (Codex) */, box = null, n = 0, e = p;
			for (; e && e !== d.body && n < 5; e = e.parentElement, n++) if (/\d+(\.\d+)?px/.test(w.getComputedStyle(e).maxWidth)) { box = e; break; }
			if (box) {
				var base = dockGeom().W, top = Math.round(aw / DK_LEAST), need = base, keep = dkFrame.style.width;
				for (n = 0; n < 4; n++) {
					dkFrame.style.width = need + 'px';
					var want = parseFloat((/(\d+(?:\.\d+)?)px/.exec(w.getComputedStyle(box).maxWidth) || [])[1]) || 0, short = want - box.getBoundingClientRect().width;
					if (short < 1.5 || need >= top) break;
					need = Math.min(top, Math.ceil(need + short));
				}
				dkFrame.style.width = keep;
				if (need > base) dkLine = need;
			}
		}
		return dkLine !== was;
	}
	function lineFit() { if (lineRoom()) dockLayout(true); }
	function dockLayout(now) {
		if (!dkStage || !dockOn) return;
		dockSides();
		if (!now && dkReady) dockMirror(); /* the preview wears the new values before the line is measured, or the old width was kept (Codex) */
		if (holding && dkG && !now) return; /* THE SCALE HOLDS while a slider is held */
		var g = dkG = dockGeom();
		dkStage.style.top = g.roof + 'px';
		var dlk = winLook(); dkStage.toggleAttribute('data-ui', dlk !== 'auto'); if (dlk !== 'auto') dkStage.setAttribute('data-ui', dlk);
		Object.assign(dkBox.style, { left: g.x + 'px', top: (g.y - g.roof) + 'px', width: g.pw + 'px', height: g.ph + 'px' });
		dkFrames.forEach(function (f) { Object.assign(f.style, { width: g.W + 'px', height: g.H + 'px', transform: 'scale(' + g.s + ')' }); });
		dkStage.style.right = '0';
		Object.assign(dkFoot.style, { left: g.hx + 'px', top: (g.y - g.roof - DOCK_HEAD) + 'px', width: g.aw + 'px', height: DOCK_HEAD + 'px' });
		dockAll('[data-dock-size]').forEach(function (b) { var z0 = b.getAttribute('data-dock-size'); b.setAttribute('aria-checked', String(z0 === dkSize)); b.disabled = !sizeFits(z0); });
		dkSplit.style.left = (g.aw - 8) + 'px'; dkSplit.setAttribute('aria-valuenow', String(DOCK_W)); dkSplit.setAttribute('aria-valuemax', String(Math.max(360, Math.min(600, window.innerWidth - DOCK_PAGE)))); dkStage.style.setProperty('--dock-aw', g.aw + 'px');
		dockWear(dkFoot); dockWear(dkSplit);
	}
	/* THE PLACE ON THE PAGE travels between the page and the preview: the part a third down the screen stands
	   where it stood, in whichever box scrolls it (Architrave's paper, or the page) */
	function dockScroller(el, d) {
		var w = d.defaultView, sc = el && el.parentElement;
		while (sc && sc !== d.body && sc !== d.documentElement) { var o = w.getComputedStyle(sc).overflowY; if ((o === 'auto' || o === 'scroll') && sc.scrollHeight > sc.clientHeight + 1) return sc; sc = sc.parentElement; }
		return d.scrollingElement || d.documentElement;
	}
	function dkKid(x) { return !/^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE)$/.test(x.tagName) && !/^(wpadminbar|ldp)/.test(x.id || ''); }
	function dockAnchorOf(d) {
		var w = d.defaultView, bar = d.getElementById('wpadminbar'), roof = bar && bar.getClientRects().length ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
		var y = roof + (w.innerHeight - roof) / 3, xs = [0.55, 0.45, 0.65, 0.35], el = null;
		for (var i = 0; i < xs.length && !el; i++) {
			var hit = d.elementFromPoint(w.innerWidth * xs[i], y);
			while (hit && hit !== d.body && hit !== d.documentElement && (hit.closest('#ldp-window, #ldp-dock') || w.getComputedStyle(hit).display === 'inline' || hit.getBoundingClientRect().height < 4)) hit = hit.parentElement;
			if (hit && hit !== d.body && hit !== d.documentElement && !hit.closest('#ldp-window, #ldp-dock')) el = hit;
		}
		if (!el) return null;
		var a = dkPath(el); a.off = el.getBoundingClientRect().top - roof; return a;
	}
	/* AN ELEMENT'S WAY, the same on the page and in the preview: the nearest id above it, then tag and place among its kind */
	function dkPath(el) {
		var steps = [], at = el;
		while (at && at.parentElement && !at.id) { var p = at.parentElement, same = [].filter.call(p.children, function (x) { return x.tagName === at.tagName && dkKid(x); }); steps.unshift([at.tagName, same.indexOf(at)]); at = p; }
		return { id: at && at.id ? at.id : '', steps: steps };
	}
	function dkFind(d, a) {
		var el = a.id ? d.getElementById(a.id) : d.documentElement;
		for (var i = 0; el && i < a.steps.length; i++) el = [].filter.call(el.children, function (x) { return x.tagName === a.steps[i][0] && dkKid(x); })[a.steps[i][1]];
		return el || null;
	}
	function dockAnchorTo(d, a) {
		if (!a) return;
		var el = dkFind(d, a);
		if (!el) return;
		var bar = d.getElementById('wpadminbar'), roof = bar && bar.getClientRects().length ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
		var sc = dockScroller(el, d), delta = el.getBoundingClientRect().top - roof - a.off;
		if (Math.abs(delta) > 1) { var was = sc.style.scrollBehavior; sc.style.scrollBehavior = 'auto'; sc.scrollTop += delta; sc.style.scrollBehavior = was; }
	}
	/* THE LOOK, COPIED (once a frame): the root's data- attributes but the page's own state, its custom properties, the colour and font sheets */
	function dockSoon() { if (!dkRaf && dockOn && dkReady) dkRaf = requestAnimationFrame(function () { dkRaf = 0; dockMirror(); }); }
	function dockMirror() {
		var d = pageDoc(); if (d === document || !dkWrote) return;
		var src = document.documentElement, dst = d.documentElement, seen = {}, i, a, n, v;
		for (i = 0; i < src.attributes.length; i++) {
			a = src.attributes[i]; if (a.name.indexOf('data-') !== 0 || DK_SKIP.test(a.name)) continue;
			seen[a.name] = 1; dkWrote.attrs[a.name] = 1; if (dst.getAttribute(a.name) !== a.value) dst.setAttribute(a.name, a.value);
		}
		Object.keys(dkWrote.attrs).forEach(function (k) { if (!seen[k] && dst.hasAttribute(k)) dst.removeAttribute(k); });
		var ps = {}, st = src.style;
		for (i = 0; i < st.length; i++) {
			n = st[i]; if (n.indexOf('--') !== 0 || n.indexOf('--contents') === 0) continue; /* the contents list's own measures: each page works out its own */
			v = st.getPropertyValue(n); ps[n] = 1; dkWrote.props[n] = 1;
			if (dst.style.getPropertyValue(n) !== v) dst.style.setProperty(n, v, st.getPropertyPriority(n));
		}
		Object.keys(dkWrote.props).forEach(function (k) { if (!ps[k] && dst.style.getPropertyValue(k) !== '') dst.style.removeProperty(k); });
		DK_HEAD.forEach(function (id) {
			var s = document.getElementById(id), o = d.getElementById(id);
			if (!s) { if (o && dkWrote.head[id]) o.remove(); return; }
			dkWrote.head[id] = 1;
			if (!o || o.tagName !== s.tagName) { if (o) o.remove(); o = d.createElement(s.tagName); o.id = id; if (s.rel) o.rel = s.rel; d.head.appendChild(o); }
			if (s.tagName === 'LINK') { if (o.getAttribute('href') !== s.getAttribute('href')) o.setAttribute('href', s.getAttribute('href')); }
			else if (o.textContent !== s.textContent) o.textContent = s.textContent;
		});
		dockGround(d);
		lineFit();
		if (dkIn) dkIn.takeRecords(); /* our own writes are not the frame's */
	}
	/* THE GROUND'S CLASSES COME FROM THE PAGE (review 10 #2): the rail and the paper wear another side's colours when the
	   style's ground stands across from its paper (presets.js applyGround), worked out from the style being edited, which
	   only the owner's page holds; the preview works none out (architraveDockFrame) and wears these, element for element */
	var DK_GROUND = /^(theme-[\w-]+|ground-(light|dark))$/;
	function dockGround(d) {
		var want = new Map();
		[].forEach.call(document.querySelectorAll('.ground-light, .ground-dark'), function (el) {
			if (el.closest('#ldp-window, #ldp-dock')) return;
			var to = el === document.body ? d.body : dkFind(d, dkPath(el)); if (!to) return;
			want.set(to, [].filter.call(el.classList, function (c) { return DK_GROUND.test(c); }));
		});
		var prev = dkWrote.cls || new Map(), next = new Map(); /* what this mirror put on each element, and only that, is ever taken off */
		want.forEach(function (cls, to) {
			var mine = prev.get(to) || [], put = [];
			cls.forEach(function (c) { if (!to.classList.contains(c)) { to.classList.add(c); put.push(c); } else if (mine.indexOf(c) >= 0) put.push(c); });
			next.set(to, put);
		});
		prev.forEach(function (cls, el) { var keep = want.get(el) || []; cls.forEach(function (c) { if (keep.indexOf(c) < 0) el.classList.remove(c); }); });
		dkWrote.cls = next;
	}
	function dockWatch() {
		if (dkOut || !window.MutationObserver) return;
		/* AT ONCE, NOT A FRAME LATER (measured 2026-12-10: waiting for the next frame let the page under the preview restyle
		   first, 85 ms, before the frame was even told): the observer hands over each batch of writes as it ends */
		dkOut = new MutationObserver(function () { if (dockOn && dkReady) dockMirror(); });
		dkOut.observe(document.documentElement, { attributes: true });
		if (document.body) dkOut.observe(document.body, { attributes: true, attributeFilter: ['class'] }); /* the ground's classes */
		dkOut.observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href'] });
	}
	function dockLoaded() {
		var d = null; try { d = dkFrame.contentDocument; } catch (e) { /* not ours */ }
		if (!dkFrame.getAttribute('src')) return; /* the empty frame's first load */
		if (!d || !d.documentElement || !d.documentElement.hasAttribute('data-ldp-dock-frame')) { dockFail(); return; }
		clearTimeout(dkTimer);
		dkWrote = dkFrame._wrote = { attrs: {}, props: {}, head: {} };
		dockWire(d);
		dockShown(d);
	}
	/* the page in dkFrame is there and wired: it takes the look as it stands, its place, and the window's eye */
	function dockShown(d) {
		dockStill(false);
		if (dkIn) dkIn.disconnect();
		dkIn = new MutationObserver(dockSoon);
		dkIn.observe(d.documentElement, { attributes: true });
		dkIn.observe(d.head, { childList: true, subtree: true, characterData: true });
		if (d.fonts && d.fonts.addEventListener && !d._ldpLine) { d._ldpLine = true; d.fonts.addEventListener('loadingdone', function () { if (d === pageDoc()) { dkLineSig = ''; lineFit(); } }); } /* a letter's width is the font's: measured again once it is there */
		dkReady = true; dockWatch(); dockMirror(); aimFrame(aiming); /* a reloaded preview keeps the crosshair (review 16 #6) */
		/* the frame's scripts settle for a frame or two (the rail, the sections bar) before the place is put back */
		var turn = ++dkTurn; /* an older page's late step never acts on the one shown since (Codex) */
		requestAnimationFrame(function () { requestAnimationFrame(function () { if (!dockOn || turn !== dkTurn) return; dockMirror(); dockAnchorTo(d, dkAnchor); dkAnchor = null; dockLayout(); dkStage.classList.add('is-ready'); }); });
	}
	/* THE PAGE UNDER THE DOCK IS OUT OF REACH (review 10 #3): covered, it takes no focus and no press; the window, the
	   dock, the toolbar and what the window lays on the page stay as they are */
	var dkInert = [], dkSleep = [];
	function dockInert(on) {
		dkInert.forEach(function (el) { el.inert = false; }); dkInert = [];
		/* AND IT SLEEPS (2026-12-16, "it's a little bit slow"): every colour and size was worked out twice, on the page nobody
		   sees and on the preview, and the covered one cost more. Its contents wait as they were, the height kept, and wake
		   with the look of that moment. */
		dkSleep.forEach(function (x) { x.el.style.contentVisibility = x.cv; x.el.style.containIntrinsicSize = x.cs; if (!x.el.getAttribute('style')) x.el.removeAttribute('style'); }); dkSleep = [];
		if (!on || !document.body) return;
		[].forEach.call(document.body.children, function (el) {
			if (el.inert || /^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(el.tagName) || /^(ldp|wpadminbar)/.test(el.id || '') || /(^|\s)ldpw?-/.test(el.className && el.className.baseVal === undefined ? el.className : '')) return;
			el.inert = true; dkInert.push(el);
		});
		dkInert.map(function (el) { return el.style ? { el: el, w: el.clientWidth, h: el.clientHeight, cs: getComputedStyle(el) } : null; }).map(function (x) { /* all measured first, then written */
			if (!x || !x.h) return null;
			var pad = function (a, b) { return (parseFloat(x.cs[a]) || 0) + (parseFloat(x.cs[b]) || 0); };
			return { el: x.el, cv: x.el.style.contentVisibility, cs: x.el.style.containIntrinsicSize, to: Math.max(0, x.w - pad('paddingLeft', 'paddingRight')) + 'px ' + Math.max(0, x.h - pad('paddingTop', 'paddingBottom')) + 'px' };
		}).forEach(function (x) { if (!x) return; x.el.style.containIntrinsicSize = x.to; x.el.style.contentVisibility = 'hidden'; dkSleep.push(x); });
	}
	/* EVERY LOAD HAS ITS LIMIT: a preview that has not answered in 20 s gives way to the floating window */
	function dockArm() { clearTimeout(dkTimer); dkTimer = setTimeout(function () { if (!dkReady && dockOn) dockFail(); }, 20000); }
	function dockFail() {
		clearTimeout(dkTimer); dockStill(false); dkFailed = true; dkReady = false; dockDrop(); dockMenuToggle(null, false);
		if (dockOn) { dockOn = false; if (dkStage) dkStage.hidden = true; dockInert(false); window.architraveDocked = false; if (win) win.classList.remove('is-docked'); if (navReload(open)) return; if (open) { place(); render(); } }
	}
	/* THE PREVIEW'S OWN PRESSES: picking as on the page, the window's keys, and no way off the page */
	function dockWire(d) {
		var w = d.defaultView;
		wirePicks(d);
		w.addEventListener('pointerdown', function () { dockMenuToggle(null, false); }, true); /* a press on the page puts the View menu away */
		w.addEventListener('click', function (e) {
			if (e.defaultPrevented) return;
			if (e.target.closest && e.target.closest('[data-reading-panel-open], .architrave-panel-opener')) { e.preventDefault(); e.stopPropagation(); return; } /* the window is beside it */
			var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
			var to = null; try { to = new URL(a.href, d.baseURI); } catch (x) { /* not an address */ }
			if (!to || (to.origin === w.location.origin && to.pathname === w.location.pathname && to.search === w.location.search && to.hash)) return; /* a jump within the page stays a jump */
			e.preventDefault();
		}, true);
		w.addEventListener('submit', function (e) { e.preventDefault(); }, true);
		['keydown', 'keyup'].forEach(function (type) {
			w.addEventListener(type, function (e) {
				if (typingNow(d) && e.key !== 'Escape' && type !== 'keyup') return;
				/* A LETTER ON A CONTROL IN THE PREVIEW IS NOT A SHORTCUT (2026-12-11, the audit C2): P, M and ? are the window's while the
				   focus rests on the page itself; on a link or a button of the page, reached by keyboard or by voice, they stay the page's */
				if (type === 'keydown' && e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey && d.activeElement && d.activeElement !== d.body && d.activeElement !== d.documentElement) return; /* a key let go always reaches the window: M held, then a field clicked, still ends Compare (review 16 #2) */
				if (e.key === 'Escape' && d.querySelector('.sidebar-nav .quire-nav-section[data-open], .rail-more-trigger[aria-expanded="true"]')) return; /* a menu open in the preview shuts first (Codex) */
				var x = new KeyboardEvent(type, { key: e.key, code: e.code, altKey: e.altKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, repeat: e.repeat, bubbles: true, cancelable: true });
				document.dispatchEvent(x);
				if (x.defaultPrevented || (type === 'keydown' && e.key === 'Escape' && open)) { e.preventDefault(); e.stopImmediatePropagation(); }
			}, true);
		});
		w.addEventListener('blur', compareOff);
	}
	/* THE MENU MOVES AT ONCE (2026-12-15, Manuel: "it has to wait like to load quite a while"): every place of the navigation is its
	   own page (its stylesheet and its scripts decide at load), so on Layout the other places are loaded behind the preview, one
	   after the other, hidden and out of reach; a pick shows the page that is ready. They go when Layout is left or the
	   preview is closed. A place picked before its page is there shows as soon as it is (Codex and I both, over moving one
	   page's menu about while its scripts run). */
	function navPos() { var o = navOffer(); return navTry() || (o ? o.value : ''); }
	function dockHear(f) {
		f.addEventListener('load', function () {
			if (!f.getAttribute('src')) return; /* the empty frame's first load */
			btnTell(f); /* a page that loaded after a button change hears the button as it stands (Codex) */
			if (f === dkFrame) { dockLoaded(); dockSpares(); return; }
			var d = null; try { d = f.contentDocument; } catch (e) { /* not ours */ }
			if (!d || !d.documentElement || !d.documentElement.hasAttribute('data-ldp-dock-frame')) { navBad[f._pos] = 1; dockDrop(f); dockSpares(); return; }
			clearTimeout(f._limit); f._there = true; dockSpares();
		});
	}
	function dockSpare(pos) {
		var u = new URL(dockSrc()), f = document.createElement('iframe');
		u.searchParams.set('nav', pos); f._pos = placeKey(pos); f._src = u.toString(); f.title = t('Preview of this page');
		f.inert = true; f.style.visibility = 'hidden'; dkFrames.push(f); dockHear(f); f.setAttribute('src', f._src);
		f._limit = setTimeout(function () { if (f._there || f === dkFrame || dkFrames.indexOf(f) < 0) return; navBad[f._pos] = 1; dockDrop(f); dockSpares(); }, 20000); /* one that never answers does not hold up the rest; pressed, it is asked again */
		dkBox.appendChild(f); dockLayout(); return f;
	}
	/* the next place not there yet, one at a time, while Layout stands open */
	function dockSpares() {
		if (!dockOn || !dkReady || !open || current().id !== SITE_LAYOUT) return;
		var sp = placeRest(); dkFrames.filter(function (f) { return f !== dkFrame && f._pos.slice(f._pos.indexOf('|') + 1) !== sp; }).forEach(dockDrop); /* the search moved: the places kept for the old one go (Codex) */
		if (dkFrames.some(function (f) { return f !== dkFrame && !f._there; })) return;
		var next = navOffer().choices.filter(function (c) { return !navBad[placeKey(c.id)] && !dkFrames.some(function (f) { return f._pos === placeKey(c.id); }); })[0]; /* the other places of the navigation, with the search where it stands now */
		if (next) dockSpare(next.id);
	}
	function dockDrop(one) {
		dkFrames = dkFrames.filter(function (f) { if (f === dkFrame || (one && f !== one)) return true; clearTimeout(f._limit); f.remove(); return false; });
	}
	function dockAsk() {
		if (!dockOn || !dkFrame) return;
		var pos = navPos(), key = navKey(); if (dkFrame._pos === key) return;
		var f = dkFrames.filter(function (x) { return x._pos === key; })[0] || dockSpare(pos), old = dkFrame;
		dkAnchor = dkAnchor || (dkReady ? dockAnchorOf(old.contentDocument) : null); /* pressed again before the last place was put back: that place still counts */
		marksHide(); aimShow(null); aimEl = null; dkTurn++;
		old._there = dkReady; old.inert = true; old.style.visibility = 'hidden';
		dkFrame = f; dkSrc = f._src || dkSrc; f.inert = false; f.style.visibility = '';
		if (!f._there) { dkReady = false; dkStage.classList.remove('is-ready'); dockArm(); return; } /* its load goes on from here (dockLoaded) */
		clearTimeout(dkTimer);
		if (f._wrote) { dkWrote = f._wrote; dockShown(f.contentDocument); } else dockLoaded();
	}
	function dockOpen() {
		if (!dockWanted()) return false;
		if (!dockFit()) return false;
		dockBuild();
		dkAnchor = dockAnchorOf(document);
		dockOn = true; window.architraveDocked = true;
		win.classList.add('is-docked'); dkStage.hidden = false; dockInert(true);
		var src = dockSrc();
		if (src !== dkSrc) {
			dockDrop(); dkSrc = src; dkReady = false; dkStage.classList.remove('is-ready');
			dkFrame._pos = navKey(); dkFrame._src = src; dkFrame.setAttribute('src', src);
			dockArm();
		} else if (dkReady) {
			var d = pageDoc(); dockMirror();
			requestAnimationFrame(function () { if (dockOn) { dockAnchorTo(d, dkAnchor); dkAnchor = null; } });
		} else dockArm(); /* the same address, still not answered (its timer ran out while the dock was shut): the limit starts again (review 11 #3) */
		dockLayout();
		return true;
	}
	function dockClose(stay) {
		if (!dockOn) return;
		var a = dkReady ? dockAnchorOf(pageDoc()) : null;
		marksHide(); aimShow(null); if (svEnd) svEnd(); dockStill(false);
		dkLine = 0; dkLineSig = ''; dkLineOn = false;
		dockDrop(); dockOn = false; window.architraveDocked = false; dockMenuToggle(null, false); /* the View menu stands outside the window: it goes with the view */
		if (win) win.classList.remove('is-docked');
		if (dkStage) dkStage.hidden = true;
		dockInert(false);
		if (navReload(open && stay !== false)) return; /* the page in sight again, with the navigation where it was saved */
		dockAnchorTo(document, a);
	}
	/* ONE PRESS, ONE KEY: the real page at 100% with the window floating, or the preview beside the docked window */
	function dockToggle() {
		if (!open || !dockAble()) return;
		if (dockOn) { prefs.dock = false; prefs.x = prefs.y = null; savePrefs(); dockClose(); } /* at 100% the card lands at the right edge again, wherever it was dragged before */
		else { prefs.dock = true; savePrefs(); if (!dockOpen()) { done(t('The window is too small for the preview')); } }
		place(); render('[data-act="dock"]');
	}
	/* A COLOUR HELD, THE PREVIEW FOLLOWS WITHOUT FADES (2026-12-16): each step of a drag began a new fade on every word and line,
	   which the page then worked out a second time. And what is out of sight (the closed menus, the rows and paragraphs beyond the
	   edges) sleeps until the colour is let go: a colour changes no size, so nothing moves meanwhile. The sliders change sizes and
	   keep the whole page awake. */
	var dkStill = null;
	function dockWake(q) { q.zz.forEach(function (x) { x.el.style.contentVisibility = x.cv; x.el.style.containIntrinsicSize = x.cs; if (!x.el.getAttribute('style')) x.el.removeAttribute('style'); }); q.zz = []; }
	function dockStill(on) {
		if (dkStill) { dkStill.css.remove(); dkStill.off(); dkStill = null; }
		if (on && dockOn && dkReady) {
			var d = pageDoc(), w = d.defaultView, H = w.innerHeight, zz = [];
			(function walk(p) {
				[].forEach.call(p.children, function (el) {
					if (!el.style || !el.firstElementChild || /^(svg|SCRIPT|STYLE|LINK|TEMPLATE|TABLE|TBODY|THEAD|TR|DETAILS)$/.test(el.tagName)) return;
					var r = el.getBoundingClientRect(); if (!r.width || !r.height) { walk(el); return; }
					var c = w.getComputedStyle(el);
					if (!/^inline($| )|^contents$/.test(c.display) && (c.visibility === 'hidden' ? !/^(static|relative|sticky)$/.test(c.position) : r.top > H + 40 || r.bottom < -40)) {
						var n = function (k) { return parseFloat(c[k]) || 0; };
						zz.push({ el: el, cv: el.style.contentVisibility, cs: el.style.containIntrinsicSize, to: Math.max(0, r.width - n('paddingLeft') - n('paddingRight') - n('borderLeftWidth') - n('borderRightWidth')) + 'px ' + Math.max(0, r.height - n('paddingTop') - n('paddingBottom') - n('borderTopWidth') - n('borderBottomWidth')) + 'px' });
					} else walk(el);
				});
			}(d.body));
			zz.forEach(function (x) { x.el.style.containIntrinsicSize = x.to; x.el.style.contentVisibility = 'hidden'; });
			var css = d.createElement('style'); css.textContent = '*,*::before,*::after{transition:none!important}@media (prefers-reduced-motion:no-preference){:root[data-ground-crosses] *,:root[data-ground-crosses] *::before,:root[data-ground-crosses] *::after{transition:background-color 450ms ease-in-out!important}}'; /* the one fade a drag keeps: the ground crossing the paper (style.css) */ d.head.appendChild(css);
			dkStill = { css: css, zz: zz };
			/* the preview scrolled or sized while the colour is held: everything wakes, or the rows coming in would stand empty (Codex) */
			var mine = dkStill, wake = function () { ['wheel', 'scroll', 'resize', 'touchmove'].forEach(function (ty) { w.removeEventListener(ty, wake, true); }); dockWake(mine); };
			['wheel', 'scroll', 'resize', 'touchmove'].forEach(function (ty) { w.addEventListener(ty, wake, { capture: true, passive: true }); }); mine.off = wake;
		}
		if (dkIn && dkIn.takeRecords().length) dockSoon();
	}
	function dockHold(on) { dockStill(on && !!editing && editing !== 'door.own'); if (!on && win) dockLayout(); } /* SIDE BY SIDE NOTHING STEPS AWAY (2026-12-15, Manuel: "everything blends out" while a slider is held): the window never covers the page, so it stays whole; the preview's place is worked out again on release */

	/* <<< OWNER ONLY */


	/* ===== THE BUTTON BECOMES THE WINDOW, and flows back (2026-09-28, the lab's morph, ported from today's window) =====
	   Two shapes on one layer, blurred together and cut back to a hard edge: the button's own shape, and a drop
	   that leaves it, swells and becomes the window. The drop starts in the button's colour and turns into the
	   window's ground as they merge. Closing runs it backwards. Then, with the Aurora on, its band lights the
	   window's lower edge for a moment. */
	var morph = (function () {
		var layer = null, glow = null, live = false, timers = [], at = { x: 0, y: 0 }, K = 0.5, G = 4.4;
		function spring(zeta, n) { var w = 2 * Math.PI * 1.1, wd = w * Math.sqrt(1 - zeta * zeta), pts = [];
			for (var i = 0; i <= n; i++) { var s = i / n * 1.25; pts.push((1 - Math.exp(-zeta * w * s) * (Math.cos(wd * s) + zeta * w / wd * Math.sin(wd * s))).toFixed(4)); }
			pts[pts.length - 1] = '1'; return 'linear(' + pts.join(', ') + ')'; }
		var SNAPPY = spring(0.72, 60), EASE = 'cubic-bezier(.45,0,.25,1)';
		var GE = 0.5;
		function lit() { return !!door && door.getAttribute && door.getAttribute('data-aurora') === 'true' && door.getAttribute('data-docked') !== 'slot' && door.getAttribute('data-docked') !== 'menu'; } /* no light from a button resting in a menu (2026-12-08) */
		function band() { return 'linear-gradient(90deg, ' + (BANDS[door && door.getAttribute && door.getAttribute('data-band')] || BANDS.dusk)[1] + ')'; }
		function can() { return !phone() && !dockOn && !!Element.prototype.animate && !still() && !!door && !!door.getClientRects && door.getClientRects().length > 0 && !door.hasAttribute('data-docked') && !door.closest('.wp-block-navigation, nav'); }
		function make(colour) {
			if (!document.getElementById('ldpw-goo')) { var h = document.createElement('div'); h.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><filter id="ldpw-goo" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="11" result="b"/><feColorMatrix in="b" mode="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 30 -12" result="m"/><feFlood flood-color="#2c2c2e"/><feComposite in2="m" operator="in"/></filter></defs></svg>'; document.body.appendChild(h.firstChild); }
			var fl = document.querySelector('#ldpw-goo feFlood'); fl.setAttribute('flood-color', colour); fl.style.floodColor = colour; /* the last run's colour must not show for a frame */
			blurAt(11);
			if (!layer) { layer = document.createElement('div'); layer.className = 'ldpw-goo'; layer.setAttribute('aria-hidden', 'true'); layer.setAttribute('data-ldp-own', ''); layer.innerHTML = '<i></i><i></i>'; document.body.appendChild(layer); }
			stop([layer]); layer.hidden = false; return layer.children;
		}
		function fit(bb, p) { var pad = 80, l = Math.min(bb.left, p.left) - pad, tp = Math.min(bb.top, p.top) - pad - 100, r = Math.max(bb.right, p.right) + pad, btm = Math.max(bb.bottom, p.bottom) + pad + 100;
			at.x = l; at.y = tp; layer.style.left = l + 'px'; layer.style.top = tp + 'px'; layer.style.width = (r - l) * K + 'px'; layer.style.height = (btm - tp) * K + 'px'; layer.style.transform = 'scale(' + 1 / K + ')'; }
		function px(v) { return v * K + 'px'; }
		function boxOf(r) { return { left: px(r.left - at.x + G), top: px(r.top - at.y + G), width: px(r.width - 2 * G), height: px(r.height - 2 * G) }; }
		function frames(bb, p, radius) {
			var d0 = bb.height * 0.9, d1 = 170, rise = 92, cx = bb.left + bb.width / 2 - at.x, cy = bb.top + bb.height / 2 - at.y, dx = cx, dy = cy;
			var P = { left: p.left - at.x, right: p.right - at.x, top: p.top - at.y, bottom: p.bottom - at.y, width: p.width, height: p.height }, B = { top: bb.top - at.y, bottom: bb.bottom - at.y };
			if (P.bottom <= B.top + 1) dy = B.top - rise; else if (P.top >= B.bottom - 1) dy = B.bottom + rise; else dy = (P.top + P.bottom) / 2 > cy ? cy + rise : cy - rise;
			dx = Math.max(P.left + d1 / 2, Math.min(P.right - d1 / 2, dx));
			return { seed: { left: px(cx - d0 / 2), top: px(cy - d0 / 2), width: px(d0), height: px(d0), borderRadius: '50%' },
				drop: { left: px(dx - d1 / 2), top: px(dy - d1 / 2), width: px(d1), height: px(d1), borderRadius: '50%' },
				panel: { left: px(P.left + GE), top: px(P.top + GE), width: px(P.width - 2 * GE), height: px(P.height - 2 * GE), borderRadius: px(parseFloat(radius) || 0) } }; /* GE: the blur is eased by then, so the blob lands on the window's own edge */
		}
		/* THE BLUR EASES AS THE SHAPES BECOME ONE (2026-09-28): the goo is a blur cut back to an edge, and a blur rounds
		   every corner by itself, so the blob ended far rounder than the window (as if 40 px against its 26) and the
		   corner jumped when the window took over. Once the two shapes have merged the blur eases off, so the blob lands
		   on the window's own corner; closing runs it the other way. */
		function blurAt(v) { var g = document.querySelector('#ldpw-goo feGaussianBlur'); if (g) g.setAttribute('stdDeviation', v.toFixed(2)); }
		function tint(anim, from, to, a, c, opening) {
			var flood = document.querySelector('#ldpw-goo feFlood');
			(function step() {
				var k0 = anim.effect ? anim.effect.getComputedTiming().progress : null;
				if (k0 === null || anim.playState === 'finished' || anim.playState === 'idle') { flood.style.floodColor = to; blurAt(opening ? 1.5 : 11); return; }
				var k = Math.max(0, Math.min(1, (k0 - a) / (c - a))); flood.style.floodColor = 'color-mix(in oklab, ' + to + ' ' + Math.round(k * 100) + '%, ' + from + ')';
				var e = opening ? Math.max(0, Math.min(1, (k0 - 0.6) / 0.4)) : 1 - Math.max(0, Math.min(1, k0 / 0.45));
				blurAt(11 - 9.5 * e * e * (3 - 2 * e));
				requestAnimationFrame(step);
			})();
		}
		function stop(els) { els.forEach(function (el) { if (el) el.getAnimations().forEach(function (a) { if (!(window.CSSAnimation && a instanceof window.CSSAnimation)) a.cancel(); }); }); }
		function clear() { timers.forEach(clearTimeout); timers = []; }
		function see(c) { return c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c); }
		/* the button's face: it is painted as an image over a see-through colour, so its own colour is read, then the
		   background, and last the window's own ground (never a fixed dark grey, which showed on a light button) */
		function face(d) { var cs = getComputedStyle(d), f = cs.getPropertyValue('--opener-face').trim(); if (f && !/^var\(/.test(f)) return f; var c = cs.backgroundColor; return see(c) ? c : getComputedStyle(win).backgroundColor; }
		function solid(c) { var m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return c; var v = m[1].split(',').map(parseFloat); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + Math.max(v[3] == null || isNaN(v[3]) ? 1 : v[3], 0.94) + ')'; }
		function followGlow() { (function f() { if (!glow || glow.hidden || !win || win.hidden) return; var r = win.getBoundingClientRect(); glow.style.left = (r.left + 12) + 'px'; glow.style.width = Math.max(0, r.width - 24) + 'px'; glow.style.top = (r.bottom - 2) + 'px'; requestAnimationFrame(f); })(); }
		function makeGlow() { if (!glow) { glow = document.createElement('div'); glow.className = 'ldpw-glow'; glow.setAttribute('aria-hidden', 'true'); glow.setAttribute('data-ldp-own', ''); document.body.appendChild(glow); } glow.style.setProperty('--ldpw-band', band()); stop([glow]); glow.hidden = false; followGlow(); }
		function lightOn() {
			if (!lit()) return; win.style.setProperty('--ldpw-band', band()); win.classList.add('has-door-light'); makeGlow();
			glow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
			win.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out', pseudoElement: '::after' });
			timers.push(setTimeout(function () { if (!win || win.hidden) return; var fade = [{ opacity: 1 }, { opacity: 0 }], o = { duration: 900, easing: 'ease-in-out', fill: 'forwards' };
				var gone = glow.animate(fade, o); win.animate(fade, Object.assign({ pseudoElement: '::after' }, o));
				gone.finished.then(function () { glow.hidden = true; stop([glow]); win.classList.remove('has-door-light'); win.getAnimations().forEach(function (a) { if (a.effect && a.effect.pseudoElement) a.cancel(); }); }, function () {}); }, 1500));
		}
		function lightOff() { if (win) win.classList.remove('has-door-light'); if (glow) { glow.hidden = true; stop([glow]); } }
		function glass() { return !!win && win.hasAttribute('data-glass'); }
		function openIt() {
			var d = door; clear(); lightOff(); stop([d, win]); if (layer) { stop([].slice.call(layer.children)); layer.hidden = true; }
			d.style.visibility = ''; d.style.opacity = ''; live = true;
			win.style.transition = 'none'; win.style.opacity = '0';
			requestAnimationFrame(function () {
				if (!live || !open) { win.style.opacity = ''; return; }
				var bb = d.getBoundingClientRect(), p = win.getBoundingClientRect(), cs = getComputedStyle(win);
				var fill = solid(cs.backgroundColor), kids = make(fill); fit(bb, p); var f = frames(bb, p, cs.borderTopLeftRadius);
				Object.assign(kids[0].style, boxOf(bb), { borderRadius: px(parseFloat(getComputedStyle(d).borderTopLeftRadius) || 0), opacity: '' });
				var ms = 280, m = kids[1].animate([Object.assign({ easing: EASE }, f.seed), Object.assign({ offset: 0.3, easing: SNAPPY }, f.drop), f.panel], { duration: ms, easing: 'linear', fill: 'forwards' });
				tint(m, solid(face(d)), fill, 0.12, 0.55, true);
				/* THE BUTTON'S SHAPE GOES AS FAR AS THE WINDOW IS (2026-09-28): close by, the two merge like a drop and it may
				   stay to 75%; far off, it stood alone for most of the run while the window formed elsewhere. The gap between
				   the button and the window sets when it has gone (held to 75% and out at the end at 40 px or less, as it
				   always was; gone by 35% at 240 px or more) and, far off, it shrinks as it fades, drawn into the blob. */
				var gx = Math.max(0, p.left - bb.right, bb.left - p.right), gy = Math.max(0, p.top - bb.bottom, bb.top - p.bottom), gap = Math.sqrt(gx * gx + gy * gy);
				var far = Math.max(0, Math.min(1, (gap - 40) / 200)), gone = 1 - 0.65 * far, small = 'scale(' + (1 - 0.45 * far).toFixed(2) + ')'; /* close by exactly as before: held to 75%, out at the end */
				kids[0].animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1)', offset: gone - 0.25 }, { opacity: 0, transform: small, offset: gone }].concat(gone < 1 ? [{ opacity: 0, transform: small }] : []), { duration: ms, fill: 'forwards' });
				d.animate([{ opacity: 1 }, { opacity: 1, offset: 0.15 }, { opacity: 0, offset: 0.45 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
				m.finished.then(function () {
					if (!live || !open) return;
					d.style.visibility = 'hidden'; stop([d]);
					win.style.opacity = ''; win.style.boxShadow = 'none';
					var gl = glass(); if (gl) layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' });
					win.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' }).finished.then(function () {
						win.style.transition = 'box-shadow 220ms ease-out'; win.style.boxShadow = '';
						var fade = layer.animate([{ opacity: gl ? 0 : 1 }, { opacity: 0 }], { duration: gl ? 1 : 160, delay: gl ? 0 : 40, easing: 'ease-in', fill: 'forwards' });
						timers.push(setTimeout(function () { layer.hidden = true; stop([].slice.call(layer.children)); fade.cancel(); win.style.transition = ''; }, 300));
					}, function () {});
					lightOn();
				}, function () {});
			});
		}
		function closeIt(done) {
			var d = door; clear(); stop([d]); win.style.transition = '';
			if (!live || !layer || !d || !d.getClientRects().length) { live = false; if (d) { d.style.visibility = ''; d.style.opacity = ''; } lightOff(); done(); return; }
			var bb = d.getBoundingClientRect(), p = win.getBoundingClientRect(), cs = getComputedStyle(win);
			var kids = make(solid(cs.backgroundColor)); fit(bb, p); var f = frames(bb, p, cs.borderTopLeftRadius);
			Object.assign(kids[0].style, boxOf(bb), { borderRadius: px(parseFloat(getComputedStyle(d).borderTopLeftRadius) || 0) });
			Object.assign(kids[1].style, f.panel); lightOff(); win.style.boxShadow = 'none';
			kids[0].style.opacity = '0'; /* the button's shape waits unseen for its fade in: it flashed at full for the window's 90 ms fade, went out, then came back (2026-09-28) */
			d.style.visibility = ''; d.style.opacity = '0';
			win.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: 'forwards' }).finished.then(function () {
				done(); stop([win]); win.style.opacity = ''; win.style.boxShadow = '';
				var ms = 240, m = kids[1].animate([f.panel, Object.assign({ offset: 0.6 }, f.drop), f.seed], { duration: ms, easing: EASE, fill: 'forwards' });
				blurAt(1.5); tint(m, solid(cs.backgroundColor), solid(face(d)), 0.45, 0.9, false);
				kids[0].animate([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1 }], { duration: ms, fill: 'forwards' });
				d.style.opacity = ''; d.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: ms });
				m.finished.then(function () { layer.hidden = true; stop([].slice.call(layer.children)); live = false;
					if (lit()) d.animate([{ '--lit': 0 }, { '--lit': 1 }], { duration: 650, easing: 'ease-in-out' }); }, function () {});
			}, function () { done(); });
		}
		/* carried: the band and the glow come back while the window is dragged */
		function carried(on) {
			if (!win || !lit()) return; win.style.setProperty('--ldpw-band', band()); win.classList.toggle('is-lit-carried', on);
			if (on) { makeGlow(); glow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }); }
			else if (glow && !glow.hidden && !win.classList.contains('has-door-light')) { var g = glow, a = g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-in', fill: 'forwards' }); a.finished.then(function () { g.hidden = true; a.cancel(); }, function () {}); }
		}
		return { can: can, open: openIt, close: closeIt, carried: carried, live: function () { return live; }, lit: lit, band: band };
	}());
	/* THE WINDOW IS BUILT BEFORE IT IS ASKED FOR (2026-09-28): drawing its rows took 55-70 ms on a real site, so
	   the click waited that long and the blob lost its first frames. It is drawn, still hidden, when the pointer
	   comes to the button or the page is idle, and the click only starts the flow. A change to the style throws
	   the drawing away. */
	var primed = false, primeT = 0;
	/* BUILT AHEAD AGAIN AFTER A CHANGE (2026-10-02): a change on the page drops the copy built ahead (changed()), and
	   while the page loads its scripts change <html> many times, so in three loads of five on elmastudio.de the copy
	   made at the first idle moment was gone and the first press built the window itself (60 ms at a phone's speed).
	   Now it is built again once the page has been quiet for a second. */
	function primeSoon() { clearTimeout(primeT); primeT = setTimeout(function () { (window.requestIdleCallback || function (f) { return setTimeout(f, 50); })(function () { prime(); }, { timeout: 2000 }); }, 1000); }
	function prime() {
		if (open || primed || !host || leaving) return; /* not while the sheet is on its way out: closing gives the button the focus, and a focused button primes */
		ensureWin(); asking = false; phoneList = true; editing = null; menu = null; cmd = null;
		render(); primed = true;
		win.classList.add('is-primed'); win.hidden = false; place(); /* laid out already, but not seen, not reachable and not pressable */
	}
	function show(from) {
		door = from || door;
		ensureWin();
		showNow();
		/* the site's kept versions and where each style began, for Reset Style; asked for when the window opens, drawn again when they arrive */
		if (!RD() && !TRY() && St() && St().loadVersions) St().loadVersions().then(function () { if (open) render(); });
	}
	/* ON A PHONE THE SHEET IS PULLED BY ITS TOP (the lab's): half or full, a flick decides, pulled low it closes */
	var sheetH = 'half'; /* opens at half height so the page stays in view; a pull up or a tap on the head makes it tall */
	function sheetSize() { if (!win || !phone()) return; if ((RD() || phoneList) && sheetH !== 'full') { win.style.removeProperty('height'); return; } win.style.setProperty('height', (sheetH === 'half' ? 60 : 92) + 'dvh'); } /* the owner's list too is as tall as its rows, and a page opens at 60 (2026-12-21, with Codex) */ /* the readers' sheet is as tall as what it holds */
	/* ON A PHONE THE SHEET LEAVES DOWNWARD (2026-09-30: pulled down by its head and let go, "at one point it
	   completely disappears"). There is no button for it to flow back into on a phone, so every close simply took
	   it away in one frame: a sheet let go a third of the way up the screen was gone. It now travels the rest of
	   the way down and off the screen, from wherever it stands, for the pull, the ×, a tap on the page and Escape
	   alike. Not with less motion asked for. */
	var leaving = null;
	function sheetSlides() { return phone() && !!win.animate && !still(); }
	function sheetStay() { if (!leaving) return; var a = leaving; leaving = null; a.cancel(); win.style.removeProperty('pointer-events'); } /* opened again while it was on its way out */
	function sheetLeave() {
		win.style.pointerEvents = 'none'; /* nothing on it can be pressed on the way out */
		var a = leaving = win.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], { duration: 280, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' });
		function gone() { if (leaving !== a) return; leaving = null; win.style.removeProperty('pointer-events'); if (!open) { win.hidden = true; sheetSize(); zoomPage(); } a.cancel(); }
		a.finished.then(gone, gone);
	}
	function sheetPull(e) {
		if (!phone() || !e.target.closest || !e.target.closest('.ldpw-bar, .ldpw-shead, .ldpw-grab, .ldpw-rhead') || e.target.closest('button, input, a, label')) return;
		var y0 = e.clientY, t0 = performance.now(), h0 = win.offsetHeight, moved = false;
		try { win.setPointerCapture(e.pointerId); } catch (x) {}
		win.style.transition = 'none';
		function move(ev) { var dy = ev.clientY - y0; if (Math.abs(dy) > 4) moved = true; win.style.setProperty('height', Math.max(120, Math.min(window.innerHeight * .95, h0 - dy)) + 'px'); }
		function up(ev) {
			win.removeEventListener('pointermove', move); win.removeEventListener('pointerup', up); win.removeEventListener('pointercancel', up);
			var dy = ev.clientY - y0, v = dy / Math.max(1, performance.now() - t0), h = win.offsetHeight;
			win.style.transition = 'height .32s cubic-bezier(.2,.8,.2,1)';
			setTimeout(function () { win.style.removeProperty('transition'); }, 340);
			if (!moved) { sheetH = sheetH === 'half' ? 'full' : 'half'; return sheetSize(); } /* a tap on the head: the other height */
			if (v > 0.9 || h < window.innerHeight * .3) { sheetH = 'half'; win.style.removeProperty('transition'); return hide(); } /* a flick down or pulled low: it closes, from the height it was let go at (hide() gives the height back once it is gone) */
			sheetH = v < -0.6 ? 'full' : v > 0.4 ? 'half' : (h > window.innerHeight * .72 ? 'full' : 'half'); sheetSize();
		}
		win.addEventListener('pointermove', move); win.addEventListener('pointerup', up); win.addEventListener('pointercancel', up);
	}
	/* THE KNOB GOES WITH THE HAND (2026-12-22, Manuel): --f on the track is where the knob and the fill stand. While the hand moves it is
	   the hand's own place; the value still steps from stop to stop, and on letting go the knob settles on the one it reached. THE WHOLE
	   DRAG IS OURS, not the browser's: Safari lets go of its own slider as soon as the window answers the first step, so a drag there
	   moved one stop at the most. The input stays for the keys and screen readers. */
	var hand = null;
	function railOf(el) { var p = el && el.parentNode; return p && p.classList && (p.classList.contains('ldpw-rail') || p.classList.contains('ldpw-rw-rail')) ? p : null; }
	function railAt(el) { var r = railOf(el); if (r && !(hand && hand.el === el && hand.on)) r.style.setProperty('--f', String(+el.max ? +el.value / +el.max : 0)); }
	function railInput(t) { var r = t && t.closest && t.closest('.ldpw-rail, .ldpw-rw-rail'), el = r && r.querySelector('input[type="range"]'); return el && !el.disabled ? el : null; }
	/* A MOUSE TAKES IT AT ONCE; A FINGER once it moves sideways, or with a clean tap: up and down stays the sheet's own scrolling, and a
	   swipe that only starts on a slider changes nothing. */
	function handStart(e) {
		var el = railInput(e.target), rail = railOf(el); if (!rail || e.button || hand) return; /* a second finger does not take it over */
		var b = rail.getBoundingClientRect(), way = b.width - 24, at = b.left + 12 + way * (parseFloat(rail.style.getPropertyValue('--f')) || 0), on = Math.abs(e.clientX - at) <= 12, off = on ? e.clientX - at : 0; /* held where it was taken, never a leap to the pointer's middle */
		if (way <= 0) return;
		hand = { el: el, rail: rail, id: e.pointerId, key: el.getAttribute('data-f'), x: e.clientX, y: e.clientY, v: el.value, knob: on, go: false, on: false, to: function (x) { return Math.max(0, Math.min(1, (x - off - b.left - 12) / way)); } };
		if (e.pointerType !== 'touch') { handTake(); if (!on) handStep(e.clientX); } /* a press on the track goes to its nearest stop */
	}
	function handTake() {
		var h = hand; h.go = true; holding = true; dockHold(true);
		h.el.focus({ preventScroll: true });
		try { h.rail.setPointerCapture(h.id); } catch (x) { /* fine */ }
	}
	function handHere() { /* the window drawn anew on the way: the same slider's new input, or nothing to hold */
		var h = hand; if (h.el.isConnected) return true;
		var el = [].filter.call(win.querySelectorAll('input[type="range"][data-f="' + h.key + '"]'), function (x) { return x.getClientRects().length; })[0];
		if (!el || !railOf(el)) { hand = null; holding = false; dockHold(false); return false; }
		h.el = el; h.rail = railOf(el); try { h.rail.setPointerCapture(h.id); } catch (x) { /* fine */ } return true;
	}
	function handStep(x) {
		var h = hand, v = String(Math.round(h.to(x) * (+h.el.max || 0)));
		if (h.el.value !== v) { h.el.value = v; h.el.dispatchEvent(new Event('input', { bubbles: true })); }
	}
	function handMove(e) {
		if (!hand || e.pointerId !== hand.id || !handHere()) return;
		var dx = Math.abs(e.clientX - hand.x), dy = Math.abs(e.clientY - hand.y);
		if (!hand.go) { if (dy > 6 && dy >= dx) { hand = null; return; } if (dx < 6) return; handTake(); }
		if (!hand.on) { if (dx < 3) return; hand.on = true; }
		hand.rail.classList.add('is-held'); /* each time: a redraw on the way takes it off */
		hand.rail.style.setProperty('--f', String(hand.to(e.clientX)));
		handStep(e.clientX);
	}
	function handEnd(e) {
		if (!hand || (e && e.pointerId !== undefined && e.pointerId !== hand.id) || !handHere()) return;
		if (!hand.go) { if (!e || e.type !== 'pointerup') { hand = null; return; } handTake(); if (!hand.knob) handStep(e.clientX); }
		var h = hand; hand = null; h.rail.classList.remove('is-held'); railAt(h.el);
		if (h.el.value !== h.v) h.el.dispatchEvent(new Event('change', { bubbles: true }));
		else { holding = false; dockHold(false); if (open && dirty) render(); }
	}
	function handOwn(e) { if (railInput(e.target)) e.preventDefault(); } /* the press keeps the focus on the slider and selects nothing */
	document.addEventListener('pointermove', handMove, true);
	['pointerup', 'pointercancel'].forEach(function (ty) { document.addEventListener(ty, handEnd, true); });
	window.addEventListener('blur', function () { handEnd(); });
	document.addEventListener('mousedown', handOwn, true);
	function ensureWin() {
		if (!win) {
			win = document.createElement('div');
			win.id = 'ldp-window';
			win.setAttribute('role', 'dialog');
			win.setAttribute('aria-label', 'Vibetiles'); /* the dialog's own name, not the style's (the audit C8) */
			win.hidden = true;
			win.addEventListener('click', onClick);
			win.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest('.ldpw-tile[data-style], .ldpw-tile[data-rstyle]'); if (b) warmFaces(b.getAttribute('data-style') || b.getAttribute('data-rstyle'), true); }, { passive: true }); /* a tile touched: its faces start coming before the press ends (THE TILES' "Aa") */
			win.addEventListener('keydown', onKey);
			win.addEventListener('input', onInput);
			/* the readers' text size: the page follows the thumb, the window draws again when it is let go (a redraw while dragging would drop the thumb) */
			win.addEventListener('input', function (e) { var el = e.target; if (!RD() || !el.matches || !el.matches('[data-rrange]')) return; railAt(el); var r = host.reader, id = r.sizes()[+el.value]; if (id && id !== r.size()) { r.setSize(id); sound('tick'); } var n = r.sizeName ? r.sizeName(id) || '' : ''; n = t(n === 'Default' ? 'Normal' : n); el.setAttribute('aria-valuetext', n); var nm = win.querySelector('.ldpw-rw-sizename'); if (nm) nm.textContent = n; });
			win.addEventListener('change', function (e) { if (RD() && e.target.matches && e.target.matches('[data-rrange]')) render('[data-rrange]'); });
			if (window.ResizeObserver) { var fitW = 0; new ResizeObserver(function () { var w = win.clientWidth; if (w !== fitW) { fitW = w; rowFitSoon(); } }).observe(win); } /* a narrower window stacks what no longer fits */
			/* MEDIUM WHERE THE THUMB WAITS (the theme's own corners stand on Medium): a press that leaves the thumb there picks Medium,
			   which no input would report (2026-12-21) */
			win.addEventListener('click', function (e) { var r = e.target; if (!r.matches || !r.matches('input[data-stop="radius"]') || !STOP.radius || !STOP.radius.theme || r.disabled) return; var m = STOP.radius.stops.map(function (x) { return x.id; }).indexOf('medium'); if (+r.value === m) STOP.radius.set('medium'); });
			win.addEventListener('change', onChange);
			win.addEventListener('copy', function (e) { if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-hex')) flashCopied(); });
			win.addEventListener('contextmenu', function (e) { var tl = e.target.closest && e.target.closest('[data-style]'); if (!tl) return; e.preventDefault(); menu = 'tile:' + tl.getAttribute('data-style'); render('.ldpw-menu button:not([disabled])'); });
			win.addEventListener('pointerdown', sortDown); /* the lab's sorting, for the style tiles and the Readers rows alike */
			win.addEventListener('click', function (e) { if (justSorted) { e.stopPropagation(); e.preventDefault(); } }, true);
			/* MOVE AND SIZE (the lab's): the bar carries the window, an edge or corner sizes it; a double-click
			   on the bar puts the place back, on an edge the size. Kept in this browser, for this person only. */
			var carry = null, lastDown = { t: 0, what: '' };
			win.addEventListener('pointerdown', function (e) {
				if (phone() || dockOn || RD() || e.button !== 0 || !e.target.closest) return; /* the readers' window is not carried (it opens on its button); docked, the column stands where it stands */
				var what = e.target.classList.contains('ldpw-rz') ? 'rz' : (e.target.closest('.ldpw-bar, .ldpw-shead') && !e.target.closest('button, input, a, .ldpw-tip')) ? 'bar' : '';
				if (!what) return;
				var now = Date.now(), dbl = lastDown.what === what && !lastDown.moved && now - lastDown.t < 400 && Math.abs(e.clientX - lastDown.x) < 5 && Math.abs(e.clientY - lastDown.y) < 5;
				lastDown = { t: now, what: what, x: e.clientX, y: e.clientY, moved: false };
				if (dbl) { if (what === 'rz') { prefs.pageW = null; prefs.h = null; } else { prefs.x = null; prefs.y = null; } savePrefs(); place(); lastDown = { t: 0, what: '' }; return; }
				var r = win.getBoundingClientRect();
				carry = what === 'rz' ? { kind: 'rz', dir: e.target.getAttribute('data-dir'), x0: e.clientX, y0: e.clientY, r0: r } : { kind: 'move', dx: e.clientX - r.left, dy: e.clientY - r.top };
				e.preventDefault(); win.setPointerCapture(e.pointerId); win.classList.add('is-carried'); if (carry.kind === 'move') morph.carried(true);
			});
			win.addEventListener('pointermove', function (e) {
				if (!carry) return;
				if (Math.abs(e.clientX - lastDown.x) > 3 || Math.abs(e.clientY - lastDown.y) > 3) lastDown.moved = true;
				if (carry.kind === 'move') { prefs.x = Math.round(e.clientX - carry.dx); prefs.y = Math.round(e.clientY - carry.dy); place(); return; }
				var d = carry.dir, r0 = carry.r0, dx = e.clientX - carry.x0, dy = e.clientY - carry.y0, bar = document.getElementById('wpadminbar');
				var roof = 8 + (bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0), sideW = noSide() || RD() ? 0 : Math.max(150, Math.min(260, +prefs.sideW || 200));
				var w = r0.width, h = r0.height, left = r0.left, top = r0.top;
				if (d.indexOf('e') > -1) w = r0.width + dx;
				if (d.indexOf('w') > -1) w = r0.width - dx;
				if (d.indexOf('s') > -1) h = r0.height + dy;
				if (d.indexOf('n') > -1) h = r0.height - dy;
				w = Math.max(sideW + (STEP1 ? 440 : 400), Math.min(window.innerWidth - 16, w)); h = Math.max(320, Math.min(window.innerHeight - roof - 8, h));
				if (d.indexOf('w') > -1) left = r0.right - w;
				if (d.indexOf('n') > -1) { top = Math.max(roof, r0.bottom - h); h = r0.bottom - top; }
				prefs.pageW = Math.round(w - sideW); prefs.h = Math.round(h); prefs.x = Math.round(left); prefs.y = Math.round(top); place();
			});
			var drop = function () { if (!carry) return; if (carry.kind === 'move') morph.carried(false); carry = null; win.classList.remove('is-carried'); savePrefs(); };
			win.addEventListener('pointerup', drop); win.addEventListener('pointercancel', drop); win.addEventListener('lostpointercapture', drop); /* a capture taken away ends the carry too (#18) */
			win.addEventListener('pointerdown', function (e) {
				if (!e.target.hasAttribute || !e.target.hasAttribute('data-grip')) return;
				/* THE LINE STAYS UNDER THE POINTER, as Finder's (the lab's): the page slides over the sidebar and the
				   window's edges do not move; past the sidebar's smallest width the sidebar hides */
				e.preventDefault(); var left = win.getBoundingClientRect().left, total = win.getBoundingClientRect().width, g = e.target, gone = false; g.setPointerCapture(e.pointerId); g.classList.add('is-on'); win.classList.add('is-siding'); /* the lab's: the line blue and the resize cursor while it is held */
				var mv = function (ev) {
					if (gone) return;
					var want = ev.clientX - left;
					if (want < 110) { gone = true; up(); prefs.pageW = Math.round(total - (+prefs.sideW || 200)); sideToggle(); return; }
					prefs.sideW = Math.max(150, Math.min(260, total - 400, Math.round(want))); prefs.pageW = Math.round(total - prefs.sideW);
					win.style.setProperty('--ldpw-sidew', prefs.sideW + 'px'); place();
				};
				var up = function () { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); g.removeEventListener('lostpointercapture', up); g.classList.remove('is-on'); win.classList.remove('is-siding'); savePrefs(); };
				g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up); g.addEventListener('lostpointercapture', up); /* (#18) */
			});
			win.addEventListener('dblclick', function (e) {
				if (e.target.hasAttribute && e.target.hasAttribute('data-grip')) { var tw = win.getBoundingClientRect().width; prefs.sideW = 200; prefs.pageW = Math.max(400, Math.round(tw - 200)); savePrefs(); place(); return; } /* the sidebar back to its width; the window keeps its own */
				/* A SLIDER PUT BACK (the prototype's): a double-click sets it to its marked stop, where it rests */
				var ri = e.target.matches && e.target.matches('input[type="range"]') ? e.target : railInput(e.target); if (ri) toRest(ri); /* the name took a double-click too, unseen: the value beside it goes back now (2026-12-16) */
			});
			win.addEventListener('pointerdown', sheetPull);
			/* MARKS: a row that points at the page outlines its parts there while it is hovered */
			win.addEventListener('pointerover', function (e) { var r = e.target.closest && e.target.closest('.ldpw-r[data-mark]'); if (r) marksShow(r.getAttribute('data-mark')); else marksHide(); });
			win.addEventListener('pointerleave', marksHide);
			ownerPointers();
			win.addEventListener('pointerdown', function (e) { if (e.target.matches && e.target.matches('input[type="range"]')) { holding = true; dockHold(true); } else handStart(e); });
			win.addEventListener('focusout', function () { setTimeout(function () { if (open && dirty && !holding) render(); }, 0); });
			document.body.appendChild(win);
			if (St() && St().watch) St().watch(changed);
		}
	}
	/* ONE LAP OF LIGHT (2026-09-28, the lab's): the Aurora's band runs once round the window's edge after it opens,
	   from the foot, a bright head and a long fading tail, its glow travelling outside the edge (so the lap stands
	   over the window, 24 px wider each side: the window clips), 1.3 s. Once per page visit, only with the Aurora
	   on, never with reduced motion. */
	var lapped = false;
	function lap() {
		if (lapped || dockOn || !open || !win || win.hidden || !morph.lit() || still()) return;
		lapped = true;
		var r = win.getBoundingClientRect(), l = document.createElement('div');
		l.className = 'ldpw-lap'; l.setAttribute('aria-hidden', 'true'); l.setAttribute('data-ldp-own', '');
		Object.assign(l.style, { left: (r.left - 24) + 'px', top: (r.top - 24) + 'px', width: (r.width + 48) + 'px', height: (r.height + 48) + 'px' });
		l.style.setProperty('--r', getComputedStyle(win).borderTopLeftRadius); l.style.setProperty('--ldpw-band', morph.band());
		l.innerHTML = '<span><i></i></span><i></i>'; document.body.appendChild(l);
		var run = l.animate([{ '--ldpw-lap': '180deg', opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.78 }, { '--ldpw-lap': '560deg', opacity: 0 }], { duration: 1300, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' });
		run.finished.then(function () { l.remove(); }, function () { l.remove(); });
	}
	function showNow() {
		var ready = primed; primed = false; win.classList.remove('is-primed');
		if (!ready) { asking = false; phoneList = true; editing = null; menu = null; }
		open = true; sound('open');
		sheetStay(); win.hidden = false; zoomPage();
		if (!RD() && dockWanted()) dockOpen(); /* THE DOCK: the column and the preview beside it, before the first drawing */
		/* THE READERS' WINDOW TAKES THE FOCUS TOO (review 11 #2, as the theme's Aa window): the chosen Appearance on a desk,
		   the sheet's title on a phone */
		var firstF = RD() ? (phone() ? '#ldpw-title' : '.ldpw-rw-look.is-on') : ['.ldpw-nav.is-on', '.ldpw-nav']; /* a tab one can see (review 14 #2): the hidden sidebar's come first in the page */
		if (ready) { var f0 = focusSeen(firstF); if (f0) f0.focus({ preventScroll: true, focusVisible: false }); } /* no ring where nobody used a key (0.29.0) */ else render(firstF);
		readerModal();
		place();
		var morphs = morph.can(); if (morphs) morph.open(); /* the button becomes the window */
		setTimeout(lap, morphs ? 420 : 160); /* once the window stands */
		setTimeout(function () { (window.requestIdleCallback || function (f) { return setTimeout(f, 50); })(warmShown, { timeout: 1000 }); }, morphs ? 420 : 160); /* the styles' whole faces, once the window stands (THE TILES' "Aa") */
		if (door && door.setAttribute) door.setAttribute('aria-expanded', 'true');
	}
	/* THE READERS' SHEET IS MODAL ON A PHONE (review 11 #2, as tiny-panel.js syncModal): the page behind it is inert and
	   Tab stays inside (onKey); on a desk it is a menu, and the page stays as it is */
	var rdInert = [];
	function readerModal() {
		var on = !!(win && open && RD() && phone());
		if (win) { if (RD()) win.setAttribute('aria-modal', String(on)); }
		if (on === !!rdInert.length) return;
		rdInert.forEach(function (el) { el.inert = false; }); rdInert = [];
		if (!on) return;
		[].forEach.call(document.body.children, function (el) {
			if (el === win || el.inert || /^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(el.tagName) || /^(ldp|wpadminbar)/.test(el.id || '') || el.classList.contains('ldpw-goo') || el.classList.contains('ldpw-glow')) return;
			el.inert = true; rdInert.push(el);
		});
	}
	window.addEventListener('resize', function () { readerModal(); });
	var aaSet = false; /* the readers' window set Architrave's data-aa-open (place()) */
	function hide(keepFocus) {
		marksHide(); readerLink = ''; /* a link shown to copy by hand goes with the window (2026-12-19) */
		if (aaSet) { aaSet = false; document.body.removeAttribute('data-aa-open'); }
		if (!win || !open) return;
		if (phone()) { showVersions = false; showChanges = false; } verFromList = false; /* a phone opens again on its list: no page left standing under it (2026-12-22, Codex) */
		dockClose(false); /* the page comes back where the preview stood */
		open = false; readerModal(); open = true; /* the page behind the readers' sheet is free again before the focus goes back to the door */
		var lp = document.querySelector('body > .ldpw-lap'); if (lp) lp.remove();
		sound('close');
		open = false; asking = false; menu = null; cmd = null; /* ⌘K closes with the window, or it floated over the next opening and kept the window from redrawing (2026-10-01, the panel audit) */
		if (St() && St().previewing()) { St().previewVersion(null); verSel = 'now'; }
		if (St() && !RD() && !TRY()) St().keepVersion(); /* closing is a moment to keep what stands */
		setTimeout(function () { (window.requestIdleCallback || function (f) { return setTimeout(f, 50); })(function () { prime(); }); }, 700); /* built again for the next time, once the flow back has run */
		if (morph.can() && morph.live()) morph.close(function () { if (!open) { win.hidden = true; zoomPage(); } }); else { if (door && door.style) { door.style.visibility = ''; door.style.opacity = ''; } if (sheetSlides()) sheetLeave(); else { win.hidden = true; sheetSize(); zoomPage(); } } /* and flows back into it; on a phone it leaves downward */
		if (door && door.setAttribute) { door.setAttribute('aria-expanded', 'false'); if (!keepFocus && door.focus) door.focus({ preventScroll: true }); }
		/* EVERY DOOR CLOSES, NOT ONLY THE ONE THAT OPENED (Manuel, 2026-10-07: Automatic switched on with the window open, the row's square stood pressed, a shade off its neighbour and deaf to the pointer, until the next opening). The square took the open state from the floating door when it became the button (panel-opener.js toSlot), and only the floating door was told the window had closed. */
		Array.prototype.forEach.call(document.querySelectorAll('[data-reading-panel-open][aria-expanded="true"]'), function (d) { d.setAttribute('aria-expanded', 'false'); });
	}
	/* A HOLD THAT ENDS WITHOUT A LET-GO (review 10 #5): a cancelled pointer, a lost capture, the window losing focus */
	['pointercancel', 'lostpointercapture'].forEach(function (ty) { document.addEventListener(ty, function (e) { if (holding && e.target && e.target.matches && e.target.matches('input[type="range"]')) { holding = false; dockHold(false); if (open) render(); } }, true); });
	window.addEventListener('blur', function () { if (typeof svEnd === 'function') svEnd(); if (holding) { holding = false; dockHold(false); if (open) render(); } });
	document.addEventListener('pointerup', function () { if (!holding) return; holding = false; dockHold(false); if (open && dirty) { settleUntil = Date.now() + 200; render(); } }); /* the knob shrinks back before the window is drawn again, as the lab's */

	/* >>> OWNER ONLY: the readers' build (panel-reader.js, tools/build-plugin.py) keeps only empty stand-ins for what is declared here */
	/* One step back, to the row that led here. */
	function goBack() {
		var to;
		if (editing) { to = ['.ldpw-scroll [data-edit="' + editing + '"]', '.ldpw-scroll [data-menu]', '[data-menu]']; editing = null; }
		else if (showChanges) { to = '[data-menu="barmore"]'; showChanges = false; }
		else if (showVersions) { to = verFromList ? '[data-act="plistver"]' : '[data-menu="barmore"]'; if (verFromList) phoneList = true; showVersions = false; verFromList = false; }
		else if (fontFor) { to = '[data-font="' + fontFor + '"]'; fontFor = null; fontq = ''; }
		else if (inArea()) { to = '[data-area="' + area + '"]'; area = null; }
		render(to);
		var fe = document.activeElement; if (fe && win.contains(fe) && fe.scrollIntoView) fe.scrollIntoView({ block: 'nearest' }); /* the row it goes back to stands in sight (review 13 #2) */
	}
	var ownTimer = 0, ownDraft = null;
	/* THE BUTTON'S OWN COLOUR (2026-12-21, Codex): shown at once on the button of the page and of the preview beside the window, with
	   its writing; saved when the hand rests. The kept settings are not touched before the site has them, so a refused save puts the
	   kept colour back and says so (it was written into them first, and a failure was swallowed). */
	function ownShow(hex, color) {
		[document].concat(dkFrames.map(function (f) { try { return f.contentDocument; } catch (e) { return null; } })).forEach(function (d) {
			if (d) Array.prototype.forEach.call(d.querySelectorAll('.architrave-panel-opener'), function (b) { b.style.setProperty('--opener-own', hex); b.style.setProperty('--opener-own-ink', doorInk(hex)); if (color) b.setAttribute('data-color', color); });
		});
	}
	function setHex(hex, fromSlider, keepHue) {
		if (!isHex(hex) || !editing) return;
		if (editing === 'door.own') {
			hex = hex.toLowerCase(); ownDraft = hex; ownShow(hex, 'own'); /* worn as Own at once, the first pick too (Codex) */
			clearTimeout(ownTimer); ownTimer = setTimeout(function () {
				var b = St().button() || {}, want = b.color === 'own' ? { own: hex } : { own: hex, color: 'own' }; /* the first colour turns the button to Own */
				St().setButton(want).then(function () { if (ownDraft === hex) ownDraft = null; if (open) render(); }, function () {
					if (ownDraft !== hex) return; /* a newer colour is on its way */
					ownDraft = null; var k = St().button() || {}; ownShow(isHex(k.own) ? k.own : hex, k.color); failed(); if (open) render(); /* the kept colour and mode back */
				});
			}, 350);
			paintEditor(hex, fromSlider, keepHue); return;
		}
		St().setColour(editKey(editing), hex.toLowerCase()); paintEditor(hex.toLowerCase(), fromSlider, keepHue);
	}
	/* THE OWNER'S KEYS AND FIELDS (Codex review 12 #1, #3, #4, #8): the Type page's tabs, the colour square, a typed number.
	   Each answers true when it took the event; a reader's copy answers nothing and the shared path goes on. */
	var numTimer = 0;
	function ownerKey(e) {
		var b = e.target; if (!b || !b.getAttribute) return false;
		if (b.getAttribute('role') === 'tab' && b.closest('.ldpw-rtabs') && /^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) {
			var tabs = [].slice.call(b.closest('.ldpw-rtabs').querySelectorAll('[role="tab"]:not([disabled])')), k = tabs.indexOf(b), n = tabs.length;
			if (!n) return true;
			var to = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (k + (e.key === 'ArrowLeft' ? n - 1 : 1)) % n;
			e.preventDefault(); tabs[to].click();
			requestAnimationFrame(function () { var on = win.querySelector('.ldpw-rtab.is-on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }); /* the chosen tab in sight on a narrow strip (review 13 #4) */
			return true;
		}
		if (b.hasAttribute('data-sv') && /^Arrow(Left|Right|Up|Down)$/.test(e.key)) {
			var kn = b.querySelector('i'), st = e.shiftKey ? 10 : 1, sat = kn ? parseFloat(kn.style.left) : 0, val = kn ? 100 - parseFloat(kn.style.top) : 100;
			if (e.key === 'ArrowLeft') sat -= st; else if (e.key === 'ArrowRight') sat += st; else if (e.key === 'ArrowUp') val += st; else val -= st;
			e.preventDefault(); svSet(+b.style.getPropertyValue('--h') || 0, sat, val); dirty = true; return true;
		}
		if (e.key === 'Enter' && b.hasAttribute('data-num')) { e.preventDefault(); clearTimeout(numTimer); numTyped(b, true); return true; }
		return false;
	}
	function ownerInput(el) {
		if (el.hasAttribute('data-num')) { clearTimeout(numTimer); numTimer = setTimeout(function () { if (el.isConnected && el.value.trim() !== '') numTyped(el, false); }, 600); return true; }
		if (el.hasAttribute('data-hsl')) {
			var kn = win.querySelector('[data-sv] i'), sat = kn ? parseFloat(kn.style.left) : NaN, val = kn ? 100 - parseFloat(kn.style.top) : NaN;
			var hx0 = win.querySelector('[data-hex]'), cur = hx0 && isHex(hx0.value.trim()) ? hsvFor(hx0.value.trim().toLowerCase()) : [0, 100, 100];
			svSet(+el.value, isNaN(sat) ? cur[1] : sat, isNaN(val) ? cur[2] : val); return true;
		}
		return false;
	}
	function ownerChange(el) { if (el.hasAttribute('data-num')) { clearTimeout(numTimer); numTyped(el, true); return true; } return false; }
	/* THE EDITOR'S FIELD: saturation across, brightness up; dragged, the colour follows at once, let go, the page is drawn */
	var svEnd = null; /* ends the drag of the colour square, however it ends: let go, cancelled, the capture lost, the picker or the dock closed (Codex, 2026-12-16) */
	function ownerPointers() {
		win.addEventListener('pointerdown', function (e) {
			var sv = e.target.closest && e.target.closest('[data-sv]'); if (!sv || !editing) return;
			if (svEnd) svEnd(); e.preventDefault(); holding = true; dockHold(true); sv.focus({ preventScroll: true }); try { sv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
			var at = function (ev) {
				var r = sv.getBoundingClientRect(), sx = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), sy = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height));
				svSet(+sv.style.getPropertyValue('--h') || 0, sx * 100, (1 - sy) * 100);
			};
			var ends = ['pointerup', 'pointercancel', 'lostpointercapture'], up = function () {
				if (svEnd !== up) return; svEnd = null;
				sv.removeEventListener('pointermove', at); ends.forEach(function (ty) { sv.removeEventListener(ty, up); document.removeEventListener(ty, up, true); });
				holding = false; dockHold(false); if (open) render();
			};
			svEnd = up; at(e); sv.addEventListener('pointermove', at); ends.forEach(function (ty) { sv.addEventListener(ty, up); document.addEventListener(ty, up, true); });
		});
	}
	/* <<< OWNER ONLY */
	function onClick(e) {
		var b0 = e.target.closest && e.target.closest('button');
		/* THE WHOLE ROW PRESSES ITS CHECK (2026-12-10, lab/vibetiles-pieces.html 1C): a press on an on/off row's words is a press on its square */
		if (!b0 && e.target.closest && !e.target.closest('a, input, label, select, textarea')) {
			var r0 = e.target.closest('.ldpw-r'), c0 = r0 && win.contains(r0) ? r0.querySelector(':scope > .ldpw-tog') : null;
			if (c0 && !c0.disabled) { e.stopPropagation(); c0.click(); return; }
		}
		var anim = !!(b0 && win.contains(b0) && !b0.disabled && open && (/^(switch|checkbox)$/.test(b0.getAttribute('role') || '') || b0.hasAttribute('data-seg')));
		try { pressed(e); } finally {
			if (anim && b0.isConnected && settleUntil > Date.now()) {
				if (/^(switch|checkbox)$/.test(b0.getAttribute('role') || '')) b0.setAttribute('aria-checked', b0.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
				else { var sg = b0.parentNode, all = [].slice.call(sg.querySelectorAll('[data-seg]')); sg.style.setProperty('--i', all.indexOf(b0)); all.forEach(function (x) { x.classList.toggle('is-on', x === b0); x.setAttribute('aria-checked', String(x === b0)); }); }
			} else if (anim) settleUntil = 0;
		}
	}
	function pressed(e) {
		/* A press inside is the window's own: kept from the page, where today's window
		   would read it as a press outside itself and close the page it was just asked to open. */
		e.stopPropagation();
		if (cmd && e.target.hasAttribute && e.target.hasAttribute('data-cmdveil')) { cmd = null; render(); return; }
		var rp = !e.target.closest('button') && e.target.closest('[data-press]'); if (rp) { var rb = rp.querySelector('button[data-act="' + rp.getAttribute('data-press') + '"]'); if (rb) { rb.click(); return; } } /* a row that does one thing answers anywhere on it (Codex) */
		var b = e.target.closest('button');
		if (menu && !(e.target.closest && e.target.closest('.ldpw-menu')) && (!b || !b.hasAttribute('data-pick')) && !(b && b.getAttribute('data-menu') === menu)) { menu = null; if (!b) { render(); return; } }
		if (editing && editInline() && !(e.target.closest && e.target.closest('.ldpw-cpop, [data-edit]'))) { editing = null; if (!b || b.disabled) { render(); return; } render(); }
		if (!b || !win.contains(b) || b.disabled) return;
		var s = St(), act = b.getAttribute('data-act'); pressAt = Date.now(); pressF = b.getAttribute('data-f') || '';
		if (RD()) { sound('tap'); if (act === 'close') hide(); else readerClick(b); return; }
		ownerPressed(e, b, s, act);
	}
	/* >>> OWNER ONLY: the readers' build (panel-reader.js, tools/build-plugin.py) keeps only empty stand-ins for what is declared here */
	/* THE OWNER'S PRESSES (Codex review 13 #1): every row, field and menu of the owner's window; a reader's press stops at readerClick */
	function ownerPressed(e, b, s, act) {
		farNote = false; /* the "comes back later" line lasts until the next press */
		if (/^(switch|checkbox)$/.test(b.getAttribute('role') || '')) sound(b.getAttribute('aria-checked') === 'true' ? 'off' : 'on'); else sound('tap');
		/* Undo and Publish act on the style as it stands, never on a version only looked at */
		if ((act === 'undo' || act === 'commit') && s && s.previewing()) { s.previewVersion(null); verSel = 'now'; }
		if (act === 'close') { hide(); return; }
		if (act === 'find') { openCmd(); return; }
		if (b.hasAttribute('data-fontget')) {
			var fid = b.getAttribute('data-fontget');
			if (fontGet[fid] === 'got') { delete fontGet[fid]; /* it is one of the site's fonts from here on, and stays among them (Codex) */ s.setType(fontFor, 'font', fid); render(); return; } /* Use: it becomes the font, as a press on its row does */
			fontGet[fid] = 'busy'; render('[data-f="fontget:' + fid + '"]');
			s.fonts.get(fid).then(function () { fontGet[fid] = 'got'; render('[data-f="fontget:' + fid + '"]'); }, function () { delete fontGet[fid]; done(t('Could not get the font. Try again.')); render(); });
			return;
		}
		if (act === 'fontprune') {
			asking = { title: t('Remove unused fonts?'), text: t('The downloaded fonts no style uses are removed. You can get them again from the library.'), go: t('Remove'), danger: true, back: '[data-act="fontprune"]', run: function () {
				var keep = []; roles().forEach(function (r) { var f = realFace((s.type(r.id) || {}).font); if (f) keep.push(f); });
				return s.fonts.prune(keep).then(function (j) { fontGet = {}; var n = (j.removed || []).length; done(n ? t('{n} fonts removed').replace('{n}', n) : t('Nothing to remove')); });
			} };
			render('[data-act="ask-go"]'); return;
		}
		if (b.hasAttribute('data-fold')) { var fg = b.getAttribute('data-fold'); prefs.fold = prefs.fold || {}; prefs.fold[fg] = !prefs.fold[fg]; savePrefs(); render('[data-fold="' + fg + '"]'); return; }
		if (act === 'sqclear') { sq = null; render('[data-sideq]'); return; }
		if (b.hasAttribute('data-sqhit')) { goTo(sqResults()[+b.getAttribute('data-sqhit')]); return; }
		if (act === 'share') { askShare(); return; }
		if (act === 'navsave') { navSave(); return; }
		if (act === 'settings' && !TRY()) { section = 'settings'; role = null; fontFor = null; area = null; editing = null; showChanges = false; showVersions = false; phoneList = false; render('.ldpw-nav.is-on'); return; }
		if (act === 'revertpage') { var sp = St(); pagePaths(current().id).forEach(function (pth) { sp.revertPath(pth); }); done(t('Reverted')); render('.ldpw-nav.is-on'); return; }
		if (b.hasAttribute('data-onpage')) { var first = onPage(b.getAttribute('data-onpage'))[0]; if (first) { marksHide(); first.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' }); if (first.animate && !still()) first.animate([{ outline: '2px solid ' + inkOf(first), outlineOffset: '3px' }, { outline: '2px solid transparent', outlineOffset: '3px' }], { duration: 900, delay: 300, easing: 'ease-out' }); } return; }
		if (act === 'asreader') { window.open(asReaderUrl(), '_blank'); return; }
		if (b.hasAttribute('data-plink')) {
			var pl = b.getAttribute('data-plink').split(':'), url = s.previewURL(pl[1]);
			if (pl[0] === 'copy') copyText(url, t('Link Copied'));
			if (pl[0] === 'open') window.open(url, '_blank', 'noopener');
			if (pl[0] === 'stop') s.stopPreview(pl[1]).then(function (l) { previewsHeld = l || []; done(t('Link stopped. It no longer works.')); render('[data-act="share"]'); }, failed);
			return;
		}
		if (act === 'side') { sideToggle(); return; }
		if (act === 'dock') { dockToggle(); return; }
		if (act === 'keys') { showKeys(); return; }
		if (act === 'plretry') { loadPreviews(); render(); return; }
		if (act === 'verretry') { verFail = false; loadVer(); render(); return; }
		if (act === 'tipoff') { prefs.seenAim = true; savePrefs(); render(['[data-act="aim"]', '[data-menu="barmore"]']); return; } /* the card has no aim button: ••• (review 15 #5) */
		if (b.hasAttribute('data-pref')) { var pk = b.getAttribute('data-pref'); if (pk === 'motion') { if (sysReduce()) return; prefs.motion = prefs.motion === 'reduced' ? 'full' : 'reduced'; } else { prefs[pk] = !prefs[pk]; if (pk === 'tips' && prefs.tips) prefs.seenAim = false; /* Tips on shows them again (Codex) */ } savePrefs(); render('[data-pref="' + pk + '"]'); return; }
		if (b.hasAttribute('data-band')) { var bd = b.getAttribute('data-band'); btnWrite(s.setButton('band', bd), '[data-band="' + bd + '"]'); return; }
		if (act === 'aim') { var chip = b.classList.contains('ldpw-aimon'); if (!prefs.seenAim) { prefs.seenAim = true; savePrefs(); render(); } aimSet(!aiming); if (chip) render('[data-menu="barmore"]'); return; } /* the chip goes: the focus to ••• (review 16 #6) */
		if (act === 'ask') { asking = true; render('x'); return; }
		if (act === 'cancel') { var back2 = asking && asking.back; asking = false; render(back2 || '[data-act="ask"]'); return; }
		if (act === 'ask-go') { askGo(); return; }
		if (act === 'commit') { commitPress(); return; }
		if (act === 'newstyle') { askSaveAs('', '[data-act="newstyle"]', t('New Style')); return; }
		if (act === 'offershow' || act === 'offerdefault') { offerAct(act); return; }
		if (act === 'list') { phoneList = true; editing = null; render(['.ldpw-plist [data-sec="' + section + '"]', '.ldpw-nav']); return; } /* back on the row it came from (2026-12-22) */
		if (act === 'plistver') { phoneList = false; sq = null; if (ownerOnly(section) || section === SITE_LAYOUT) section = DESIGN; /* Versions stands on a style's page, never on Window's, the Button's or the site's Layout (Codex) */ editing = null; role = null; fontFor = null; area = null; more = false; openVersions(); verFromList = true; render('[data-act="back"]'); return; }
		if (act === 'back') { goBack(); return; }
		if (act === 'revert-all') { askRevertAll(); render(); return; }
		if (act === 'more') { more = !more; render('[data-act="more"]'); return; }
		if (act === 'fxg') { var fg = b.getAttribute('data-g'); fxOpen[fg] = !fxOpen[fg]; render('[data-g="' + fg + '"]'); return; }
		if (act === 'undo') { s.undo(); render('[data-act="undo"]'); return; }
		if (act === 'copy') { s.makeCopy(); render(); return; }
		if (act === 'cauto') { if (editing && s.clearColour) s.clearColour(editKey(editing)); render('[data-edit="' + editing + '"]'); return; }
		if (act === 'pipette') { new window.EyeDropper().open().then(function (r) { setHex(r.sRGBHex.length === 7 ? r.sRGBHex : '#000000'); render(); }, function () {}); return; }
		if (act === 'goback') {
			var err = win.querySelector('.ldpw-err');
			win.querySelectorAll('.ldpw-sheet button').forEach(function (x) { x.disabled = true; });
			Promise.resolve(host.setChoice('current')).then(function () { hide(); }, function () {
				if (err) err.hidden = false;
				win.querySelectorAll('.ldpw-sheet button').forEach(function (x) { x.disabled = false; });
			});
			return;
		}
		if (act === 'current') { var id = b.getAttribute('data-sec'); hide(true); host.openCurrent(id); return; }
		if (b.hasAttribute('data-seg')) {
			var sg = b.getAttribute('data-seg'), v = b.getAttribute('data-v');
			if (sg === 'view') { s.setView(v); viewWant = v; setTimeout(function () { viewWant = null; if (open) render(); }, 600); } /* THE PAGE SAYS ITS NEW SIDE A MOMENT LATER (0.30.0): drawn at once from the press, then again from the page; it took a second press when the page looked the same (Auto to Light on a light Mac) */ else if (sg === 'custom') { /* no Preset or Custom since the seven colours (2026-10-03); kept for a page drawn before */ if (v === 'on') customView = s.current(); else { customView = null; if (s.custom()) s.setCustom(false); } }
			else if (sg === 'topbar') { if (window.architraveTopBar) window.architraveTopBar.set(v); render('[data-seg="topbar"][data-v="' + v + '"]'); return; }
			else if (sg === 'who') { btnWrite(s.setButton('who', v), '[data-seg="who"][data-v="' + v + '"]'); return; }
			else if (sg === 'bplace') { btnWrite(s.setButton('auto', v === 'menu'), '[data-seg="bplace"][data-v="' + v + '"]'); return; }
			else if (sg === 'bsize') { btnWrite(s.setButton('size', v), '[data-seg="bsize"][data-v="' + v + '"]'); return; }
			else if (sg === 'bcorners') { btnWrite(s.setButton('corners', v), '[data-seg="bcorners"][data-v="' + v + '"]'); return; }

			else if (sg === 'typefor') typeFor = v; /* a view, not a setting */
			else if (sg.indexOf('onoff:') === 0) { var ok = sg.slice(6), want = v === 'on'; if (ok === 'pictureFrame') { if (s.get('pictureFilter') === 'hidden') return; s.set(ok, want ? 'plain' : 'none'); } else s.set(ok, want); }
			else if (sg === 'align') s.setType(role, 'align', v);
			else if (sg === 'sitenav') navTake(v); /* the site's own: a look in the preview until Save */
			else if (sg === 'sitesearch') srchTake(v);
			else if (sg.indexOf('site:') === 0) siteTake(sg.slice(5), v); /* what stands on the site */
			render('[data-seg="' + sg + '"][data-v="' + v + '"]'); return;
		}
		if (b.hasAttribute('data-set')) {
			var k = b.getAttribute('data-set');
			if (k === 'buttonShape') s.set(k, s.get(k) === 'pill' ? 'match' : 'pill'); /* Pill buttons, a switch over the pick (2026-12-08) */
			else if (k === 'pictureFrame' && s.get('pictureFilter') === 'hidden') return;
			else if (k === 'pictureFrame') s.set(k, s.get(k) === 'none' ? 'plain' : 'none'); /* Frame, a switch over the pick (step one, 2026-12-11) */
			else s.set(k, !s.get(k));
			render(); return;
		}
		if (b.hasAttribute('data-menu')) { var mk = b.getAttribute('data-menu'); menu = menu === mk ? null : mk; render(menu ? (mk === 'secs' ? '[data-menuq]' : '.ldpw-menu [aria-checked="true"]') : null);
			/* AN OPEN MENU HOLDS THE FOCUS (2026-12-11, the audit A1): a menu without a ticked row left the focus on the page, 16 Tabs from its first row */
			if (menu) { var mm0 = win.querySelector('.ldpw-menu'); if (mm0 && !mm0.contains(document.activeElement)) { var first0 = mm0.querySelector('[data-menuq]') || mm0.querySelector('[aria-checked="true"]:not([disabled])') || mm0.querySelector('button:not([disabled])'); if (first0) first0.focus(); } }
			return; }
		if (b.hasAttribute('data-pick')) {
			var p = b.getAttribute('data-pick'), mk2 = p.slice(0, p.indexOf('|')), m2 = MENU[mk2], was = editing; menu = null;
			var to2 = m2 && m2.pick(p.slice(p.indexOf('|') + 1));
			if (menu === mk2) { render(typeof to2 === 'string' ? to2 : '.ldpw-menu [data-pick]:not([disabled]):not(.ldpw-mback)'); return; } /* a submenu (Copy Style ›): the keys go into it (2026-12-19, Codex) */
			render(editing && editing !== was ? '.ldpw-scroll [data-f="hex"]' : '[data-menu="' + mk2 + '"]'); return;
		}
		if (b.hasAttribute('data-look')) { var lk = b.getAttribute('data-look'), lv = b.getAttribute('data-v'); if (PAIR[lk]) setPair(lk, lv); else s.set(lk, lv); render('[data-look="' + lk + '"][data-v="' + lv + '"]'); return; }
		if (b.hasAttribute('data-hit')) { pickCmd(+b.getAttribute('data-hit')); return; }
		if (b.hasAttribute('data-ver')) { pickVersion(b.getAttribute('data-ver')); return; }
		if (b.hasAttribute('data-restore')) { restoreVersion(b.getAttribute('data-restore')); return; }
		if (b.hasAttribute('data-revert')) { /* the next row's Revert takes the keys, or the one before at the end (2026-12-19, Codex: it went to the first) */
			var rvAll = [].map.call(win.querySelectorAll('.ldpw-scroll [data-revert]'), function (x) { return x.getAttribute('data-revert'); }), rvAt = rvAll.indexOf(b.getAttribute('data-revert')), rvTo = rvAll[rvAt + 1] || rvAll[rvAt - 1];
			s.revertPath(b.getAttribute('data-revert')); render(rvTo ? ['.ldpw-scroll [data-revert="' + rvTo + '"]', '[data-act="back"]'] : '[data-act="back"]'); return; }
		if (b.hasAttribute('data-goto') && STEP1) {
			section = DESIGN; showChanges = false; showVersions = false; role = null; fontFor = null; area = null; farNote = false;
			var gp = (b.getAttribute('data-f') || '').slice(5), gs = /^colours\.(light|dark)\./.exec(gp);
			/* A COLOUR OF THE OTHER SIDE (review 16 #4): the preview goes to that side first, so its row edits that colour */
			if (gs && s.side() !== gs[1]) { s.setView(gs[1]); viewWant = gs[1]; render(); setTimeout(function () { viewWant = null; if (open) { render(); landNear(gp); } }, 600); return; }
			render(); landNear(gp); return;
		} /* step one: the nearest shown row (review 14 #1) */
		if (b.hasAttribute('data-goto')) { section = b.getAttribute('data-goto'); showChanges = false; showVersions = false; role = null; fontFor = null; area = null; render('.ldpw-nav.is-on'); return; }
		if (b.hasAttribute('data-bset')) { var bk = b.getAttribute('data-bset'); btnWrite(s.setButton(bk, b.getAttribute('aria-checked') !== 'true'), '[data-bset="' + bk + '"]'); return; }
		if (b.hasAttribute('data-spot')) {
			/* THE LAB'S: the little button flies to the place, the real one moves there, and the window follows it, all
			   at once; the site's copy is written behind it */
			var sp = b.getAttribute('data-spot'), md = win.querySelector('.ldpw-minidoor');
			if (md) md.setAttribute('data-at', sp);
			[].forEach.call(win.querySelectorAll('[data-spot]'), function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
			settleUntil = Date.now() + 380;
			prefs.x = null; prefs.y = null; savePrefs();
			var wr = s.setButton('place', sp);
			requestAnimationFrame(function () {
				var ease = 'cubic-bezier(.3, 1.2, .5, 1)';
				win.style.transition = still() ? 'none' : 'left .35s ' + ease + ', top .35s ' + ease + ', height .35s ' + ease; /* reduced motion: it stands there at once (Codex) */
				place(); setTimeout(function () { win.style.transition = ''; }, 400);
			});
			btnWrite(wr, '[data-spot="' + sp + '"]'); return;
		}
		if (b.hasAttribute('data-copyon')) { btnWrite(s.setReadersCopy(b.getAttribute('aria-checked') !== 'true'), '[data-copyon]'); return; }
		if (b.hasAttribute('data-style')) { s.choose(b.getAttribute('data-style')); render('[data-style="' + b.getAttribute('data-style') + '"]'); return; }
		if (b.hasAttribute('data-role')) { role = b.getAttribute('data-role'); render('[data-role="' + role + '"]'); return; }
		if (b.hasAttribute('data-area')) { area = b.getAttribute('data-area'); render(area === 'buttons' ? '[data-menu="buttonColour"]' : area === 'colour' ? '.ldpw-scroll :is([data-seg="view"][aria-checked="true"], [data-edit])' : area === 'shape' ? '[data-stop="space"]' : area === 'pictures' ? '.ldpw-scroll .ldpw-box :is([aria-checked="true"], input):not([disabled])' : '[data-seg="typefor"][aria-checked="true"]'); return; } /* the page's first control takes the focus (Codex) */
		if (b.hasAttribute('data-font')) { fontFor = b.getAttribute('data-font'); fontq = ''; render('.ldpw-scroll [aria-checked="true"]'); var fon = win.querySelector('.ldpw-scroll .ldpw-frow[aria-checked="true"]'); if (fon) fon.scrollIntoView({ block: 'nearest' }); var fsc = win.querySelector('.ldpw-scroll'); if (fon && fsc && fon.getBoundingClientRect().bottom > fsc.getBoundingClientRect().bottom - 48) fsc.scrollTop += 96; return; } /* the list keeps its order, so it opens where the chosen font is, clear of the fade */
		if (b.hasAttribute('data-face')) { s.setType(fontFor, 'font', b.getAttribute('data-face')); render(); return; }
		if (b.hasAttribute('data-rset')) { var d = b.getAttribute('data-rset'); s.setType(role, d, !s.type(role)[d]); render(); return; }
		if (b.hasAttribute('data-preset')) { s.choosePreset(b.getAttribute('data-preset')); render(); return; }
		if (b.hasAttribute('data-edit')) {
			var ek = b.getAttribute('data-edit'); editing = editing === ek ? null : ek;
			render(editing && !editInline() ? '[data-act="back"]' : '.ldpw-scroll [data-edit="' + ek + '"]');
			if (editing && editInline()) {
				var cp = win.querySelector('.ldpw-cpop'), hxf = cp && cp.querySelector('[data-hex]');
				if (cp && cp.scrollIntoView) cp.scrollIntoView({ block: 'nearest' }); /* the menu and its row in view, on a phone's half sheet too */
				if (hxf && !phone()) hxf.focus({ preventScroll: true });
			}
			return;
		}
		if (b.hasAttribute('data-hex-pick')) { setHex(b.getAttribute('data-hex-pick')); render(); return; }
		if (b.hasAttribute('data-hex-copy')) { var hx = win.querySelector('[data-hex]'), hv = hx ? hx.value.trim().toUpperCase() : ''; if (hv && hv[0] !== '#') hv = '#' + hv; if (hv && !isHex(hv)) { cnotePaint('', true); return; } /* never copies what is not a colour (review 16 #5) */ if (hv) copyText(hv, t('Copied')).then(function () { if (/Copied/.test(note || '')) flashCopied(); }); return; } /* the swatch copies its hex, # included (Manuel, 2026-10-07); Copied only when it was (review 13 #8) */
		if (b.hasAttribute('data-rest')) { if (b.getAttribute('aria-disabled') === 'true') return; var rk = b.getAttribute('data-rest'), rs = win.querySelector('input[data-stop="' + rk + '"], input[data-level="' + rk + '"]'); if (rs) rs.focus({ preventScroll: true }); toRest(rs); return; } /* the focus goes to the slider: the value goes quiet at its default and is no place to stand (2026-12-18, Codex) */
		var sec = b.getAttribute('data-sec');
		if (sec) {
			sq = null; section = sec; phoneList = false; editing = null; role = null; fontFor = null; area = null; more = false; showChanges = false; showVersions = false;
			try { sessionStorage.setItem(KEY, sec); } catch (x) { /* private window */ }
			render(phone() ? '[data-act="list"]' : '.ldpw-nav.is-on');
		}
	}
	/* a slider moved: its fill follows, and its field says the new value (a typed number while it is not being typed in) */
	function slid(el, count) {
		var f = count > 1 ? +el.value / (count - 1) : 0;
		el.style.setProperty('--p', f * 100 + '%');
		if (!hand || hand.el !== el || !hand.on) railAt(el);
	}
	function valOut(key, word) {
		var out = win.querySelector('[data-val="' + key + '"]'); if (!out) return;
		if (out.tagName === 'INPUT') { var x = numOf(word); if (x && out !== document.activeElement) out.value = String(x.n); }
		else {
			out.textContent = word; /* with its unit, as drawn (2026-12-20) */
			/* held, the value keeps saying the truth to the pointer and to a screen reader too (Codex) */
			var rg = win.querySelector('input[data-stop="' + key + '"], input[data-level="' + key + '"]'), df = rg && rg.parentNode.querySelector('i.is-def'), go = !!df && Math.round((parseFloat(df.style.getPropertyValue('--f')) || 0) * (+rg.max || 0)) !== +rg.value;
			out.classList.toggle('is-away', go); out.title = valTitle(word, go); if (rg) out.setAttribute('aria-label', rg.getAttribute('aria-label') + ': ' + out.title);
			if (go) { out.removeAttribute('aria-disabled'); out.removeAttribute('tabindex'); } else { out.setAttribute('aria-disabled', 'true'); out.setAttribute('tabindex', '-1'); }
		}
	}
	/* THE FILL MOVES WITH THE HAND (Manuel, 2026-12-20: "the filling should move with it while sliding"; Codex: paint starved).
	   A step's page work (the preview, the spacing pass) took about a tenth of a second and ran before the window could paint,
	   so on a quick drag the slider's fill caught up only on release. The window answers first: fill, word and value, painted;
	   the page follows right after that frame, and only the newest step of a drag is worked out. Release works out what is left. */
	var paintNext = null, paintRaf = 0, paintKey = '';
	function afterPaint(fn, key) {
		if (paintNext && paintKey !== key) paintFlush(); /* another slider's step is never dropped for this one (Codex) */
		paintNext = fn; paintKey = key; if (paintRaf) return;
		paintRaf = requestAnimationFrame(function () { setTimeout(function () { paintRaf = 0; paintFlush(); }, 0); });
	}
	function paintFlush() { var fn = paintNext; paintNext = null; if (fn) fn(); }
	function onInput(e) {
		var el = e.target, s = St(); pressAt = Date.now(); /* a slider is a press too: what it changes comes into view */
		if (el.hasAttribute && el.hasAttribute('data-menuq')) {
			var keepMenu = menu; if (!menuIndex) menuIndex = buildIndex(); menu = keepMenu;
			menuQ = el.value; render('[data-menuq]');
			var mq = win.querySelector('[data-menuq]'); if (mq) { var nq = mq.value.length; mq.setSelectionRange(nq, nq); }
			return;
		}
		if (el.hasAttribute && el.hasAttribute('data-sideq')) {
			if (!sq) sq = { q: '', index: buildIndex() };
			sq.q = el.value; render('[data-sideq]');
			var f = win.querySelector('[data-sideq]'); if (f) { var n = f.value.length; f.setSelectionRange(n, n); }
			return;
		}
		if (el.type === 'range' && !el.hasAttribute('data-rrange')) { var tk = el.getAttribute('data-stop') || el.getAttribute('data-level') || el.getAttribute('data-hsl') || ''; if (lastTick[tk] !== el.value) { lastTick[tk] = el.value; sound('tick'); } }
		if (el.hasAttribute('data-level')) {
			var key = el.getAttribute('data-level'), steps = (setting(key) || {}).steps || [], v = steps[+el.value], unit = el.getAttribute('data-unit') || '';
			if (v === undefined) return;
			slid(el, steps.length);
			el.setAttribute('aria-valuetext', v + unit);
			valOut(key, v + unit);
			afterPaint(function () { s.set(key, v); }, key);
			return;
		}
		if (el.hasAttribute('data-cmdq')) { cmd.q = el.value; cmd.sel = 0; paintCmd(); return; }
		if (el.hasAttribute('data-stop')) {
			var sk = el.getAttribute('data-stop'), st = STOP[sk], x = st && st.stops[+el.value];
			if (!x) return;
			slid(el, st.stops.length);
			el.setAttribute('aria-valuetext', x.label);
			valOut(sk, x.label);
			afterPaint(function () { st.set(x.id); }, sk);
			return;
		}
		if (el.hasAttribute('data-fontq')) { fontq = el.value; render(); var f = win.querySelector('[data-fontq]'); if (f) f.setSelectionRange(fontq.length, fontq.length); return; }
		if (ownerInput(el)) return;

		if (el.hasAttribute('data-hex')) { var h = el.value.trim(); if (h[0] !== '#') h = '#' + h; if (isHex(h)) setHex(h); else cnotePaint('', true); return; } /* said plainly while it is not one (the audit) */
		if (el.hasAttribute('data-hex-other')) { setHex(el.value); }
	}
	function onChange(e) {
		/* the button's name is sent when the field is left or Return is pressed, not per letter */
		if (ownerChange(e.target)) return;
		if (e.target.hasAttribute('data-blabel')) { btnWrite(St().setButton('label', e.target.value.trim().slice(0, 30))); return; }
		if (e.target.matches('input[type="range"], [data-hex-other]')) { paintFlush(); holding = false; dockHold(false); render(); }
	}
	/* <<< OWNER ONLY */
	function tabbable(root) { return [].slice.call(root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]')).filter(function (x) { return x.tabIndex >= 0 && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'; }); }
	function afterDoor() { var all = tabbable(document), i; for (i = 0; i < all.length; i++) { if (!win.contains(all[i]) && (door.compareDocumentPosition(all[i]) & 4) && !door.contains(all[i])) return all[i]; } return null; }
	/* and Tab on the button of an open readers' window goes into it, the next thing after the button (2026-12-11) */
	document.addEventListener('keydown', function (e) { if (e.key !== 'Tab' || e.shiftKey || !open || !RD() || phone() || !win || document.activeElement !== door) return; var g = tabbable(win); if (g.length) { e.preventDefault(); g[0].focus(); } });
	/* THE MAP'S ARROWS GO WHERE THEY POINT (2026-12-19, Codex): Right to the place on the right, Down to the one below; the
	   nearest in that direction, and none where the screen ends */
	var SPOT_AT = { 'top-left': [0, 0], 'top-right': [2, 0], left: [0, 1], right: [2, 1], 'bottom-left': [0, 2], 'bottom-center': [1, 2], 'bottom-right': [2, 2] };
	function spotTo(id, key) {
		var c = SPOT_AT[id], ax = /Left|Right/.test(key) ? 0 : 1, dir = /Right|Down/.test(key) ? 1 : -1, best = null, bd = 1e9;
		if (!c) return null;
		SPOTS.forEach(function (o) { var p = SPOT_AT[o], d = (p[ax] - c[ax]) * dir; if (d <= 0) return; var sc = d + Math.abs(p[1 - ax] - c[1 - ax]) * 10; /* the same row or column first */ if (sc < bd) { bd = sc; best = o; } });
		return best ? win.querySelector('[data-spot="' + best + '"]') : null;
	}
	function onKey(e) {
		/* THE MAP'S SEVEN PLACES ARE ONE STOP (2026-12-18, Codex): the arrows walk them, as any set of radios */
		var rga = e.target && e.target.getAttribute && (e.target.hasAttribute('data-spot') ? 'data-spot' : e.target.hasAttribute('data-band') ? 'data-band' : ''); /* and the Aurora's light colours */
		if (rga && /^Arrow(Left|Right|Up|Down)$/.test(e.key)) { var sp7 = [].slice.call(win.querySelectorAll('[' + rga + ']')), si = sp7.indexOf(e.target), nx = rga === 'data-spot' ? spotTo(e.target.getAttribute('data-spot'), e.key) : sp7[(si + (/Right|Down/.test(e.key) ? 1 : sp7.length - 1)) % sp7.length]; e.preventDefault(); if (nx) { var nv = nx.getAttribute(rga); nx.click(); setTimeout(function () { var nf = win.querySelector('[' + rga + '="' + nv + '"]'); if (nf) nf.focus({ preventScroll: true }); }, 0); } return; }
		/* A SHEET OR THE SEARCH KEEPS THE KEYS (2026-10-01, the panel audit): both say they are modal, but Tab walked out into the rows behind the veil, and Space there chose a style under "Delete?" */
		if (e.key === 'Tab') {
			var modal = win.querySelector('.ldpw-sheet, .ldpw-cmdk') || (RD() && phone() ? win : null); /* the readers' sheet on a phone is modal (review 11 #2) */
			if (modal) {
				var f = tabbable(modal); /* the stops Tab really lands on: a radio group's other buttons (tabindex -1) are not (2026-12-21, Codex) */
				if (!f.length) { e.preventDefault(); return; }
				var at = f.indexOf(document.activeElement);
				if (e.shiftKey && at <= 0) { e.preventDefault(); f[f.length - 1].focus(); return; }
				if (!e.shiftKey && (at === -1 || at === f.length - 1)) { e.preventDefault(); f[0].focus(); return; }
			}			/* THE READERS' WINDOW SITS IN THE TAB ORDER WHERE ITS BUTTON IS (2026-12-11, the audit's leftover): the window
			   is built at the end of the page, so Tab past its last row jumped to the top of the page and Shift+Tab from its
			   first row to the page's end. Now, as a menu opened from a button does: past the last row the focus goes on to
			   whatever follows the button, back from the first row it returns to the button. The window stays open. */
			else if (RD() && door && door.focus && document.contains(door)) {
				var g = tabbable(win), here = g.indexOf(document.activeElement);
				if (e.shiftKey && here === 0) { e.preventDefault(); door.focus(); return; }
				if (!e.shiftKey && here === g.length - 1) { var nx = afterDoor(); if (nx) { e.preventDefault(); nx.focus(); } return; }
			}
		}
		if (ownerKey(e)) return;
		/* the search: the arrows walk the results, Return opens one, Escape closes it */
		if (cmd) {
			if (/^Arrow(Down|Up)$/.test(e.key)) { e.preventDefault(); var n = cmdResults().length; if (n) { cmd.sel = (cmd.sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; paintCmd(); } return; }
			if (e.key === 'Enter') { e.preventDefault(); pickCmd(cmd.sel); return; }
			if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); escStep(); return; } /* the ladder's step: the focus goes back to ••• (review 15 #1) */
		}
		/* the segments move with the arrows, as a radio group does */
		var b = e.target;
		/* A RADIO GROUP AS A RADIO GROUP (review 11 #6) in the readers' window: all four arrows move and choose, wrapping
		   at the ends, Home and End go to the first and the last; Appearance and the Style rows alike */
		if (RD() && b.getAttribute && b.getAttribute('role') === 'radio' && /^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(e.key)) {
			var grp = b.closest('[role="radiogroup"]'), rs = grp ? [].slice.call(grp.querySelectorAll('[role="radio"]')) : [], k = rs.indexOf(b), n2 = rs.length;
			if (n2) {
				var to = e.key === 'Home' ? 0 : e.key === 'End' ? n2 - 1 : (k + (/Left|Up/.test(e.key) ? n2 - 1 : 1)) % n2;
				e.preventDefault(); if (rs[to] !== b) rs[to].click(); else rs[to].focus();
			}
			return;
		}
		if (b.hasAttribute && b.hasAttribute('data-fontq') && e.key === 'ArrowDown') { /* from the font search into its results (review 16 #1) */
			var fr = [].slice.call(win.querySelectorAll('.ldpw-scroll .ldpw-frow')).filter(function (x) { return x.getClientRects().length; });
			var to0 = fr.filter(function (x) { return x.getAttribute('aria-checked') === 'true'; })[0] || fr[0];
			if (to0) { e.preventDefault(); fr.forEach(function (x) { x.tabIndex = x === to0 ? 0 : -1; }); to0.focus(); to0.scrollIntoView({ block: 'nearest' }); }
			return;
		}
		/* THE STYLES AND THE FONT LIST AS ONE RADIO GROUP EACH (the audit): all four arrows move and choose, wrapping, Home and
		   End go to the ends; the Styles page's groups (shown, drafts) are one choice, so the arrows cross them */
		if (!RD() && b.matches && b.matches('.ldpw-tile[data-style], .ldpw-frow') && /^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(e.key)) {
			var kind = b.matches('.ldpw-frow') ? '.ldpw-scroll .ldpw-frow' : '.ldpw-scroll .ldpw-tile[data-style]';
			var rr = [].slice.call(win.querySelectorAll(kind)).filter(function (x) { return x.getClientRects().length; }), ka = rr.indexOf(b), nr = rr.length;
			if (nr) {
				var tr = e.key === 'Home' ? 0 : e.key === 'End' ? nr - 1 : (ka + (/Left|Up/.test(e.key) ? nr - 1 : 1)) % nr, fk = rr[tr].getAttribute('data-f');
				e.preventDefault(); if (rr[tr] !== b) rr[tr].click();
				var nb = win.querySelector('.ldpw-scroll [data-f="' + fk + '"]'); if (nb) { nb.focus(); nb.scrollIntoView({ block: 'nearest' }); }
			}
			return;
		}
		if (b.hasAttribute && b.hasAttribute('data-seg') && /^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(e.key)) { /* all four arrows, wrapping, as a radio group does (review 14 #4) */
			var all = [].slice.call(b.parentNode.querySelectorAll('[data-seg]')), m = all.length, j = all.indexOf(b), i = e.key === 'Home' ? 0 : e.key === 'End' ? m - 1 : (j + (/Left|Up/.test(e.key) ? m - 1 : 1)) % m;
			if (all[i]) { e.preventDefault(); if (all[i] !== b) all[i].click(); }
			return;
		}
		/* A MENU AS A MENU (the audit A1): the arrows walk its rows, wrapping; Home and End go to the ends; Tab closes it and goes back to its button */
		var mnu = b.closest && b.closest('.ldpw-menu');
		if (mnu && menu && (/^Arrow(Down|Up)$/.test(e.key) || (/^(Home|End)$/.test(e.key) && b.tagName !== 'INPUT'))) {
			var its = [].slice.call(mnu.querySelectorAll('button:not([disabled])')).filter(function (x) { return x.getClientRects().length; }), ia = its.indexOf(b), nn = its.length;
			if (nn) { e.preventDefault(); its[e.key === 'Home' ? 0 : e.key === 'End' ? nn - 1 : ia < 0 ? (e.key === 'ArrowDown' ? 0 : nn - 1) : (ia + (e.key === 'ArrowDown' ? 1 : nn - 1)) % nn].focus(); }
			return;
		}
		if (mnu && menu && e.key === 'Tab') { e.preventDefault(); var mk1 = menu; menu = null; render('[data-menu="' + mk1 + '"]'); return; }
		if (e.key === 'Enter' && b.hasAttribute && b.hasAttribute('data-hex')) { var hv0 = b.value.trim(); if (hv0[0] !== '#') hv0 = '#' + hv0;
			if (/^#[0-9a-f]{3}$/i.test(hv0)) { hv0 = '#' + hv0[1] + hv0[1] + hv0[2] + hv0[2] + hv0[3] + hv0[3]; b.value = hv0.toUpperCase(); setHex(hv0.toLowerCase()); } /* THE SHORT FORM (2026-12-11, the audit B4): f00 is a colour; it is written out at Return, since while typing it is only half of six digits */
			if (!isHex(hv0)) { e.preventDefault(); cnotePaint('', true); return; } render(); return; } /* not a colour: the warning stays (review 16 #5) */
		if (e.key === 'Enter' && b.id === 'ldpw-ask-field') { e.preventDefault(); askGo(); return; }
		if (e.key === 'Escape' && b.hasAttribute && b.hasAttribute('data-sideq') && sq) { e.stopPropagation(); sq = null; render('[data-sideq]'); return; }
		if (e.key !== 'Escape') return;
		e.stopPropagation();
		if (escStep()) return;
		hide();
	}
	/* ESCAPE CLOSES THE TOP LAYER, WHEREVER THE FOCUS IS (2026-12-11, the audit A2): a click on a sheet's title put the focus on the
	   page, and Escape from there closed the whole window with the typed name in it. One ladder for both listeners: the menu, the
	   search, a sheet, an editor or a deeper page, a page outside the two tabs, and only then the window. */
	function escStep() {
		if (menu === 'barmore' && moreCopy) { moreCopy = false; render('[data-pick="barmore|copyas"]'); return true; } /* Escape in Copy Style's formats goes back up one, as a Mac submenu */
		if (menu) { var m = menu; menu = null; render('[data-menu="' + m + '"]'); return true; }
		if (cmd) { cmd = null; render('[data-menu="barmore"]'); return true; }
		if (asking) { var back3 = asking.back; asking = false; render(back3 || '[data-act="ask"]'); return true; }
		if (editing || showChanges || showVersions || fontFor || inArea()) { goBack(); return true; }
		if (cardOn() && !RD() && section !== 'styles' && section !== DESIGN && current().id !== SITE_LAYOUT) { section = DESIGN; role = null; render('.ldpw-tab.is-on'); return true; }
		return false;
	}
	document.addEventListener('keydown', function (e) { if (!open || e.key !== 'Escape' || win.contains(e.target)) return; if (escStep()) return; hide(); });
	/* ⌘Z (Ctrl-Z elsewhere) while the window is open and no field is being typed in: the engine's own undo */
	document.addEventListener('keydown', function (e) {
		var typing = typingNow(document); /* an editable block is typing too (review 10 #10); so is a field in the preview, a shadow root or an embed (the audit) */
		if (!open || RD() || typing || asking || cmd || !(e.metaKey || e.ctrlKey) || e.altKey || (e.key !== 'z' && e.key !== 'Z') || noStyle()) return; /* Undo is the style's: on Layout it would change what is not in sight */ /* not under a question or the search, whose answer is about what stands */
		var s = St(); if (!s) return;
		if (e.shiftKey) { if (!s.canRedo || !s.canRedo()) return; e.preventDefault(); lookEnds(s); s.redo(); render('[data-act="undo"]'); return; } /* ⇧⌘Z: Redo, as the lab's */
		if (!s.canUndo()) return;
		e.preventDefault(); lookEnds(s); s.undo(); render('[data-act="undo"]');
	});
	/* ⌥⌘C copies the style as a link, ⌥⌘V pastes one; ⌃⌘S hides or shows the sidebar */
	document.addEventListener('keydown', function (e) {
		if (!open || RD() || !St() || noStyle()) return;
		if ((e.metaKey || e.ctrlKey) && e.altKey && e.code === 'KeyC') { e.preventDefault(); copyStyle(); return; }
		if ((e.metaKey || e.ctrlKey) && e.altKey && e.code === 'KeyV') { e.preventDefault(); askPaste(); return; }
		if (e.metaKey && e.ctrlKey && e.code === 'KeyS') { e.preventDefault(); sideToggle(); }
	});
	/* ⌘F searches the settings, as ⌘K does */
	document.addEventListener('keydown', function (e) {
		if (!open || RD() || !(e.metaKey || e.ctrlKey) || e.altKey) return;
		if (e.shiftKey && e.key !== '+') return; /* ⌘+ is ⌘⇧= on most keyboards; every other key here goes without Shift */
		if (e.key === 'f' || e.key === 'F') { e.preventDefault(); if (!cmd) openCmd(); return; }
		/* ⌘+ ⌘− ⌘0 ARE THE BROWSER'S (2026-12-11, the audit A4 and C3): taken here they blocked the browser's zoom, and beside the preview they changed nothing one could see */
		/* ⌘, LEFT (2026-12-14): it is the browser's own key, and the page (Window) is one press away in ••• */
	});
	/* ? shows the keyboard shortcuts */
	document.addEventListener('keydown', function (e) {
		var typing = typingNow(document); /* an editable block is typing too (review 10 #10); so is a field in the preview, a shadow root or an embed (the audit) */
		if (!open || RD() || typing || e.key !== '?' || asking || cmd) return;
		e.preventDefault(); showKeys();
	});
	/* ⌘K (Ctrl-K elsewhere) while the window is open: the search over every setting */
	/* THE FIRST TIP WAITS FOR THE FIRST CHANGE (2026-12-14, Manuel, once Design opened first: it covered the colour rows on
	   arrival). It shows once the style has a step to undo (s.canUndo() in the two bars), so a press with no tip on the window
	   leaves it to come. */
	/* THE FIRST TIP GOES AT THE FIRST PRESS (2026-12-08, the walk-through: it covered the first rows of every page until its
	   small × was found): shown once, and any press, in the window or on the page, puts it away for good */
	document.addEventListener('pointerdown', function () {
		var tip = open && win && win.querySelector('.ldpw-tip'); if (!tip) return;
		prefs.seenAim = true; savePrefs(); tip.remove();
	}, true);
	/* caught first and kept (2026-12-08, the walk-through): with the window open ⌘K is the window's, and the theme's own site
	   search, listening on the document, opened behind it as well */
	window.addEventListener('keydown', function (e) { if (open && !RD() && (e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); e.stopImmediatePropagation(); if (cmd) { cmd = null; render(); } else openCmd(); } }, true);
	/* A press in the page closes it, as it closes today's window; the door answers for itself. */
	/* A PRESS WHILE THE PAGE IS CHANGING IS NOT A PRESS OUTSIDE (2026-10-05, Manuel: "if I click a few times on the undo button in row, it
	   closes the panel"): the theme draws a style change as a view transition, and for its quarter second every press, the window's
	   own included, lands on the page's root element. Undo, clicked again at once, read as a click on the page and closed the window. */
	function inTransition(t) { var r = document.documentElement; if (t !== r) return false; try { return r.matches(':active-view-transition'); } catch (x) { return true; /* no way to ask: the root is not a place anyone means to click */ } }
	/* AND A PRESS THAT BEGAN IN THE WINDOW IS THE WINDOW'S (2026-10-08, Manuel, still: "when I click a lot of times, undo, undo, undo, it
	   sometimes closes the panel"). The second hole: Undo redraws the window, and where a step changes how many things the bar holds (the
	   unsaved dot leaving as the style comes back to its saved state) the bar is drawn anew, so the button that was pressed is no longer in
	   the window by the time this listener sees the click; a detached target is "outside". Where the press BEGAN decides, read on
	   pointerdown before anything redraws, and a target the page no longer holds is never a place anyone meant to click. */
	var pressedIn = false;
	var pressAim = false; /* read on pointerdown: the aim's own click handler turns aiming off before this listener hears the click */
	document.addEventListener('pointerdown', function (e) { pressedIn = !!((win && win.contains(e.target)) || (dkStage && dkStage.contains(e.target))); /* and one that began on the preview's side: the line between the two, pulled fast, is let go over the page, and that click closed the window (2026-12-15, Manuel: "it just plops away") */ pressAim = aiming || e.altKey; }, true);
	/* HEARD FIRST (2026-12-11, Manuel: "when I click More it just stays"): More's button stops its click on its way up, so a
	   listener on the way up never heard it and the window stayed open over More's menu. Heard on the way down, a press on
	   any other button of the page closes the window before that button does its work: one menu open at a time. */
	document.addEventListener('click', function (e) {
		var inside = pressedIn; pressedIn = false;
		var aimed = pressAim; pressAim = false;
		if (aimed || aiming || e.altKey) return; /* a press that chooses on the page (Choose on the Page, ⌥-click) is the window's own work: heard first, it closed the window before the aim saw it (2026-12-11, the window check) */
		if (open && e.isTrusted && !inside && e.target.isConnected && !win.contains(e.target) && !inTransition(e.target) && !(e.target.closest && e.target.closest('[data-reading-panel-open], #ldp-dock, .ldp-dock-menu'))) hide(true); /* the preview's grey is the window's, not the page */
	}, true);
	window.addEventListener('resize', function () { if (open) { place(); render(); place(); } }); /* THE DOCK'S STATE FIRST (review 10 #6): place() docks or undocks, then the window is drawn for it, then placed for what it drew */
	var btnNoteT = 0; window.addEventListener('resize', function () { if (open && current().id === 'button') { clearTimeout(btnNoteT); btnNoteT = setTimeout(function () { if (open) render(); }, 300); } }); /* the button docks again after a resize: the page's note follows it (Codex) */

	window.LiveDesignWindow = {
		mount: function (h) {
			host = h; doorLook();
			/* build ahead: on the way to the button, and once the page has settled */
			Array.prototype.forEach.call(document.querySelectorAll('[data-reading-panel-open]'), function (d) { ['pointerenter', 'pointerdown', 'focus'].forEach(function (ev) { d.addEventListener(ev, prime, { passive: true }); }); });
			(window.requestIdleCallback || function (f) { return setTimeout(f, 1500); })(function () { prime(); }, { timeout: 4000 });
			/* BACK ON LAYOUT AFTER A NAVIGATION CHOICE (navReload): the page reloaded to draw the menu in its new place */
			var back = null; try { back = sessionStorage.getItem('ldp-window-reopen'); sessionStorage.removeItem('ldp-window-reopen'); } catch (e) { /* none */ }
			if (back && !h.reader) {
				section = back; try { sessionStorage.setItem(KEY, back); } catch (e) { /* private window */ }
				var d0 = [].filter.call(document.querySelectorAll('[data-reading-panel-open]'), function (d) { return d.getClientRects().length; })[0];
				setTimeout(function () { show(d0 || null); }, 0);
			}
		},
		/* Asked by the site's door on every press: true means the new window answered it. */
		takes: function (from) {
			if (!host || host.choice() !== 'new') return false;
			if (open) hide(); else show(from);
			return true;
		},
		open: function (from) { if (host) show(from); },
		close: function () { hide(); },
		isOpen: function () { return open; },
		/* whether the window is built and tells the page's parts apart itself; until then the loader holds the gestures */
		ready: function () { return !!win; },
		/* A PART OF THE PAGE, CHOSEN BEFORE THE WINDOW WAS HERE (review 7 #5): the loader holds the first ⌥-click or
		   long press of a cold page and hands it on once this file has arrived; true when a setting opened */
		pick: function (el, out) {
			if (!host || RD() || !el || !el.isConnected || !St() || !St().editable || !St().editable()) return false;
			ensureWin(); /* the page's parts are told from the window's own (targetsOf asks for it), which a cold page has not built yet */
			var x = targetOf(el, !!out); if (!x || (phone() && x.section === 'colour' && !x.key)) return false;
			aimSet(false); openTarget(x); return true;
		},
		/* the page's button asks for its snap sound here; off, clicks or all as the owner chose */
		sound: function (kind) { if (kind === 'snap') sound(kind); }
	};
}());
