/*
 * THE WINDOW COMES WHEN IT IS WANTED (2026-12-08, the owner's approved change 4 of the usability walk-through).
 *
 * The design window (panel-window.js, its sheet panel-window.css) was downloaded on every page by everyone: about
 * 280 KB before compression that a reader who never opens the panel never needed. This small file stands in for
 * it as window.LiveDesignWindow until the window is wanted, then fetches it and hands over:
 *
 * - THE OWNER gets the whole window. Its files are asked for on the way to the button (pointer over it, focus,
 *   the ⌥ key that picks a part of the page), so the window is usually there by the time it is pressed. The
 *   host (panel-window-wp.js) and the AI door (live-design-api.js) still load with the page: an AI connector
 *   talks to them before anyone opens anything. The host mounts on this stand-in; the real window is mounted
 *   with the same host once it has arrived.
 * - A READER gets the readers' build (panel-reader.js: the same window without the owner's pages, made by
 *   tools/build-plugin.py) and the host, and only when they open the panel.
 *
 * window.php prints window.LiveDesignWindowFiles: { css, js: [...] } in the order they must run.
 */
(function () {
	'use strict';
	var F = window.LiveDesignWindowFiles;
	if (!F || !F.js || !F.js.length || window.LiveDesignWindow) return;
	var host = null, loading = null, real = null, stub;
	function sheet() {
		if (!F.css) return Promise.resolve();
		var all = Array.isArray(F.css) ? F.css : [F.css]; 
		return Promise.all(all.map(function (href, i) {
			return new Promise(function (done) {
				var l = document.createElement('link');
				l.rel = 'stylesheet'; l.id = i ? 'live-design-window-css-' + i : 'live-design-window-css'; l.href = href;
				l.onload = l.onerror = function () { done(); };
				document.head.appendChild(l);
			});
		}));
	}
	function script(src) {
		return new Promise(function (done, fail) {
			var s = document.createElement('script');
			s.src = src; s.async = false;
			s.onload = function () { done(); }; s.onerror = function () { fail(new Error('window: ' + src)); };
			document.body.appendChild(s);
		});
	}
	function load() {
		if (loading) return loading;
		loading = Promise.all([sheet(), F.js.reduce(function (p, src) { return p.then(function () { return script(src); }); }, Promise.resolve())]).then(function () {
			real = window.LiveDesignWindow !== stub ? window.LiveDesignWindow : null;
			if (!real) throw new Error('window: not there');
			if (host) real.mount(host); 
			return real;
		});
		loading.catch(function () { loading = null; window.LiveDesignWindow = stub; }); 
		return loading;
	}
	function wide() { return !!(window.matchMedia && window.matchMedia('(min-width: 1010px)').matches); } 
	function soon() { load().catch(function () {  }); }
	stub = window.LiveDesignWindow = {
		mount: function (h) {
			host = h;
			Array.prototype.forEach.call(document.querySelectorAll('[data-reading-panel-open]'), function (d) {
				['pointerenter', 'pointerdown', 'focus'].forEach(function (ev) { d.addEventListener(ev, soon, { passive: true, once: true }); });
			});
			document.addEventListener('keydown', function alt(e) { if (e.key === 'Alt') { document.removeEventListener('keydown', alt, true); soon(); } }, true);
			var mayPick = function (el) {
				var st = host && host.style;
				return !(real && real.ready && real.ready()) && el && el.nodeType === 1  && !(el.closest && el.closest('#ldp-window, [data-reading-panel-open], #wpadminbar, input, textarea, select, [contenteditable]')) && st && st.editable && st.editable();
			};
			var handOn = function (el, out) { load().then(function (w) { if (w.pick) w.pick(el, out); }, function () {  }); };
			document.addEventListener('click', function (e) {
				if (!e.altKey || e.button !== 0 || !wide() || !mayPick(e.target)) return;
				e.preventDefault(); e.stopPropagation(); handOn(e.target, e.shiftKey);
			}, true);
			var timer = null, x0 = 0, y0 = 0, el0 = null, stop = function () { clearTimeout(timer); timer = null; };
			document.addEventListener('pointerdown', function (e) {
				stop(); if (wide() || e.button > 0 || !mayPick(e.target)) return;
				x0 = e.clientX; y0 = e.clientY; el0 = e.target;
				soon(); 
				timer = setTimeout(function () { timer = null; handOn(el0, false); }, 520); 
			}, true);
			document.addEventListener('pointermove', function (e) { if (timer && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 10) stop(); }, true);
			document.addEventListener('pointerup', stop, true);
			document.addEventListener('pointercancel', stop, true);
			try { if (sessionStorage.getItem('ldp-window-reopen')) soon(); } catch (e) {  }
		},
		takes: function (from) {
			if (real) return real.takes(from);
			load().then(function (w) { w.open(from); }, function () {  });
			return true;
		},
		open: function (from) { if (real) real.open(from); else load().then(function (w) { w.open(from); }, function () {}); },
		close: function () { if (real) real.close(); },
		isOpen: function () { return !!(real && real.isOpen()); },
		sound: function (kind) { if (real && real.sound) real.sound(kind); }
	};
	if (F.reader) Array.prototype.forEach.call(document.querySelectorAll('[data-reading-panel-open]'), function (d) {
		['pointerenter', 'focus'].forEach(function (ev) { d.addEventListener(ev, soon, { passive: true, once: true }); });
	});
}());
