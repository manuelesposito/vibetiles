/*
 * THE THEME'S OWN CHOICES, THE OWNER'S ALONE (2026-12-10, review 10 #7; docs/compartments-plan.md §7 in the theme).
 *
 * What the theme offers a panel as window.architraveHostOptions (Architrave 4+, printed for owners only): the
 * navigation's side and the search's place, saved through the theme's own route, never part of a style. These two
 * doors are added to the host (panel-window-wp.js) here, in a file only the owner's page loads (plugin/window.php),
 * so a reader's page carries no code that saves anything to the site. Nothing offered (another theme, an older
 * one): siteOption answers null and Layout shows no Navigation group.
 */
(function () {
	'use strict';
	var H = window.LiveDesignHost;
	if (!H) return;
	/* THE OWNER'S WRITES TO THE STYLES (review 11 #4): saving, publishing, hiding, deleting, the order and the default,
	   bringing the starters back, letting readers copy. They were in the shared host (panel-window-wp.js), which a
	   reader's page downloads too; a reader's window only chooses among the styles offered. */
	var st = H.style;
	function S() { return window.ArchitraveStyles || null; }
	function press(selector) { var el = document.querySelector(selector); if (el) el.click(); }
	st.restoreStarters = function () { var s = S(); return s && s.restoreStarters ? s.restoreStarters() : Promise.reject(new Error('cannot publish')); };
	st.duplicate = function (id) { var s = S(), nid = s && s.duplicate ? s.duplicate(id) : null; if (nid) press('[data-architrave-presets] [data-preset="' + nid + '"]'); return nid; };
	st.revert = function (id) { var s = S(); if (s && s.resetChanges) s.resetChanges(id); };
	st.remove = function (id) { var s = S(); if (s && s.remove) s.remove(id); };
	st.rename = function (id, name) { var s = S(); return s ? s.rename(id, name) : Promise.reject(new Error('no styles')); };
	st.makeDefault = function (id) { var s = S(); return s ? s.makeDefault(id) : Promise.reject(new Error('no styles')); };
	st.setSeen = function (id, on) { var s = S(); return s ? s.setSeen(id, on) : Promise.reject(new Error('no styles')); };
	st.setVisible = function (ids) { var s = S(); return s ? s.setVisible(ids) : Promise.reject(new Error('no styles')); };
	st.unpublish = function (id) { var s = S(); return s ? s.unpublishKeep(id) : Promise.reject(new Error('no styles')); }; /* off the site and kept as one of yours, as today's switch does */
	st.saveAs = function (name) { var s = S(); return s ? s.saveAs(name) : null; };
	st.keepOnSite = function (id) { var s = S(); return s && s.keepOnSite ? s.keepOnSite(id) : Promise.reject(new Error('no styles')); };
	st.deleteStyle = function (id) { var s = S(), x = s && s.list.filter(function (y) { return y.id === id; })[0]; if (!x) return Promise.reject(new Error('no style')); if (x.site) return s.unpublish(id); s.remove(id); return Promise.resolve(true); };
	st.canPublish = function () { var s = S(); return !!(s && s.canPublish && s.canPublish()); };
	st.publish = function () { var s = S(); return s ? s.updateSite() : Promise.reject(new Error('no styles')); };
	st.setReadersCopy = function (on) { var s = S(); return s ? s.setReadersCopy(on) : Promise.reject(new Error('no styles')); };
	st.revertAll = function () { var s = S(); if (s && s.resetChanges) s.resetChanges(s.current()); };

	H.siteOption = function (name) {
		var o = window.architraveHostOptions; if (!o || typeof o !== 'object') return null;
		if (name === 'frame') return o.frame !== false; /* the setting has no effect with the theme's frame off */
		var x = o[name]; return x && typeof x === 'object' && x.key && Array.isArray(x.choices) ? x : null;
	};
	/* what the site keeps now: an empty question changes nothing */
	function askKept() {
		var o = window.architraveHostOptions; if (!o || !o.url) return Promise.reject(new Error('not offered'));
		var halt = window.AbortController ? new AbortController() : null, wait = halt ? setTimeout(function () { halt.abort(); }, 8000) : 0;
		return fetch(o.url, { signal: halt ? halt.signal : undefined, method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': o.nonce }, body: '{}' })
			.then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
			.then(function (j) { clearTimeout(wait); return j || {}; }, function (e) { clearTimeout(wait); throw e; });
	}
	H.askSiteOption = function (name) {
		var x = H.siteOption(name); if (!x) return Promise.reject(new Error('not offered'));
		return askKept().then(function (j) { return j[x.key]; });
	};
	/* every site option the theme offers, in one question: { navPosition: 'left', showShare: 'hide', … } */
	H.askSiteOptions = function () {
		return askKept().then(function (j) {
			var out = {};
			Object.keys(window.architraveHostOptions || {}).forEach(function (n) { var x = n !== 'frame' && H.siteOption(n); if (x) out[n] = j[x.key]; });
			return out;
		});
	};
	/* SEVERAL AT ONCE, ONE QUESTION (2026-12-21, Codex: the navigation kept and the search not left the page half old):
	   { navPosition: 'top', navSearch: 'start' }; the site keeps all of them or none */
	H.setSiteOptions = function (vals) {
		var o = window.architraveHostOptions, names = Object.keys(vals || {}), body = {}, xs = {};
		if (!o || !o.url || !names.length) return Promise.reject(new Error('not offered'));
		for (var i = 0; i < names.length; i++) {
			var x = H.siteOption(names[i]); if (!x) return Promise.reject(new Error('not offered'));
			if (!x.choices.some(function (c) { return c.id === vals[names[i]]; })) return Promise.reject(new Error('not a choice'));
			xs[names[i]] = x; body[x.key] = vals[names[i]];
		}
		var all = function (j) { return names.every(function (n) { return j && j[xs[n].key] === vals[n]; }); };
		var stop = window.AbortController ? new AbortController() : null, limit = stop ? setTimeout(function () { stop.abort(); }, 20000) : 0;
		return fetch(o.url, { signal: stop ? stop.signal : undefined, method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': o.nonce }, body: JSON.stringify(body) })
			.then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
			.then(function (j) { clearTimeout(limit); if (!all(j)) throw new Error('not kept'); return j; }, function (e) {
				clearTimeout(limit);
				return askKept().then(function (j) { if (!all(j)) throw e; return j; }, function () { throw e; }); /* an answer lost on its way: the site may have kept them all the same */
			}).then(function (j) { names.forEach(function (n) { xs[n].value = vals[n]; try { localStorage.setItem('ldp-site-' + n, vals[n] + '|' + Date.now()); } catch (er) { /* private window */ } }); return j; });
	};
	H.setSiteOption = function (name, value) {
		var o = window.architraveHostOptions, x = H.siteOption(name);
		if (!o || !x || !o.url) return Promise.reject(new Error('not offered'));
		if (!x.choices.some(function (c) { return c.id === value; })) return Promise.reject(new Error('not a choice'));
		var body = {}; body[x.key] = value;
		var stop = window.AbortController ? new AbortController() : null, limit = stop ? setTimeout(function () { stop.abort(); }, 20000) : 0; /* an answer that never comes is a failure too */
		return fetch(o.url, { signal: stop ? stop.signal : undefined, method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': o.nonce }, body: JSON.stringify(body) })
			.then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
			.then(function (j) { clearTimeout(limit); if (!j || j[x.key] !== value) throw new Error('not kept'); return j; }, function (e) {
				clearTimeout(limit);
				/* AN ANSWER LOST ON ITS WAY IS ASKED FOR AGAIN (2026-12-17, Codex): the site may have kept the place all the same. An
				   empty question changes nothing and says what is kept. */
				return H.askSiteOption(name).then(function (v) { if (v !== value) throw e; }, function () { throw e; });
			}).then(function (j) { x.value = value; try { localStorage.setItem('ldp-site-' + name, value + '|' + Date.now()); } catch (er) { /* private window */ } return j; }); /* the site says what it kept, read back (Codex) */
	};
}());
