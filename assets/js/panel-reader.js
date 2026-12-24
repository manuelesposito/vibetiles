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
	var tabTop = {}; 
	var area = null, typeFor = 'body'; 
	var role = null, fontFor = null, more = false, fontq = ''; 
	var MENU = {}, STOP = {};
	var showChanges = false; 
	function lookEnds(s) { if (s && s.previewing && s.previewing()) { s.previewVersion(null); verSel = 'now'; } }
	var showVersions = false, verSel = 'now'; 
	var note = '', noteTimer = 0;  
	var KEY = 'ldp-window-section';
	var BUILT = ['styles', 'button', 'colour', 'type', 'corners-and-lines', 'buttons', 'pictures', 'effects', 'settings', 'design'];
	var STEP1 = true, DESIGN = 'design';
	var TOP = [['design', 'Design'], ['site-layout', 'Layout'], ['styles', 'Styles']];
	function tops() { return TOP.filter(function (p) { return p[0] !== SITE_LAYOUT || navOffer(); }); } 
	var section = (function () { try { var v = sessionStorage.getItem(KEY) || TOP[0][0]; return v === 'readers' ? 'styles' : v; } catch (e) { return TOP[0][0]; } })();
	function ownerOnly(id) { return id === 'button' || id === 'settings'; }  
	function t(w) { return (host && host.words && host.words[w]) || w; }
	function nm(x) { return !x ? '' : x.site || x.own ? x.label : t(x.label); }
	function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
	function phone() { return !window.matchMedia('(min-width: ' + (typeof host !== 'undefined' && host && !host.reader ? 700 : 1010) + 'px)').matches; }
	function sections() { return ((host && host.settings && host.settings.sections) || []).map(function (x) { return x.id === 'corners-and-lines' ? Object.assign({}, x, { name: t('Corners and Lines') }) : x; }); } 
	function current() {
		var list = sections();
		if (TRY() && ownerOnly(section)) section = TOP[0][0]; 
		if (section === 'settings') return { id: 'settings', name: t('Window') }; 
		if (section === 'styles') return { id: 'styles', name: t('Styles') };
		if (section === SITE_LAYOUT && navOffer()) return { id: SITE_LAYOUT, name: t('Layout') };
		if (STEP1 && section !== 'button') return { id: DESIGN, name: t('Design') }; 
		if (section === 'button') return { id: 'button', name: t('Vibetiles Button') };  
		for (var i = 0; i < list.length; i++) if (list[i].id === section) return list[i];
		return list[0] || { id: 'settings', name: t('Window') };
	}
	function St() { return host && host.style; }
	function setting(key) { var l = (host && host.settings && host.settings.list) || []; for (var i = 0; i < l.length; i++) if (l[i].key === key) return l[i]; return null; }
	var OWN_LABEL = { links: 'Links' }; 
	
	var LAB_LABEL = { fill: 'Fills', 'door.own': 'Own Colour', button: 'Colour', pictures: 'Picture look', picturedim: 'Dim in dark appearance', picturehover: 'Colour on hover' };
	function label(key) { if (LAB_LABEL[key]) return t(LAB_LABEL[key]); var x = setting(key); return t(x && x.label ? x.label : OWN_LABEL[key] || key); }
	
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
		compare: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 3v18"/>', 
		side: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
		dock: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/>', 
		aim: '<path d="M12.034 12.681a.498.498 0 0 1 .647-.647l9 3.5a.5.5 0 0 1-.033.943l-3.444 1.068a1 1 0 0 0-.66.66l-1.067 3.443a.5.5 0 0 1-.943.033z"/><path d="M21 11V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6"/>',
		check: '<path d="M20 6 9 17l-5-5"/>',
		pipette: '<path d="m12 9-8.414 8.414A2 2 0 0 0 3 18.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 3.828 21h1.344a2 2 0 0 0 1.414-.586L15 12"/><path d="m18 9 .4.4a1 1 0 1 1-3 3l-3.8-3.8a1 1 0 1 1 3-3l.4.4 3.4-3.4a1 1 0 1 1 3 3z"/><path d="m2 22 .414-.414"/>'
	};
	function svg(body) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + body + '</svg>'; }
	function mark(id) { var m = MARK[id] || ['#8e8e93', '<circle cx="12" cy="12" r="4"/>']; return '<span class="ldpw-ic" style="--c:' + m[0] + '">' + svg(m[1]) + '</span>'; }
	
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
	
	function box(inner) { return inner ? '<div class="ldpw-box">' + inner + '</div>' : ''; }
	function gtitle(w) { return '<p class="ldpw-gtitle">' + esc(w) + '</p>'; }
	function row(lb, right, sub, cls) { return '<div class="ldpw-r' + (cls ? ' ' + cls : '') + '"><span class="ldpw-lb">' + esc(lb) + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + right + '</div>'; }
	function tog(key, on, lb, off) { return '<button type="button" class="ldpw-tog" role="switch" aria-checked="' + !!on + '" data-set="' + key + '" data-f="set:' + key + '" aria-label="' + esc(lb) + '"' + (off ? ' disabled' : '') + '><span aria-hidden="true"></span></button>'; }
	function sw(key, on, lb, off) { return '<button type="button" class="ldpw-tog" role="switch" aria-checked="' + !!on + '" data-set="' + key + '" data-f="set:' + key + '" aria-label="' + esc(lb) + '"' + (off ? ' disabled' : '') + '><span aria-hidden="true"></span></button>'; }
	function switchRow(key, off, sub) { var lb = label(key); off = off || St().dead('option:' + key); return row(lb, sw(key, St().get(key), lb, off), sub, off ? 'is-off' : ''); }
	function onoff(key, on, lb, off) {
		var h = seg('onoff:' + key, on ? 'on' : 'off', [['off', t('Off')], ['on', t('On')]], lb).replace('class="ldpw-seg"', 'class="ldpw-seg ldpw-onoff" data-onoff="' + key + '"');
		return off ? h.replace(/<button type="button" role="radio"/g, '<button type="button" role="radio" disabled') : h;
	}
	function seg(name, value, opts, lb) {
		var i = 0; opts.forEach(function (o, j) { if (o[0] === value) i = j; });
		return '<div class="ldpw-seg" role="radiogroup" aria-label="' + esc(lb) + '" style="--n:' + opts.length + ';--i:' + i + '"><span class="ldpw-ind" aria-hidden="true"></span>' +
			opts.map(function (o) { var on = o[0] === value; return '<button type="button" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '"' + (on ? ' class="is-on"' : '') + ' data-seg="' + name + '" data-v="' + o[0] + '" data-f="seg:' + name + ':' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
	}
	function sidePicks(name, value, lb) {
		return '<div class="ldpw-rlooks" role="radiogroup" aria-label="' + esc(lb || t('Appearance')) + '">' + [['auto', t('Automatic')], ['light', t('Light')], ['dark', t('Dark')]].map(function (o) {
			var on = o[0] === value;
			return '<button type="button" class="ldpw-rlook' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-seg="' + name + '" data-v="' + o[0] + '" data-f="seg:' + name + ':' + o[0] + '">' +
				'<span class="ldpw-rpic is-' + o[0] + '" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>' + esc(o[1]) + '</span><span class="ldpw-rtick" aria-hidden="true"></span></button>';
		}).join('') + '</div>';
	}
		function numOf() {} function slideField() {} function alignSliders() {} function textW() {} function rowFit() {} function rowFitSoon() {} function valTitle() {} function toRest() {} function slideRail() {} function slider() {} function pop() {} function popRow() {} function stepSlider() {} function numTyped() {} function wellRow() {} function labRank() {} function presetGroup() {} function menuWords() {} function menuHTML() {} function editKey() {} function editorPage() {} function cnoteText() {} function cnotePaint() {} function colourMenu() {} function hsvFor() {} function svWords() {} function svSet() {} function hexToHsv() {} function hsvToHex() {} function paintEditor() {} function roles() {} function roleMeta() {} function weightWord() {} function fitWeight() {} function faceName() {} function realFace() {} function fontCost() {} function navRow() {} function swBtn() {} function typeRoles() {} function typePage() {} function rolePage() {} function fontPage() {} function levelRow() {} function pickRow() {} function lookColours() {} function lookPic() {} function pairLooks() {} function setPair() {} function looksRow() {} function moreButton() {} function hint() {} function offSlider() {} function linesSlider() {} function cornersSlider() {} function highlightRow() {} function siteKeep() {} function navOffer() {} function navTry() {} function srchOffer() {} function srchTry() {} function srchPos() {} function siteOffer() {} function siteTry() {} function siteVal() {} function namePair() {} function siteTake() {} function siteSide() {} function placeRest() {} function placeKey() {} function navKey() {} function navPicked() {} function navShow() {} function navTake() {} function srchTake() {} function navCommit() {} function navSave() {} function navReload() {} function navAsk() {} function navLate() {} function noStyle() {} function siteLayoutPage() {} function siteNameGroup() {} function siteReaderGroup() {} function siteShowGroup() {} function asReaderUrl() {} function buttonsPage() {} function looksOf() {} function picturesPage() {} function shapePage() {} function colourPage() {} function inArea() {} function buttonsHas() {} function picturesHas() {} function colourHas() {} function shapeHas() {} function areaOf() {} function areaHas() {} function onDesignPage() {} function buttonsGroupPage() {} function lbRow() {} function lookChip() {} function partsOf() {} function showParts() {} function areaPage() {} function shownKey() {} function designRow() {} function nearKey() {} function nearCtl() {} function landNear() {} function groupTitle() {} function designPage() {} function effectsPage() {} var NUM_RE, fitRaf, fitCtx, MARKER_WORD, BUTTON_WORD, SIDE_WORD, PRESET_GROUPS, customView, viewWant, MI, menuQ, menuIndex, LAB_ACCENTS, LAB_PAPERS, LAB_INKS, hexBad, editHsv, WEIGHT_LABEL, WEIGHT_NUMBER, LINE_WORD, LETTER_WORD, ALIGN, FACE_GROUPS, FOLLOW, ROLE_GROUPS, fontGet, LEVEL_WORD, PICK_WORD, FX_COLOUR, FX_NAME, FX_WORD, LEVEL_ORDER, PICK_ORDER, GUEST_REST, LOOK_DRAW, LOOK_SHORT, ROW_NOTE, LOOK_NOTE, PIC_FILTER, SURFACE_DRAW, PAIR, PENS, SITE_LAYOUT, NAV_WORD, SEARCH_WORD, NAV_WIDE, navBusy, navStale, navAgain, navTimer, navPick, srchPick, navGen, SITE_ROWS, SITE_NAMES, sitePick, nameMoved, SHAPE_KEYS, COLOUR_KEYS, COLOUR_ROWS, DESIGN_GROUPS, PICTURE_KEYS, GROUP_PAGES, LB_NAME, LOOK_KEYS, ACCENT_ROW, NEAR, NEAR_COLOUR, farNote, fxOpen, fxFind, fxAll;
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
	var warmed = {};
	function warmFaces(id, all) { 
		var x = St() && St().tile ? St().tile(id) : null; if (!x || !x.faces || !document.fonts || !document.fonts.load) return;
		var italic = all;
		(all ? x.faces : x.face ? [x.face] : []).forEach(function (stack) {
			[['400', ''], italic ? ['400', 'italic '] : null].forEach(function (w) {
				if (!w) return; var key = w[1] + stack; if (warmed[key]) return; warmed[key] = true;
				try { document.fonts.load(w[1] + w[0] + ' 1em ' + stack).catch(function () {}); } catch (e) {  }
			});
		});
	}
	function warmShown() {
		if (!win || !open) return;
		Array.prototype.forEach.call(win.querySelectorAll('.ldpw-tile[data-style], .ldpw-tile[data-rstyle]'), function (b) { warmFaces(b.getAttribute('data-style') || b.getAttribute('data-rstyle'), false); });
	}
		function tileHTML() {} function isLive() {} function tileItems() {} function flashCopied() {} function copyText() {} function copiedOn() {} function statHTML() {} function done() {} function failed() {} function tileAct() {} function nextTile() {} function stylesPage() {} function sharingHTML() {} function foot() {} function editedWord() {} function commit() {} function saveAsOff() {} function commitPress() {} function askSaveAs() {} function keepNow() {} function saved() {} function offerHTML() {} function offerAct() {} function askGo() {} function sortDown() {} function sortedOrder() {} function commitOrder() {} function withOriginal() {} function reorder() {} function moveBy() {} function bSwitch() {} function doorColour() {} function siteBtn() {} function realDoor() {} function realNeutral() {} function doorInk() {} function glyphOf() {} function bPop() {} function nameRow() {} function loadPreviews() {} function endsWord() {} function previewLinks() {} function askShare() {} function btnWhere() {} function miniDoor() {} function btnTell() {} function buttonPage() {} function btnWrite() {} function changeName() {} function changeValue() {} function changeSection() {} function designWhere() {} function sectionName() {} function changesPage() {} function barMore() {} function barAct() {} function settingsMore() {} function copyCode() {} function themeJson() {} function copyStyle() {} function askPaste() {} function resetWord() {} function recColours() {} function changedSince() {} function askRevertAll() {} function askRevertAllSaved() {} function openVersions() {} function loadVer() {} function when() {} function versionRows() {} function diffWords() {} function versionsPage() {} function pickVersion() {} function restoreVersion() {} function hayOf() {} function findSettings() {} function sqResults() {} function searchPage() {} function firstText() {} function buildIndex() {} function cmdResults() {} function cmdListHTML() {} function cmdHTML() {} function openCmd() {} function paintCmd() {} function pickCmd() {} function goTo() {} function navButton() {} function compareOn() {} function compareOff() {} function rovingFix() {} function typingNow() {} function targetsOf() {} function targetOf() {} function aimShow() {} function aimFrame() {} function aimSet() {} function openTarget() {} function flashOn() {} function onPage() {} function seen() {} function marksShow() {} function marksHide() {} function menuFollow() {} function mayAim() {} function wirePicks() {} function styleName() {} function viewsMenu() {} function sideToggle() {} function sideHTML() {} var copiedTimer, pressF, offer, offerTimer, sorting, justSorted, BTN_WORD, BTN_ORDER, SPOTS, previewsHeld, previewsAsked, previewsFailed, AURORA_AWAY, MINI_GLYPH, ALONE, WIDTH_WORD, VALUE_WORD, VALUE_UNIT, DIAL_WORD, TOP_WORD, TOP_SECTION, DRAWN_ON, WELL_ON, moreCopy, verFail, verFromList, cmd, SEARCH_ALSO, sq, comparing, comparePill, TARGETS, aiming, aimBox, aimEl, MARKED, marksOf, markBoxes;
	
	var PREF_WHO = (window.LiveDesignWindowFiles && window.LiveDesignWindowFiles.who) || '', PREF_KEY = PREF_WHO ? 'ldpw-prefs:' + PREF_WHO : 'ldpw-prefs';
	var prefs = (function () { var d = { dock: true, look: 'auto', glass: false, accent: 'blue', motion: 'full', sound: 'off', tips: true, seenAim: false, noSide: false, sideW: 200, zoom: 1, x: null, y: null, pageW: null, h: null, fold: {} };  try { var o = JSON.parse(localStorage.getItem(PREF_KEY) || localStorage.getItem('ldpw-prefs') || '{}'); for (var k in o) if (Object.prototype.hasOwnProperty.call(d, k)) d[k] = o[k]; } catch (e) {  } d.glass = false;  return d; })();
	var ACCENT = { blue: ['Blue', '#0a84ff', '#007aff'], purple: ['Purple', '#bf5af2', '#9f45d6'], pink: ['Pink', '#ff375f', '#e6254d'], red: ['Red', '#ff453a', '#e0342b'], orange: ['Orange', '#ff9f0a', '#e07b00'], yellow: ['Yellow', '#ffd60a', '#c9a400'], green: ['Green', '#30d158', '#24a846'], graphite: ['Graphite', '#8e8e93', '#6e6e73'] }; 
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
	var systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
	function doorLook() {
		var dark = uiDark();
		Array.prototype.forEach.call(document.querySelectorAll('.architrave-panel-opener'), function (d) {
			var mine = d.getAttribute('data-color') === 'panel' && d.getAttribute('data-match') === 'false' && !d.hasAttribute('data-docked');
			if (!mine) { d.style.removeProperty('--opener-face'); d.style.removeProperty('--opener-ink'); d.removeAttribute('data-ldpw-glass'); return; }
			d.style.setProperty('--opener-face', prefs.glass ? (dark ? 'rgba(44,44,46,.62)' : 'rgba(255,255,255,.62)') : (dark ? '#1f1e1c' : '#faf9f5'));
			d.style.setProperty('--opener-ink', prefs.glass ? (dark ? '#f5f5f7' : '#1d1d1f') : (dark ? '#ecebe6' : '#1a1915')); 
			d.toggleAttribute('data-ldpw-glass', !!prefs.glass);
			if (!d.__ldpwWatched && window.MutationObserver) { d.__ldpwWatched = true; new MutationObserver(function () { doorLook(); }).observe(d, { attributes: true, attributeFilter: ['data-docked', 'data-color', 'data-match'] }); }
		});
	}
	if (systemDark && systemDark.addEventListener) systemDark.addEventListener('change', function () { doorLook(); });
	function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {  } doorLook(); applyPrefs(); }
	var sysStill = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
	function sysReduce() { return !!(sysStill && sysStill.matches); }
	function still() { return prefs.motion === 'reduced' || sysReduce(); }
	if (sysStill && sysStill.addEventListener) sysStill.addEventListener('change', function () { applyPrefs(); if (open && section === 'settings') render(); });
	function reskin() {
		if (!win) return;
		win.classList.add('is-reskin'); void win.offsetWidth;
		requestAnimationFrame(function () { requestAnimationFrame(function () { win.classList.remove('is-reskin'); }); });
	}
	try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (winLook() === 'auto') reskin(); }); } catch (e) {  }
	try { new MutationObserver(function () { if (win) { applyPrefs(); doorLook(); if (dkStage) dockLayout(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) {  }
	var narrow = false, keepSide = false;
	function noSide() { return (STEP1 && !phone()) || !!prefs.noSide || (narrow && !keepSide) || !!dockOn; }  
	function applyPrefs() {
		if (!win) return;
		var lk = winLook();
		if ((win.getAttribute('data-ui') || 'auto') !== lk) reskin();
		if (lk === 'auto') win.removeAttribute('data-ui'); else win.setAttribute('data-ui', lk);
		win.toggleAttribute('data-glass', !!prefs.glass);
		win.toggleAttribute('data-still', still());
		win.classList.toggle('is-noside', noSide() && !phone());
		win.style.setProperty('--ldpw-sidew', Math.max(150, Math.min(260, +prefs.sideW || 200)) + 'px');
		win.style.setProperty('--ldpw-blue', accentHex(prefs.accent)); 
	}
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
	function zoomItems() { var z = +prefs.zoom || 1; return dockOn ? [] : [['bigger', t('Bigger Text'), z >= 1.4], ['smaller', t('Smaller Text'), z <= 0.8], ['actual', t('Actual Size'), z === 1]]; } 
	var BANDS = { dusk: ['Dusk', 'oklch(60% .2 258), oklch(72% .13 232), oklch(58% .21 292), oklch(72% .14 345), oklch(56% .19 275)'], ocean: ['Ocean', 'oklch(62% .15 235), oklch(78% .12 200), oklch(58% .15 255), oklch(82% .1 185), oklch(60% .16 220)'], meadow: ['Meadow', 'oklch(72% .17 145), oklch(85% .15 115), oklch(66% .15 170), oklch(82% .14 95), oklch(64% .16 150)'], candy: ['Candy', 'oklch(72% .19 350), oklch(84% .12 30), oklch(70% .18 320), oklch(88% .12 90), oklch(68% .2 300)'], ember: ['Ember', 'oklch(64% .21 30), oklch(80% .16 65), oklch(60% .22 15), oklch(85% .14 90), oklch(58% .2 40)'], mono: ['Silver', 'oklch(88% 0 0), oklch(62% 0 0), oklch(95% 0 0), oklch(52% 0 0), oklch(78% 0 0)'] };
	function bandRow(bt) {
		var cur = BANDS[bt.band] ? bt.band : 'dusk';
		return row(t('Light colours'), '<span class="ldpw-dots" role="radiogroup" aria-label="' + esc(t('Light colours')) + '">' + Object.keys(BANDS).map(function (k) { var on = cur === k; return '<button type="button" class="ldpw-dotc is-band' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-band="' + k + '" data-f="band:' + k + '" style="--c:linear-gradient(135deg, ' + BANDS[k][1] + ')" aria-label="' + esc(t(BANDS[k][0])) + '" title="' + esc(t(BANDS[k][0])) + '"></button>'; }).join('') + '</span>', esc(t(BANDS[cur][0])));
	}
		function keyWords() {} function showKeys() {} function settingsPage() {} var KEYS, MAC;
	var actx = null, lastTick = {}, lastHover = 0, hoverKey = null;
	function wake() { try { if (actx && actx.state === 'suspended') actx.resume(); } catch (e) {  } }
	['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { if (prefs.sound === 'off') return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } wake(); }, true); });
	if (prefs.sound !== 'off' && (window.AudioContext || window.webkitAudioContext)) {
		var soundSoon = function () { if (actx || prefs.sound === 'off') return; try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {  } };
		var whenIdle = function () { if (window.requestIdleCallback) window.requestIdleCallback(soundSoon, { timeout: 4000 }); else setTimeout(soundSoon, 1500); };
		if (document.readyState === 'complete') whenIdle(); else window.addEventListener('load', whenIdle);
	}
	function tone(f1, f2, dur, vol, type) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); wake(); var t0 = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
		o.type = type || 'sine'; o.frequency.setValueAtTime(f1, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
		g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
		o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02); } catch (e) {  } }
	function sound(kind) {
		if (prefs.sound === 'off' || (kind === 'hover' && prefs.sound !== 'all')) return;
		({ tick: function () { tone(2200, 0, 0.018, 0.02, 'triangle'); }, on: function () { tone(660, 990, 0.07, 0.05); }, off: function () { tone(990, 620, 0.07, 0.045); },
			tap: function () { tone(1400, 1100, 0.03, 0.03, 'triangle'); }, open: function () { tone(330, 660, 0.16, 0.04); }, close: function () { tone(660, 330, 0.14, 0.035); },
			hover: function () { tone(2400, 0, 0.02, 0.02, 'triangle'); },
			snap: function () { tone(1500, 900, 0.035, 0.045, 'triangle'); tone(300, 200, 0.05, 0.035); }  })[kind](); 
	}
	document.addEventListener('pointerover', function (e) {
		var st = e.target.closest && e.target.closest('#ldp-window .ldpw-stile'); 
		var item = st ? st.querySelector('.ldpw-tile') : e.target.closest && e.target.closest('#ldp-window :is(.ldpw-nav, .ldpw-navrow, .ldpw-tile, .ldpw-menu button, .ldpw-cmdlist button, .ldpw-lk), [data-reading-panel-open]');
		var key = item ? (item.getAttribute('data-f') || item.getAttribute('data-menu-item') || item) : null;
		if (key === hoverKey) return; hoverKey = key;
		if (!item || !open || prefs.sound !== 'all') return;
		var n = Date.now(); if (n - lastHover < 60) return; lastHover = n; sound('hover');
	});
		function editInline() {} function withEditor() {} function pageBody() {} function secsTitle() {} function cardOn() {} function dockBar() {} function detailHTML() {} function whatName() {} function redoName() {} function undoName() {} function sheetHTML() {} var inlineEdit, tipRoom, WHAT;
	
	function RD() { return !!(host && host.reader); }
	function TRY() { return !!(host && host.tryMode); }
	var readerCopied = false, readerLink = ''; 
	function readerFace(stack) {
		if (typeof tileFace === 'function') return tileFace(stack);
		var fam = String(stack).split(',')[0].trim().replace(/^["']|["']$/g, '');
		try { return document.fonts && document.fonts.check('12px "' + fam + '"') && [].some.call(document.fonts, function (f) { return f.family.replace(/["']/g, '') === fam && f.status === 'loaded'; }) ? stack : ''; } catch (e) { return ''; }
	}
	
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
		var list = (st.original ? [st.original] : []).concat(st.shown); 
		var looks = '<div class="ldpw-rw-looks" role="radiogroup" aria-label="' + esc(t('Appearance')) + '">' + [['auto', t('Automatic')], ['light', t('Light')], ['dark', t('Dark')]].map(function (o) {
			var on = o[0] === r.side();
			return '<button type="button" class="ldpw-rw-look' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-seg="rside" data-v="' + o[0] + '" data-f="seg:rside:' + o[0] + '">' + esc(o[1]) + '</button>';
		}).join('') + '</div>';
		var sizeOf = function (id) { var n = r.sizeName ? r.sizeName(id) || '' : ''; return t(n === 'Default' ? 'Normal' : n); }, sizeName = sizeOf(ids[at]), sizeRest = r.sizeRest ? r.sizeRest() : '', sizeAway = !!sizeRest && ids[at] !== sizeRest;
		var stepper = '<div class="ldpw-rw-size" role="group" aria-label="' + esc(t('Text size')) + '"><span class="ldpw-rw-a" aria-hidden="true">A</span><span class="ldpw-rw-rail" style="--f:' + (ids.length > 1 ? Math.max(0, at) / (ids.length - 1) : 0) + '">' +
			ids.map(function (x, k) { return '<i style="--f:' + (ids.length > 1 ? k / (ids.length - 1) : 0) + '"></i>'; }).join('') + '<b class="ldpw-knob" aria-hidden="true"></b>' +
			'<input type="range" min="0" max="' + Math.max(0, ids.length - 1) + '" step="1" value="' + Math.max(0, at) + '" data-rrange data-f="rrange" aria-label="' + esc(t('Text size')) + '" aria-valuetext="' + esc(sizeName) + '"></span><span class="ldpw-rw-a ldpw-rw-a-lg" aria-hidden="true">A</span></div>';
		var anyOn = list.some(function (id) { var y = s.tile(id); return y && y.on; });
		var rows = list.length > 1 ? '<p class="ldpw-rw-group">' + esc(t('Style')) + '</p><div class="ldpw-rw-rows" role="radiogroup" aria-label="' + esc(t('Styles')) + '">' + list.map(function (id) {
			var x = s.tile(id); if (!x) return '';
			var stop = x.on || (!anyOn && id === list[0]); 
			var aa = '<span class="ldpw-rw-aa" aria-hidden="true" style="background:' + esc(x.paper || 'transparent') + ';color:' + esc(x.ink || 'inherit') + (x.face && readerFace(x.face) ? ';font-family:' + esc(readerFace(x.face)) : '') + '">Aa</span>'; 
			return '<button type="button" class="ldpw-rw-row' + (x.on ? ' is-on' : '') + '" role="radio" aria-checked="' + x.on + '" tabindex="' + (stop ? 0 : -1) + '" data-rstyle="' + esc(id) + '" data-f="rstyle:' + esc(id) + '">' + aa + '<span class="ldpw-rw-nm">' + esc(nm(x)) + '</span>' + (x.isDefault ? '<span class="ldpw-rw-note">' + esc(t('Default')) + '</span>' : '') + '<span class="ldpw-rw-tick" aria-hidden="true">' + (x.on ? svg(GLYPH.check) : '') + '</span></button>';
		}).join('') + '</div>' : '';
		var shut = '<button type="button" class="ldpw-closer" data-act="close" data-f="act:close" aria-label="' + esc(t('Close')) + '">' + svg(GLYPH.close) + '</button>';
		var pv = !!r.preview, bar = phone() || pv;
		return '<div class="ldpw-detail ldpw-rw">' + (bar ? '' : '<b id="ldpw-title" class="ldpw-sr">' + esc(t('Settings')) + '</b>') + (bar ? '<div class="ldpw-bar">' +
				'<div class="ldpw-ttl"><b id="ldpw-title" tabindex="-1">' + esc(t(pv ? 'Preview as Reader' : 'Settings')) + '</b></div>' +
				(pv ? '<button type="button" class="ldpw-blue" data-act="endpreview" data-f="act:endpreview">' + esc(t('Done')) + '</button>' : '') + (phone() && !pv ? shut : '') + '</div>' : '') + 
				(pv ? '<p class="ldpw-rw-pvnote">' + esc(t('Your choices won\'t be saved.')) + '</p>' : '') +
			'<div class="ldpw-scroll">' +
				(r.oneSide && r.oneSide() ? '' : '<p class="ldpw-rw-group">' + esc(t('Appearance')) + '</p>' + looks) + 
				'<p class="ldpw-rw-group">' + esc(t('Text size')) + (sizeAway ? '<button type="button" class="ldpw-rw-sizename is-away" data-rrest="1" data-f="rsize:0" aria-label="' + esc(t('Reset text size')) + '" title="' + esc(t('Reset text size')) + '">' + esc(sizeName) + '</button>' : '<span class="ldpw-rw-sizename" data-rname>' + esc(sizeName) + '</span>') + '</p>' + stepper +
				(phone() && window.architraveTopBar ? '<p class="ldpw-rw-group">' + esc(t('Top bar')) + '</p><div class="ldpw-rw-looks ldpw-rw-two" role="radiogroup" aria-label="' + esc(t('Top bar')) + '">' + [['hide', t('Hide on scroll')], ['show', t('Always show')]].map(function (o) {
					var on = o[0] === window.architraveTopBar.get();
					return '<button type="button" class="ldpw-rw-look' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-seg="rtopbar" data-v="' + o[0] + '" data-f="seg:rtopbar:' + o[0] + '">' + esc(o[1]) + '</button>';
				}).join('') + '</div>' : '') +
				rows +
				(function () { 
					var cp = r.canCopy() ? '<button type="button" class="ldpw-rw-row" data-rcopy data-f="rcopy"><span class="ldpw-rw-nm">' + esc(t(readerCopied ? 'Link Copied' : 'Copy Style Link')) + '</span></button>' +
						(readerLink ? '<label class="ldpw-rw-link"><span>' + esc(t('Copy this link:')) + '</span><input type="text" readonly value="' + esc(readerLink) + '" data-f="rlink" aria-label="' + esc(t('Style link')) + '"></label>' : '') : ''; 
					var ks = !phone() && document.getElementById('shortcuts-sheet') ? '<button type="button" class="ldpw-rw-row ldpw-rw-keys" data-shortcuts-open aria-haspopup="dialog" data-f="rkeys"><span class="ldpw-rw-nm">' + esc(t('Keyboard shortcuts')) + '</span><kbd aria-hidden="true">?</kbd></button>' : '';
					return cp || ks ? '<div class="ldpw-rw-rows ldpw-rw-sep">' + cp + ks + '</div>' : '';
				}()) +
			'</div></div>';
	}
	function readerClick(b) {
		var r = host.reader;
		if (b.getAttribute('data-act') === 'endpreview') { hide(); try { window.close(); } catch (e) {  }
			setTimeout(function () { var u = new URL(window.location.href); u.searchParams.delete('ldp-as-reader'); window.location.href = u.toString(); }, 150); return true; }
		if (b.hasAttribute('data-shortcuts-open')) { var sqb = [].filter.call(document.querySelectorAll('[data-reading-panel-open]'), function (x) { return x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'; })[0] || null;
			hide(); if (window.ArchitraveShortcuts) window.ArchitraveShortcuts.open(sqb); return true; }
		if (b.hasAttribute('data-rrest')) { if (r.sizeRest) r.setSize(r.sizeRest()); render('[data-rrange]'); return true; } 
		if (b.getAttribute('data-seg') === 'rtopbar') { if (window.architraveTopBar) window.architraveTopBar.set(b.getAttribute('data-v')); render('[data-seg="rtopbar"][data-v="' + b.getAttribute('data-v') + '"]'); return true; }
		if (b.getAttribute('data-seg') === 'rside') { var sdF = '[data-seg="rside"][data-v="' + b.getAttribute('data-v') + '"]'; r.setSide(b.getAttribute('data-v')); render(sdF);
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
	
	function syncAttrs(x, y) {
		for (var i = x.attributes.length - 1; i >= 0; i--) { var n = x.attributes[i].name; if (!y.hasAttribute(n)) x.removeAttribute(n); }
		for (var j = 0; j < y.attributes.length; j++) { var a = y.attributes[j]; if (x.getAttribute(a.name) !== a.value) x.setAttribute(a.name, a.value); }
		if (x.tagName === 'INPUT' && (x !== document.activeElement || (x.type === 'range' && !holding))) {  var v = y.getAttribute('value'); if (v !== null && x.value !== v) x.value = v; if (x.type === 'checkbox' || x.type === 'radio') x.checked = y.hasAttribute('checked'); }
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
	var settleUntil = 0, settleTimer = 0, settleFocus;
	
	function focusSeen(q) {
		var qs = [].concat(q);
		for (var i = 0; i < qs.length; i++) { var all = win.querySelectorAll(qs[i]); for (var j = 0; j < all.length; j++) if (all[j].getClientRects().length) return all[j]; }
		return null;
	}
	function canTake(f) { return f && f.disabled && f.closest && f.closest('.ldpw-menu') ? f.closest('.ldpw-menu').querySelector('[data-pick]:not([disabled])') || f : f; }
	var sideObs = null, sideF;
	function sideWatch(f) {
		sideF = f; if (sideObs || !window.MutationObserver) return;
		sideObs = new MutationObserver(function () { var f = sideF; sideF = undefined; if (open && RD()) render(f && win.contains(document.activeElement) ? f : undefined); }); 
		[].forEach.call(document.querySelectorAll('[data-quire-modes="palette"]'), function (p) { sideObs.observe(p, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] }); });
	}
	function render(focus) {
		paintFlush(); 
		if (!win) return;
		if (dockOn) dockSides();
		var wait = settleUntil - Date.now();
		if (wait > 0) { if (focus !== undefined) settleFocus = focus; clearTimeout(settleTimer); settleTimer = setTimeout(function () { var f = settleFocus, a = document.activeElement; settleFocus = undefined; settleUntil = 0; if (f && a && a !== document.body && ![].concat(f).some(function (q) { return a.matches(q); })) f = undefined;  render(f); }, wait); return; }
		if (RD()) {
			var had0 = document.activeElement && win.contains(document.activeElement) ? document.activeElement.getAttribute('data-f') : null;
			win.classList.add('is-reader'); win.classList.toggle('is-phone', phone()); win.classList.remove('is-list'); applyPrefs(); win.classList.add('is-noside');
			var rWas = {}; win.querySelectorAll('.ldpw-seg').forEach(function (g) { var k = g.querySelector('[data-seg]'); if (k) rWas[k.getAttribute('data-seg')] = g.style.getPropertyValue('--i'); });
			patchInto(win, readerHTML() + (phone() ? '<div class="ldpw-grab" aria-hidden="true"></div>' : ''));
			var rMoved = []; win.querySelectorAll('.ldpw-seg').forEach(function (g) { var k = g.querySelector('[data-seg]'), now = g.style.getPropertyValue('--i'), was = k ? rWas[k.getAttribute('data-seg')] : undefined; if (was !== undefined && was !== now) { g.style.setProperty('--i', was); rMoved.push(function () { g.style.setProperty('--i', now); }); } });
			if (rMoved.length) { void win.offsetWidth; rMoved.forEach(function (f) { f(); }); }
			var f0 = focus ? focusSeen(focus) : had0 ? win.querySelector('[data-f="' + had0 + '"]') : null;
			f0 = canTake(f0);
			if (f0) f0.focus({ preventScroll: true });
			return;
		}
		var small = phone(), pageKey = function () { return [current().id, role, fontFor, inArea(), editing && !editInline() ? editing : '', showChanges, showVersions].join('|'); }; 
		if (!showVersions && !comparing && St() && St().previewing()) St().previewVersion(null); 
		if (!menu) { menuQ = ''; menuIndex = null; }
		MENU = {}; STOP = {}; viewsMenu();
		var a = document.activeElement, had = a && win.contains(a) ? a.getAttribute('data-f') : null;
		var sc = win.querySelector('.ldpw-scroll'), top = sc ? sc.scrollTop : 0;
		win.classList.toggle('is-phone', small);
		win.classList.toggle('is-list', small && phoneList); if (small && open) sheetSize(); 
		applyPrefs();
		var wasSeg = {}, wasSw = {};
		win.querySelectorAll('.ldpw-seg').forEach(function (g) { var k = g.querySelector('[data-seg]'); if (k) wasSeg[k.getAttribute('data-seg')] = g.style.getPropertyValue('--i'); });
		win.querySelectorAll('.ldpw-tog[data-f]').forEach(function (x) { wasSw[x.getAttribute('data-f')] = x.getAttribute('aria-checked'); });
		patchInto(win, sideHTML() + detailHTML() + (asking ? sheetHTML() : '') + cmdHTML() + (small ? '<div class="ldpw-grab" aria-hidden="true"></div>' : ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'].map(function (d) { return '<div class="ldpw-rz' + (d.length > 1 ? ' is-c' : '') + '" data-dir="' + d + '" aria-hidden="true"></div>'; }).join(''))); 
		alignSliders();
		var moved = [];
		win.querySelectorAll('.ldpw-seg').forEach(function (g) { var k = g.querySelector('[data-seg]'), now = g.style.getPropertyValue('--i'), was = k ? wasSeg[k.getAttribute('data-seg')] : undefined; if (was !== undefined && was !== now) { g.style.setProperty('--i', was); moved.push(function () { g.style.setProperty('--i', now); }); } });
		win.querySelectorAll('.ldpw-tog[data-f]').forEach(function (x) { var now = x.getAttribute('aria-checked'), was = wasSw[x.getAttribute('data-f')]; if (was !== undefined && was !== now) { x.setAttribute('aria-checked', was); moved.push(function () { x.setAttribute('aria-checked', now); }); } });
		if (moved.length) { void win.offsetWidth; moved.forEach(function (f) { f(); }); }
		if (dockOn && dkG && dockGeom().W !== dkG.W) dockLayout(); 
		if (current().id === SITE_LAYOUT) dockSpares(); else if (dkFrames.length > 1) dockDrop();
		[].forEach.call(win.querySelectorAll('.ldpw-nav[data-sec="' + SITE_LAYOUT + '"]'), function (n) { n.classList.toggle('is-waiting', navPicked()); });
		var page = pageKey(); sc = win.querySelector('.ldpw-scroll');
		if (lastPage && page !== lastPage) tabTop[lastPage] = top;
		if (sc) sc.scrollTop = page === lastPage ? top : (tabTop[page] || 0);
		lastPage = page; dirty = false;
		var hxf = win.querySelector('[data-hex]'); if (hexBad && hxf && hexBad.k === editing) { hxf.value = hexBad.v; cnotePaint('', true); } else hexBad = null; 
		rovingFix();
		placeMenu();
		markChanged();
		var f = cmd ? win.querySelector('[data-cmdq]') : asking ? win.querySelector('#ldpw-ask-field, [data-act="goback"], [data-act="ask-go"]') : focus ? focusSeen(focus) : had ? win.querySelector('[data-f="' + had + '"]') : null;
		f = canTake(f);
		if (f) { f.focus({ preventScroll: true }); if (f.id === 'ldpw-ask-field' && f.select) f.select(); } 
	}
	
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
			if (k === 'effects') k = p; 
			if (sec) secs[sec] = 1;
			var sel = k === 'colours' ? '[data-edit="colours.{side}.' + p.split('.').pop() + '"]' : k === 'roles' ? '[data-role="' + p.split('.')[1] + '"]' : '[data-set="' + k + '"], [data-onoff="' + k + '"], [data-menu="' + k + '"], [data-stop="' + k + '"], [data-look="' + k + '"], [data-level="' + k + '"], [data-pair="' + k + '"]';
			if (k === 'roles') sel += ', [data-stop="' + p + '"], [data-rset="' + p.split('.').pop() + '"]' + (p.split('.').pop() === 'font' ? ', [data-font="' + p.split('.')[1] + '"]' : ''); 
			win.querySelectorAll('.ldpw-scroll :is(' + sel + ')').forEach(function (el) {
				if (el.hasAttribute('data-rset') && p.split('.')[1] !== role) return; 
				var r = el.closest('.ldpw-r'); if (r) r.classList.add('is-changed'); else if (el.classList.contains('ldpw-rtab')) el.classList.add('is-changed');
			});
		});
		win.querySelectorAll('.ldpw-nav[data-sec]').forEach(function (n) { n.classList.toggle('is-changed', !!secs[n.getAttribute('data-sec')]); });
	}
	function changed() {
		if (!open) { if (primed && win) { win.classList.remove('is-primed'); win.hidden = true; } primed = false; primeSoon(); return; }
		var a = document.activeElement;
		if (holding || cmd || (a && win.contains(a) && a.matches('input[type="text"], input:not([type])'))) { dirty = true; return; }
		if (frame) return;
		frame = requestAnimationFrame(function () { frame = 0; render(); });
	}
	function placeMenu(keep) {
		var m = win && win.querySelector('.ldpw-menu'), b = m && [].filter.call(win.querySelectorAll('[data-menu="' + menu + '"]'), function (x) { return x.getClientRects().length; })[0]; 
		if (!m || !b) return;
		
		var W = win.getBoundingClientRect(), bar = document.getElementById('wpadminbar'), S = { top: bar && getComputedStyle(bar).position === 'fixed' ? Math.max(0, bar.getBoundingClientRect().bottom) : 0, bottom: window.innerHeight };  m.style.position = 'fixed'; m.style.maxHeight = Math.round(S.bottom - S.top - 16) + 'px';
		var w = { top: 0, left: 0, right: document.documentElement.clientWidth }, r = b.getBoundingClientRect(), h = m.offsetHeight;
		var top = r.bottom - w.top + 4, floor = S.bottom - 8, ceil = S.top + 8;
		var up = r.top - w.top - h - 4, side = m.getAttribute('data-side');
		if (keep && side === 'above' && up >= ceil) top = up; 
		else if (keep && side === 'below' && top + h <= floor) {  }
		else if (top + h > floor) { top = up >= ceil ? up : Math.max(ceil, floor - h); m.setAttribute('data-side', 'above'); } 
		else m.setAttribute('data-side', 'below');
		m.style.top = Math.round(top) + 'px';
		var more = function () { m.classList.toggle('is-more', m.scrollHeight - m.scrollTop - m.clientHeight > 4); }; m.onscroll = more; more();
		if (r.left - W.left < W.width / 3) { m.style.left = Math.round(Math.max(8 - (w.left - W.left), r.left - w.left)) + 'px'; m.style.right = 'auto'; } 
		else { m.style.right = Math.round(Math.min(w.right - r.right, Math.max(8, w.right - 8 - m.offsetWidth))) + 'px'; m.style.left = 'auto'; } 
	}
	
	function textColumn() {
		var sel = ['.single-post-article', '.wp-block-post-content', '.entry-content', 'main .wp-block-post-template', 'main .wp-block-query'];
		for (var i = 0; i < sel.length; i++) {
			var els = document.querySelectorAll(sel[i]);
			for (var j = 0; j < els.length; j++) { var r = els[j].getBoundingClientRect(); if (r.width >= 240 && r.height > 0 && !(win && win.contains(els[j]))) return textInside(els[j], r); }
		}
		return null;
	}
	function textInside(el, box) {
		var lines = el.querySelectorAll('p, h1, h2, h3, h4, h5, h6'), seen = {}, best = null;
		for (var i = 0; i < lines.length && i < 60; i++) {
			if (lines[i].matches('.alignfull, .alignwide') || lines[i].closest('figure, table')) continue;
			var r = lines[i].getBoundingClientRect(); if (r.width < 120 || !r.height) continue;
			var k = Math.round(r.left / 4) + '|' + Math.round(r.right / 4); 
			var c = seen[k] || (seen[k] = { n: 0, left: r.left, right: r.right }); c.n++;
			if (!best || c.n > best.n || (c.n === best.n && c.right - c.left < best.right - best.left)) best = c; 
		}
		if (!best || best.right - best.left < 240) return box;
		return { left: best.left, right: best.right, width: best.right - best.left, top: box.top, bottom: box.bottom, height: box.height };
	}
	var pressAt = 0;
	function place() {
		if (!win) return;
		if (phone()) { if (dockOn) dockClose(); ['left', 'top', 'bottom', 'width', 'max-height'].forEach(function (k) { win.style.removeProperty(k); }); sheetSize(); return; }
		if (open && !RD()) {
			if (dockOn && !holding && !dockFit()) dockClose();
			else if (!dockOn && dockWanted() && dockFit()) dockOpen();
		}
		win.classList.toggle('is-card', cardOn());
		if (dockOn) { var dg = dockGeom(); frameAt(window.innerWidth - DOCK_W, dg.roof, DOCK_W, Math.round(window.innerHeight - dg.roof) + 'px', ''); dockLayout(); return; } 
		var iw = window.innerWidth, ih = window.innerHeight, bar = document.getElementById('wpadminbar');
		var roof = 8 + (bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0);
		var wasNarrow = narrow; narrow = false;
		var w = Math.min(RD() ? 448 : (prefs.noSide || STEP1 ? 0 : Math.max(150, Math.min(260, +prefs.sideW || 200))) + (+prefs.pageW || (STEP1 ? 480 : 448)), iw - 16), h = ih - roof - 8; 
		var r = door && door.getBoundingClientRect && door.getClientRects().length ? door.getBoundingClientRect() : { top: ih - 16, bottom: ih - 16, right: iw - 16 };
		var left = Math.max(8, Math.min(iw - w - 8, r.right - w));
		var below = r.top <= ih / 2, top = below ? r.bottom + 8 : roof;
		if (door && door.getAttribute && door.getAttribute('data-docked') === 'menu' && below) { left = Math.max(8, iw - 16 - w); top = r.bottom + 10; } 
		top = Math.max(roof, Math.min(ih - 320 - 8, top));
		h = below ? ih - top - 8 : Math.max(320, r.top - 8 - roof); 
		var pl = door && door.getAttribute && !door.hasAttribute('data-docked') ? door.getAttribute('data-place') : '';
		if (pl && pl !== 'auto' && door.classList && door.classList.contains('architrave-panel-opener')) {
			h = ih - roof - 8;
			left = /left/.test(pl) ? r.left : /center/.test(pl) ? r.left + r.width / 2 - w / 2 : r.right - w;
			left = Math.max(8, Math.min(iw - w - 8, left));
			top = /^bottom/.test(pl) ? r.bottom - h : /^top/.test(pl) ? r.top : r.top + r.height / 2 - h / 2;
			top = Math.max(roof, Math.min(ih - 8 - h, top));
		}
		var card = cardOn(); 
		if (card) { w = Math.min(DOCK_W, iw - 16); left = Math.max(8, iw - w - FLOAT_EDGE); top = roof + FLOAT_EDGE - 8; h = ih - top - FLOAT_EDGE; }
		if (prefs.x !== null && prefs.y !== null) { left = Math.max(8, Math.min(+prefs.x, iw - w - 8)); top = Math.max(roof, Math.min(+prefs.y, ih - 120)); h = ih - top - 8;
			if (card) { top = Math.max(roof, Math.min(top, ih - FLOAT_EDGE - Math.min(480, ih - roof - FLOAT_EDGE))); h = ih - top - FLOAT_EDGE; } } 
		if (prefs.h && !RD() && !card) h = Math.max(320, Math.min(+prefs.h, ih - top - 8));
		if (!RD() && (prefs.x === null || prefs.y === null)) {
			var col = textColumn();
			if (col) {
				var page = card ? w : +prefs.pageW || (STEP1 ? 480 : 448), tries = [[w, left], [w, FLOAT_EDGE], [w, iw - 8 - w]];
				if (!prefs.noSide && !keepSide) tries.push([page, Math.max(8, Math.min(iw - 8 - page, left + w - page))], [page, 8], [page, iw - 8 - page]);
				var clear = tries.filter(function (c) { return c[1] >= 8 && c[1] + c[0] <= iw - 8 && (c[1] + c[0] <= col.left - 12 || c[1] >= col.right + 12); })[0];
				if (clear) { narrow = clear[0] < w; w = clear[0]; left = clear[1]; }
				else if (!card && left + w > col.left && left < col.right) left = col.left - 8 >= iw - 8 - col.right ? 8 : iw - 8 - w; 
			}
		}
		if (narrow !== wasNarrow) { applyPrefs(); if (win.querySelector('.ldpw-bar')) setTimeout(function () { if (win) render(); }, 0); } 
		if (RD()) {
			var rFoot = door && door.closest ? door.closest('.rail-foot') : null, more = rFoot ? rFoot.querySelector(rFoot.classList.contains('has-search') ? '.sidebar-search' : '.rail-more-trigger') : null; 
			var mb = more && more.getClientRects().length ? more.getBoundingClientRect() : null, bc = document.body.classList;
			var inBar = bc.contains('has-frame') && (bc.contains('nav-top') || bc.contains('nav-bottom')), gap = inBar ? 4 : 8, rw = 259, aTop = r.top, aBot = r.bottom;
			if (mb && !inBar) { var lf = Math.min(mb.left, r.left); rw = Math.round(Math.max(mb.right, r.right) - lf); left = lf; aTop = mb.top; }
			else { if (rFoot) { var fb = rFoot.getBoundingClientRect(); aTop = fb.top; aBot = fb.bottom; } left = r.right - rw; }
			rw = Math.min(rw, iw - 16); left = Math.max(8, Math.min(iw - rw - 8, left));
			if (aTop < ih / 2) { top = Math.max(roof, aBot + gap); frameAt(left, top, rw, 'auto', Math.round(ih - top - 8) + 'px'); return; }
			if (rFoot && !inBar && open) { document.body.setAttribute('data-aa-open', ''); aaSet = true; } 
			var foot = pl && pl !== 'auto' ? Math.min(ih - 8, r.bottom) : aTop - gap;
			frameAt(left, roof, rw, 'auto', Math.round(foot - roof) + 'px');
			win.style.top = 'auto'; win.style.bottom = Math.round(ih - foot) + 'px'; return;
		}
		frameAt(left, top, w, Math.round(h) + 'px', '');
	}
	function frameAt(left, top, w, h, maxH) { var st = win.style; st.bottom = ''; st.left = Math.round(left) + 'px'; st.top = Math.round(top) + 'px'; st.width = Math.round(w) + 'px'; st.height = h; st.maxHeight = maxH; }
		function dockAll() {} function dockMenuHTML() {} function dockWear() {} function dockMenuBack() {} function dockMenuToggle() {} function dockAble() {} function dockWanted() {} function pageDoc() {} function sizeFits() {} function anyFits() {} function dockFit() {} function dockGeom() {} function inPage() {} function rectOf() {} function dockSrc() {} function dockBuild() {} function dockSides() {} function lineRoom() {} function lineFit() {} function dockLayout() {} function dockScroller() {} function dkKid() {} function dockAnchorOf() {} function dkPath() {} function dkFind() {} function dockAnchorTo() {} function dockSoon() {} function dockMirror() {} function dockGround() {} function dockWatch() {} function dockLoaded() {} function dockShown() {} function dockInert() {} function dockArm() {} function dockFail() {} function dockWire() {} function navPos() {} function dockHear() {} function dockSpare() {} function dockSpares() {} function dockDrop() {} function dockAsk() {} function dockOpen() {} function dockClose() {} function dockToggle() {} function dockWake() {} function dockStill() {} function dockHold() {} var DOCK_HEAD, DOCK_MIN, DOCK_PAGE, FLOAT_EDGE, DOCK_W0, DOCK_W, dkMenu, dkSplit, dockOn, dkFailed, dkStage, dkBox, dkFrame, dkFoot, dkReady, dkTimer, dkTurn, navBad, dkFrames, dkG, dkWrote, dkOut, dkIn, dkRaf, dkAnchor, dkSrc, DK_SKIP, DK_HEAD, dkSize, dkLine, dkLineSig, dkLineOn, DK_LEAST, DK_GROUND, dkInert, dkSleep, dkStill;
	
	var morph = (function () {
		var layer = null, glow = null, live = false, timers = [], at = { x: 0, y: 0 }, K = 0.5, G = 4.4;
		function spring(zeta, n) { var w = 2 * Math.PI * 1.1, wd = w * Math.sqrt(1 - zeta * zeta), pts = [];
			for (var i = 0; i <= n; i++) { var s = i / n * 1.25; pts.push((1 - Math.exp(-zeta * w * s) * (Math.cos(wd * s) + zeta * w / wd * Math.sin(wd * s))).toFixed(4)); }
			pts[pts.length - 1] = '1'; return 'linear(' + pts.join(', ') + ')'; }
		var SNAPPY = spring(0.72, 60), EASE = 'cubic-bezier(.45,0,.25,1)';
		var GE = 0.5;
		function lit() { return !!door && door.getAttribute && door.getAttribute('data-aurora') === 'true' && door.getAttribute('data-docked') !== 'slot' && door.getAttribute('data-docked') !== 'menu'; } 
		function band() { return 'linear-gradient(90deg, ' + (BANDS[door && door.getAttribute && door.getAttribute('data-band')] || BANDS.dusk)[1] + ')'; }
		function can() { return !phone() && !dockOn && !!Element.prototype.animate && !still() && !!door && !!door.getClientRects && door.getClientRects().length > 0 && !door.hasAttribute('data-docked') && !door.closest('.wp-block-navigation, nav'); }
		function make(colour) {
			if (!document.getElementById('ldpw-goo')) { var h = document.createElement('div'); h.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><filter id="ldpw-goo" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="11" result="b"/><feColorMatrix in="b" mode="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 30 -12" result="m"/><feFlood flood-color="#2c2c2e"/><feComposite in2="m" operator="in"/></filter></defs></svg>'; document.body.appendChild(h.firstChild); }
			var fl = document.querySelector('#ldpw-goo feFlood'); fl.setAttribute('flood-color', colour); fl.style.floodColor = colour; 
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
				panel: { left: px(P.left + GE), top: px(P.top + GE), width: px(P.width - 2 * GE), height: px(P.height - 2 * GE), borderRadius: px(parseFloat(radius) || 0) } }; 
		}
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
				var gx = Math.max(0, p.left - bb.right, bb.left - p.right), gy = Math.max(0, p.top - bb.bottom, bb.top - p.bottom), gap = Math.sqrt(gx * gx + gy * gy);
				var far = Math.max(0, Math.min(1, (gap - 40) / 200)), gone = 1 - 0.65 * far, small = 'scale(' + (1 - 0.45 * far).toFixed(2) + ')'; 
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
			kids[0].style.opacity = '0'; 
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
		function carried(on) {
			if (!win || !lit()) return; win.style.setProperty('--ldpw-band', band()); win.classList.toggle('is-lit-carried', on);
			if (on) { makeGlow(); glow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }); }
			else if (glow && !glow.hidden && !win.classList.contains('has-door-light')) { var g = glow, a = g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-in', fill: 'forwards' }); a.finished.then(function () { g.hidden = true; a.cancel(); }, function () {}); }
		}
		return { can: can, open: openIt, close: closeIt, carried: carried, live: function () { return live; }, lit: lit, band: band };
	}());
	var primed = false, primeT = 0;
	function primeSoon() { clearTimeout(primeT); primeT = setTimeout(function () { (window.requestIdleCallback || function (f) { return setTimeout(f, 50); })(function () { prime(); }, { timeout: 2000 }); }, 1000); }
	function prime() {
		if (open || primed || !host || leaving) return; 
		ensureWin(); asking = false; phoneList = true; editing = null; menu = null; cmd = null;
		render(); primed = true;
		win.classList.add('is-primed'); win.hidden = false; place(); 
	}
	function show(from) {
		door = from || door;
		ensureWin();
		showNow();
		if (!RD() && !TRY() && St() && St().loadVersions) St().loadVersions().then(function () { if (open) render(); });
	}
	var sheetH = 'half'; 
	function sheetSize() { if (!win || !phone()) return; if ((RD() || phoneList) && sheetH !== 'full') { win.style.removeProperty('height'); return; } win.style.setProperty('height', (sheetH === 'half' ? 60 : 92) + 'dvh'); }  
	var leaving = null;
	function sheetSlides() { return phone() && !!win.animate && !still(); }
	function sheetStay() { if (!leaving) return; var a = leaving; leaving = null; a.cancel(); win.style.removeProperty('pointer-events'); } 
	function sheetLeave() {
		win.style.pointerEvents = 'none'; 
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
			if (!moved) { sheetH = sheetH === 'half' ? 'full' : 'half'; return sheetSize(); } 
			if (v > 0.9 || h < window.innerHeight * .3) { sheetH = 'half'; win.style.removeProperty('transition'); return hide(); } 
			sheetH = v < -0.6 ? 'full' : v > 0.4 ? 'half' : (h > window.innerHeight * .72 ? 'full' : 'half'); sheetSize();
		}
		win.addEventListener('pointermove', move); win.addEventListener('pointerup', up); win.addEventListener('pointercancel', up);
	}
	var hand = null;
	function railOf(el) { var p = el && el.parentNode; return p && p.classList && (p.classList.contains('ldpw-rail') || p.classList.contains('ldpw-rw-rail')) ? p : null; }
	function railAt(el) { var r = railOf(el); if (r && !(hand && hand.el === el && hand.on)) r.style.setProperty('--f', String(+el.max ? +el.value / +el.max : 0)); }
	function railInput(t) { var r = t && t.closest && t.closest('.ldpw-rail, .ldpw-rw-rail'), el = r && r.querySelector('input[type="range"]'); return el && !el.disabled ? el : null; }
	function handStart(e) {
		var el = railInput(e.target), rail = railOf(el); if (!rail || e.button || hand) return; 
		var b = rail.getBoundingClientRect(), way = b.width - 24, at = b.left + 12 + way * (parseFloat(rail.style.getPropertyValue('--f')) || 0), on = Math.abs(e.clientX - at) <= 12, off = on ? e.clientX - at : 0; 
		if (way <= 0) return;
		hand = { el: el, rail: rail, id: e.pointerId, key: el.getAttribute('data-f'), x: e.clientX, y: e.clientY, v: el.value, knob: on, go: false, on: false, to: function (x) { return Math.max(0, Math.min(1, (x - off - b.left - 12) / way)); } };
		if (e.pointerType !== 'touch') { handTake(); if (!on) handStep(e.clientX); } 
	}
	function handTake() {
		var h = hand; h.go = true; holding = true; dockHold(true);
		h.el.focus({ preventScroll: true });
		try { h.rail.setPointerCapture(h.id); } catch (x) {  }
	}
	function handHere() { 
		var h = hand; if (h.el.isConnected) return true;
		var el = [].filter.call(win.querySelectorAll('input[type="range"][data-f="' + h.key + '"]'), function (x) { return x.getClientRects().length; })[0];
		if (!el || !railOf(el)) { hand = null; holding = false; dockHold(false); return false; }
		h.el = el; h.rail = railOf(el); try { h.rail.setPointerCapture(h.id); } catch (x) {  } return true;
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
		hand.rail.classList.add('is-held'); 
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
	function handOwn(e) { if (railInput(e.target)) e.preventDefault(); } 
	document.addEventListener('pointermove', handMove, true);
	['pointerup', 'pointercancel'].forEach(function (ty) { document.addEventListener(ty, handEnd, true); });
	window.addEventListener('blur', function () { handEnd(); });
	document.addEventListener('mousedown', handOwn, true);
	function ensureWin() {
		if (!win) {
			win = document.createElement('div');
			win.id = 'ldp-window';
			win.setAttribute('role', 'dialog');
			win.setAttribute('aria-label', 'Vibetiles'); 
			win.hidden = true;
			win.addEventListener('click', onClick);
			win.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest('.ldpw-tile[data-style], .ldpw-tile[data-rstyle]'); if (b) warmFaces(b.getAttribute('data-style') || b.getAttribute('data-rstyle'), true); }, { passive: true }); 
			win.addEventListener('keydown', onKey);
			win.addEventListener('input', onInput);
			win.addEventListener('input', function (e) { var el = e.target; if (!RD() || !el.matches || !el.matches('[data-rrange]')) return; railAt(el); var r = host.reader, id = r.sizes()[+el.value]; if (id && id !== r.size()) { r.setSize(id); sound('tick'); } var n = r.sizeName ? r.sizeName(id) || '' : ''; n = t(n === 'Default' ? 'Normal' : n); el.setAttribute('aria-valuetext', n); var nm = win.querySelector('.ldpw-rw-sizename'); if (nm) nm.textContent = n; });
			win.addEventListener('change', function (e) { if (RD() && e.target.matches && e.target.matches('[data-rrange]')) render('[data-rrange]'); });
			if (window.ResizeObserver) { var fitW = 0; new ResizeObserver(function () { var w = win.clientWidth; if (w !== fitW) { fitW = w; rowFitSoon(); } }).observe(win); } 
			win.addEventListener('click', function (e) { var r = e.target; if (!r.matches || !r.matches('input[data-stop="radius"]') || !STOP.radius || !STOP.radius.theme || r.disabled) return; var m = STOP.radius.stops.map(function (x) { return x.id; }).indexOf('medium'); if (+r.value === m) STOP.radius.set('medium'); });
			win.addEventListener('change', onChange);
			win.addEventListener('copy', function (e) { if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-hex')) flashCopied(); });
			win.addEventListener('contextmenu', function (e) { var tl = e.target.closest && e.target.closest('[data-style]'); if (!tl) return; e.preventDefault(); menu = 'tile:' + tl.getAttribute('data-style'); render('.ldpw-menu button:not([disabled])'); });
			win.addEventListener('pointerdown', sortDown); 
			win.addEventListener('click', function (e) { if (justSorted) { e.stopPropagation(); e.preventDefault(); } }, true);
			var carry = null, lastDown = { t: 0, what: '' };
			win.addEventListener('pointerdown', function (e) {
				if (phone() || dockOn || RD() || e.button !== 0 || !e.target.closest) return; 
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
			win.addEventListener('pointerup', drop); win.addEventListener('pointercancel', drop); win.addEventListener('lostpointercapture', drop); 
			win.addEventListener('pointerdown', function (e) {
				if (!e.target.hasAttribute || !e.target.hasAttribute('data-grip')) return;
				e.preventDefault(); var left = win.getBoundingClientRect().left, total = win.getBoundingClientRect().width, g = e.target, gone = false; g.setPointerCapture(e.pointerId); g.classList.add('is-on'); win.classList.add('is-siding'); 
				var mv = function (ev) {
					if (gone) return;
					var want = ev.clientX - left;
					if (want < 110) { gone = true; up(); prefs.pageW = Math.round(total - (+prefs.sideW || 200)); sideToggle(); return; }
					prefs.sideW = Math.max(150, Math.min(260, total - 400, Math.round(want))); prefs.pageW = Math.round(total - prefs.sideW);
					win.style.setProperty('--ldpw-sidew', prefs.sideW + 'px'); place();
				};
				var up = function () { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); g.removeEventListener('lostpointercapture', up); g.classList.remove('is-on'); win.classList.remove('is-siding'); savePrefs(); };
				g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up); g.addEventListener('lostpointercapture', up); 
			});
			win.addEventListener('dblclick', function (e) {
				if (e.target.hasAttribute && e.target.hasAttribute('data-grip')) { var tw = win.getBoundingClientRect().width; prefs.sideW = 200; prefs.pageW = Math.max(400, Math.round(tw - 200)); savePrefs(); place(); return; } 
				var ri = e.target.matches && e.target.matches('input[type="range"]') ? e.target : railInput(e.target); if (ri) toRest(ri); 
			});
			win.addEventListener('pointerdown', sheetPull);
			win.addEventListener('pointerover', function (e) { var r = e.target.closest && e.target.closest('.ldpw-r[data-mark]'); if (r) marksShow(r.getAttribute('data-mark')); else marksHide(); });
			win.addEventListener('pointerleave', marksHide);
			ownerPointers();
			win.addEventListener('pointerdown', function (e) { if (e.target.matches && e.target.matches('input[type="range"]')) { holding = true; dockHold(true); } else handStart(e); });
			win.addEventListener('focusout', function () { setTimeout(function () { if (open && dirty && !holding) render(); }, 0); });
			document.body.appendChild(win);
			if (St() && St().watch) St().watch(changed);
		}
	}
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
		if (!RD() && dockWanted()) dockOpen(); 
		var firstF = RD() ? (phone() ? '#ldpw-title' : '.ldpw-rw-look.is-on') : ['.ldpw-nav.is-on', '.ldpw-nav']; 
		if (ready) { var f0 = focusSeen(firstF); if (f0) f0.focus({ preventScroll: true, focusVisible: false }); }  else render(firstF);
		readerModal();
		place();
		var morphs = morph.can(); if (morphs) morph.open(); 
		setTimeout(lap, morphs ? 420 : 160); 
		setTimeout(function () { (window.requestIdleCallback || function (f) { return setTimeout(f, 50); })(warmShown, { timeout: 1000 }); }, morphs ? 420 : 160); 
		if (door && door.setAttribute) door.setAttribute('aria-expanded', 'true');
	}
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
	var aaSet = false; 
	function hide(keepFocus) {
		marksHide(); readerLink = ''; 
		if (aaSet) { aaSet = false; document.body.removeAttribute('data-aa-open'); }
		if (!win || !open) return;
		if (phone()) { showVersions = false; showChanges = false; } verFromList = false; 
		dockClose(false); 
		open = false; readerModal(); open = true; 
		var lp = document.querySelector('body > .ldpw-lap'); if (lp) lp.remove();
		sound('close');
		open = false; asking = false; menu = null; cmd = null; 
		if (St() && St().previewing()) { St().previewVersion(null); verSel = 'now'; }
		if (St() && !RD() && !TRY()) St().keepVersion(); 
		setTimeout(function () { (window.requestIdleCallback || function (f) { return setTimeout(f, 50); })(function () { prime(); }); }, 700); 
		if (morph.can() && morph.live()) morph.close(function () { if (!open) { win.hidden = true; zoomPage(); } }); else { if (door && door.style) { door.style.visibility = ''; door.style.opacity = ''; } if (sheetSlides()) sheetLeave(); else { win.hidden = true; sheetSize(); zoomPage(); } } 
		if (door && door.setAttribute) { door.setAttribute('aria-expanded', 'false'); if (!keepFocus && door.focus) door.focus({ preventScroll: true }); }
		Array.prototype.forEach.call(document.querySelectorAll('[data-reading-panel-open][aria-expanded="true"]'), function (d) { d.setAttribute('aria-expanded', 'false'); });
	}
	['pointercancel', 'lostpointercapture'].forEach(function (ty) { document.addEventListener(ty, function (e) { if (holding && e.target && e.target.matches && e.target.matches('input[type="range"]')) { holding = false; dockHold(false); if (open) render(); } }, true); });
	window.addEventListener('blur', function () { if (typeof svEnd === 'function') svEnd(); if (holding) { holding = false; dockHold(false); if (open) render(); } });
	document.addEventListener('pointerup', function () { if (!holding) return; holding = false; dockHold(false); if (open && dirty) { settleUntil = Date.now() + 200; render(); } }); 
		function goBack() {} function ownShow() {} function setHex() {} function ownerKey() {} function ownerInput() {} function ownerChange() {} function ownerPointers() {} var ownTimer, ownDraft, numTimer, svEnd;
	function onClick(e) {
		var b0 = e.target.closest && e.target.closest('button');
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
		e.stopPropagation();
		if (cmd && e.target.hasAttribute && e.target.hasAttribute('data-cmdveil')) { cmd = null; render(); return; }
		var rp = !e.target.closest('button') && e.target.closest('[data-press]'); if (rp) { var rb = rp.querySelector('button[data-act="' + rp.getAttribute('data-press') + '"]'); if (rb) { rb.click(); return; } } 
		var b = e.target.closest('button');
		if (menu && !(e.target.closest && e.target.closest('.ldpw-menu')) && (!b || !b.hasAttribute('data-pick')) && !(b && b.getAttribute('data-menu') === menu)) { menu = null; if (!b) { render(); return; } }
		if (editing && editInline() && !(e.target.closest && e.target.closest('.ldpw-cpop, [data-edit]'))) { editing = null; if (!b || b.disabled) { render(); return; } render(); }
		if (!b || !win.contains(b) || b.disabled) return;
		var s = St(), act = b.getAttribute('data-act'); pressAt = Date.now(); pressF = b.getAttribute('data-f') || '';
		if (RD()) { sound('tap'); if (act === 'close') hide(); else readerClick(b); return; }
		ownerPressed(e, b, s, act);
	}
		function ownerPressed() {} function slid() {} function valOut() {} function afterPaint() {} function paintFlush() {} function onInput() {} function onChange() {} var paintNext, paintRaf, paintKey;
	function tabbable(root) { return [].slice.call(root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]')).filter(function (x) { return x.tabIndex >= 0 && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'; }); }
	function afterDoor() { var all = tabbable(document), i; for (i = 0; i < all.length; i++) { if (!win.contains(all[i]) && (door.compareDocumentPosition(all[i]) & 4) && !door.contains(all[i])) return all[i]; } return null; }
	document.addEventListener('keydown', function (e) { if (e.key !== 'Tab' || e.shiftKey || !open || !RD() || phone() || !win || document.activeElement !== door) return; var g = tabbable(win); if (g.length) { e.preventDefault(); g[0].focus(); } });
	var SPOT_AT = { 'top-left': [0, 0], 'top-right': [2, 0], left: [0, 1], right: [2, 1], 'bottom-left': [0, 2], 'bottom-center': [1, 2], 'bottom-right': [2, 2] };
	function spotTo(id, key) {
		var c = SPOT_AT[id], ax = /Left|Right/.test(key) ? 0 : 1, dir = /Right|Down/.test(key) ? 1 : -1, best = null, bd = 1e9;
		if (!c) return null;
		SPOTS.forEach(function (o) { var p = SPOT_AT[o], d = (p[ax] - c[ax]) * dir; if (d <= 0) return; var sc = d + Math.abs(p[1 - ax] - c[1 - ax]) * 10;  if (sc < bd) { bd = sc; best = o; } });
		return best ? win.querySelector('[data-spot="' + best + '"]') : null;
	}
	function onKey(e) {
		var rga = e.target && e.target.getAttribute && (e.target.hasAttribute('data-spot') ? 'data-spot' : e.target.hasAttribute('data-band') ? 'data-band' : ''); 
		if (rga && /^Arrow(Left|Right|Up|Down)$/.test(e.key)) { var sp7 = [].slice.call(win.querySelectorAll('[' + rga + ']')), si = sp7.indexOf(e.target), nx = rga === 'data-spot' ? spotTo(e.target.getAttribute('data-spot'), e.key) : sp7[(si + (/Right|Down/.test(e.key) ? 1 : sp7.length - 1)) % sp7.length]; e.preventDefault(); if (nx) { var nv = nx.getAttribute(rga); nx.click(); setTimeout(function () { var nf = win.querySelector('[' + rga + '="' + nv + '"]'); if (nf) nf.focus({ preventScroll: true }); }, 0); } return; }
		if (e.key === 'Tab') {
			var modal = win.querySelector('.ldpw-sheet, .ldpw-cmdk') || (RD() && phone() ? win : null); 
			if (modal) {
				var f = tabbable(modal); 
				if (!f.length) { e.preventDefault(); return; }
				var at = f.indexOf(document.activeElement);
				if (e.shiftKey && at <= 0) { e.preventDefault(); f[f.length - 1].focus(); return; }
				if (!e.shiftKey && (at === -1 || at === f.length - 1)) { e.preventDefault(); f[0].focus(); return; }
			}			
			else if (RD() && door && door.focus && document.contains(door)) {
				var g = tabbable(win), here = g.indexOf(document.activeElement);
				if (e.shiftKey && here === 0) { e.preventDefault(); door.focus(); return; }
				if (!e.shiftKey && here === g.length - 1) { var nx = afterDoor(); if (nx) { e.preventDefault(); nx.focus(); } return; }
			}
		}
		if (ownerKey(e)) return;
		if (cmd) {
			if (/^Arrow(Down|Up)$/.test(e.key)) { e.preventDefault(); var n = cmdResults().length; if (n) { cmd.sel = (cmd.sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; paintCmd(); } return; }
			if (e.key === 'Enter') { e.preventDefault(); pickCmd(cmd.sel); return; }
			if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); escStep(); return; } 
		}
		var b = e.target;
		if (RD() && b.getAttribute && b.getAttribute('role') === 'radio' && /^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(e.key)) {
			var grp = b.closest('[role="radiogroup"]'), rs = grp ? [].slice.call(grp.querySelectorAll('[role="radio"]')) : [], k = rs.indexOf(b), n2 = rs.length;
			if (n2) {
				var to = e.key === 'Home' ? 0 : e.key === 'End' ? n2 - 1 : (k + (/Left|Up/.test(e.key) ? n2 - 1 : 1)) % n2;
				e.preventDefault(); if (rs[to] !== b) rs[to].click(); else rs[to].focus();
			}
			return;
		}
		if (b.hasAttribute && b.hasAttribute('data-fontq') && e.key === 'ArrowDown') { 
			var fr = [].slice.call(win.querySelectorAll('.ldpw-scroll .ldpw-frow')).filter(function (x) { return x.getClientRects().length; });
			var to0 = fr.filter(function (x) { return x.getAttribute('aria-checked') === 'true'; })[0] || fr[0];
			if (to0) { e.preventDefault(); fr.forEach(function (x) { x.tabIndex = x === to0 ? 0 : -1; }); to0.focus(); to0.scrollIntoView({ block: 'nearest' }); }
			return;
		}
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
		if (b.hasAttribute && b.hasAttribute('data-seg') && /^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(e.key)) { 
			var all = [].slice.call(b.parentNode.querySelectorAll('[data-seg]')), m = all.length, j = all.indexOf(b), i = e.key === 'Home' ? 0 : e.key === 'End' ? m - 1 : (j + (/Left|Up/.test(e.key) ? m - 1 : 1)) % m;
			if (all[i]) { e.preventDefault(); if (all[i] !== b) all[i].click(); }
			return;
		}
		var mnu = b.closest && b.closest('.ldpw-menu');
		if (mnu && menu && (/^Arrow(Down|Up)$/.test(e.key) || (/^(Home|End)$/.test(e.key) && b.tagName !== 'INPUT'))) {
			var its = [].slice.call(mnu.querySelectorAll('button:not([disabled])')).filter(function (x) { return x.getClientRects().length; }), ia = its.indexOf(b), nn = its.length;
			if (nn) { e.preventDefault(); its[e.key === 'Home' ? 0 : e.key === 'End' ? nn - 1 : ia < 0 ? (e.key === 'ArrowDown' ? 0 : nn - 1) : (ia + (e.key === 'ArrowDown' ? 1 : nn - 1)) % nn].focus(); }
			return;
		}
		if (mnu && menu && e.key === 'Tab') { e.preventDefault(); var mk1 = menu; menu = null; render('[data-menu="' + mk1 + '"]'); return; }
		if (e.key === 'Enter' && b.hasAttribute && b.hasAttribute('data-hex')) { var hv0 = b.value.trim(); if (hv0[0] !== '#') hv0 = '#' + hv0;
			if (/^#[0-9a-f]{3}$/i.test(hv0)) { hv0 = '#' + hv0[1] + hv0[1] + hv0[2] + hv0[2] + hv0[3] + hv0[3]; b.value = hv0.toUpperCase(); setHex(hv0.toLowerCase()); } 
			if (!isHex(hv0)) { e.preventDefault(); cnotePaint('', true); return; } render(); return; } 
		if (e.key === 'Enter' && b.id === 'ldpw-ask-field') { e.preventDefault(); askGo(); return; }
		if (e.key === 'Escape' && b.hasAttribute && b.hasAttribute('data-sideq') && sq) { e.stopPropagation(); sq = null; render('[data-sideq]'); return; }
		if (e.key !== 'Escape') return;
		e.stopPropagation();
		if (escStep()) return;
		hide();
	}
	function escStep() {
		if (menu === 'barmore' && moreCopy) { moreCopy = false; render('[data-pick="barmore|copyas"]'); return true; } 
		if (menu) { var m = menu; menu = null; render('[data-menu="' + m + '"]'); return true; }
		if (cmd) { cmd = null; render('[data-menu="barmore"]'); return true; }
		if (asking) { var back3 = asking.back; asking = false; render(back3 || '[data-act="ask"]'); return true; }
		if (editing || showChanges || showVersions || fontFor || inArea()) { goBack(); return true; }
		if (cardOn() && !RD() && section !== 'styles' && section !== DESIGN && current().id !== SITE_LAYOUT) { section = DESIGN; role = null; render('.ldpw-tab.is-on'); return true; }
		return false;
	}
	document.addEventListener('keydown', function (e) { if (!open || e.key !== 'Escape' || win.contains(e.target)) return; if (escStep()) return; hide(); });
	document.addEventListener('keydown', function (e) {
		var typing = typingNow(document); 
		if (!open || RD() || typing || asking || cmd || !(e.metaKey || e.ctrlKey) || e.altKey || (e.key !== 'z' && e.key !== 'Z') || noStyle()) return;  
		var s = St(); if (!s) return;
		if (e.shiftKey) { if (!s.canRedo || !s.canRedo()) return; e.preventDefault(); lookEnds(s); s.redo(); render('[data-act="undo"]'); return; } 
		if (!s.canUndo()) return;
		e.preventDefault(); lookEnds(s); s.undo(); render('[data-act="undo"]');
	});
	document.addEventListener('keydown', function (e) {
		if (!open || RD() || !St() || noStyle()) return;
		if ((e.metaKey || e.ctrlKey) && e.altKey && e.code === 'KeyC') { e.preventDefault(); copyStyle(); return; }
		if ((e.metaKey || e.ctrlKey) && e.altKey && e.code === 'KeyV') { e.preventDefault(); askPaste(); return; }
		if (e.metaKey && e.ctrlKey && e.code === 'KeyS') { e.preventDefault(); sideToggle(); }
	});
	document.addEventListener('keydown', function (e) {
		if (!open || RD() || !(e.metaKey || e.ctrlKey) || e.altKey) return;
		if (e.shiftKey && e.key !== '+') return; 
		if (e.key === 'f' || e.key === 'F') { e.preventDefault(); if (!cmd) openCmd(); return; }
		
	});
	document.addEventListener('keydown', function (e) {
		var typing = typingNow(document); 
		if (!open || RD() || typing || e.key !== '?' || asking || cmd) return;
		e.preventDefault(); showKeys();
	});
	
	document.addEventListener('pointerdown', function () {
		var tip = open && win && win.querySelector('.ldpw-tip'); if (!tip) return;
		prefs.seenAim = true; savePrefs(); tip.remove();
	}, true);
	window.addEventListener('keydown', function (e) { if (open && !RD() && (e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); e.stopImmediatePropagation(); if (cmd) { cmd = null; render(); } else openCmd(); } }, true);
	
	function inTransition(t) { var r = document.documentElement; if (t !== r) return false; try { return r.matches(':active-view-transition'); } catch (x) { return true;  } }
	var pressedIn = false;
	var pressAim = false; 
	document.addEventListener('pointerdown', function (e) { pressedIn = !!((win && win.contains(e.target)) || (dkStage && dkStage.contains(e.target)));  pressAim = aiming || e.altKey; }, true);
	document.addEventListener('click', function (e) {
		var inside = pressedIn; pressedIn = false;
		var aimed = pressAim; pressAim = false;
		if (aimed || aiming || e.altKey) return; 
		if (open && e.isTrusted && !inside && e.target.isConnected && !win.contains(e.target) && !inTransition(e.target) && !(e.target.closest && e.target.closest('[data-reading-panel-open], #ldp-dock, .ldp-dock-menu'))) hide(true); 
	}, true);
	window.addEventListener('resize', function () { if (open) { place(); render(); place(); } }); 
	var btnNoteT = 0; window.addEventListener('resize', function () { if (open && current().id === 'button') { clearTimeout(btnNoteT); btnNoteT = setTimeout(function () { if (open) render(); }, 300); } }); 
	window.LiveDesignWindow = {
		mount: function (h) {
			host = h; doorLook();
			Array.prototype.forEach.call(document.querySelectorAll('[data-reading-panel-open]'), function (d) { ['pointerenter', 'pointerdown', 'focus'].forEach(function (ev) { d.addEventListener(ev, prime, { passive: true }); }); });
			(window.requestIdleCallback || function (f) { return setTimeout(f, 1500); })(function () { prime(); }, { timeout: 4000 });
			var back = null; try { back = sessionStorage.getItem('ldp-window-reopen'); sessionStorage.removeItem('ldp-window-reopen'); } catch (e) {  }
			if (back && !h.reader) {
				section = back; try { sessionStorage.setItem(KEY, back); } catch (e) {  }
				var d0 = [].filter.call(document.querySelectorAll('[data-reading-panel-open]'), function (d) { return d.getClientRects().length; })[0];
				setTimeout(function () { show(d0 || null); }, 0);
			}
		},
		takes: function (from) {
			if (!host || host.choice() !== 'new') return false;
			if (open) hide(); else show(from);
			return true;
		},
		open: function (from) { if (host) show(from); },
		close: function () { hide(); },
		isOpen: function () { return open; },
		ready: function () { return !!win; },
		pick: function (el, out) {
			if (!host || RD() || !el || !el.isConnected || !St() || !St().editable || !St().editable()) return false;
			ensureWin(); 
			var x = targetOf(el, !!out); if (!x || (phone() && x.section === 'colour' && !x.key)) return false;
			aimSet(false); openTarget(x); return true;
		},
		sound: function (kind) { if (kind === 'snap') sound(kind); }
	};
}());
