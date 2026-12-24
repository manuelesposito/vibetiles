/**
 * The focus mode: the eye in the paper's stack.
 *
 * THE THEME'S, NOT THE PANEL'S (2026-09-21). This lived inside presets.js from
 * 2026-09-11. The design panel is leaving the theme for a plugin (Architrave
 * Panel) and Manuel decided: "the focus mode stays with the theme". So the
 * code came here whole, comments and all, and presets.js hands over to it
 * under the names it used to offer (ArchitraveStyles.focus, motion, retime,
 * setFocus). rail-collapse.js and comments-side.js ask this object first.
 *
 * In the HEAD, not deferred: a reader who left the mode on must not see the
 * squares for a frame, so data-focus-on is stamped before first paint.
 */
(function () {
	var root = document.documentElement;
	function press(selector) {
		var row = document.querySelector(selector);
		if (row) row.click();
	}
	
	var FOCUS_KEY = 'architrave-focus', FOCUS_RESTORE = 'architrave-focus-restore', FOCUS_RAIL = 'architrave-focus-rail';
	function focusOn() {
		if (window.architraveNoFocus) return false; 
		try { return localStorage.getItem(FOCUS_KEY) === 'on'; } catch (e) { return false; }
	}
	function applyFocus() {
		root.removeAttribute('data-focus-mode'); 
		if (focusOn()) root.setAttribute('data-focus-on', ''); else root.removeAttribute('data-focus-on');
		document.querySelectorAll('[data-focus-toggle]').forEach(function (b) { b.setAttribute('aria-pressed', focusOn() ? 'true' : 'false'); });
	}
	applyFocus();
	window.ArchitraveFocus = {
		on: focusOn,
		motion: function (press) {
			root.setAttribute('data-focus-motion', '');
			if (press) root.setAttribute('data-press-motion', ''); else root.removeAttribute('data-press-motion');
			return this.retime();
		},
		retime: function () {
			var ms = parseFloat(getComputedStyle(root).getPropertyValue('--focus-duration')) || 700;
			clearTimeout(window.__architraveFocusMotion);
			window.__architraveFocusMotion = setTimeout(function () { root.removeAttribute('data-focus-motion'); root.removeAttribute('data-focus-folds-rail'); root.removeAttribute('data-press-motion'); root.removeAttribute('data-focus-off'); }, ms + 80);
			return ms;
		},
		set: function (on) {
			var railOut = !root.hasAttribute('data-rail-collapsed');
			
			if (on) root.setAttribute('data-focus-on', '');
			if (!on) root.setAttribute('data-focus-off', ''); else root.removeAttribute('data-focus-off');
			this.motion();
			if (on && railOut) root.setAttribute('data-focus-folds-rail', ''); else root.removeAttribute('data-focus-folds-rail');
			try { if (on) localStorage.setItem(FOCUS_KEY, 'on'); else localStorage.removeItem(FOCUS_KEY); } catch (e) {  }
			var commentsOut = root.hasAttribute('data-comments-open');
			if (on) {
				try { sessionStorage.setItem(FOCUS_RESTORE, commentsOut ? 'comments' : ''); } catch (e) {  }
				try { if (railOut) localStorage.setItem(FOCUS_RAIL, 'on'); else localStorage.removeItem(FOCUS_RAIL); } catch (e) {  }
				root.setAttribute('data-focus-pressing', '');
				if (railOut) press('.rail-collapse-btn');
				if (commentsOut) press('.comments-open-btn');
				root.removeAttribute('data-focus-pressing');
				if (window.ArchitraveReadingPanel) window.ArchitraveReadingPanel.close();
			} else {
				var back = '', railBack = false;
				try { back = sessionStorage.getItem(FOCUS_RESTORE) || ''; sessionStorage.removeItem(FOCUS_RESTORE); } catch (e) {  }
				try { railBack = localStorage.getItem(FOCUS_RAIL) === 'on'; localStorage.removeItem(FOCUS_RAIL); } catch (e) {  }
				root.setAttribute('data-focus-pressing', '');
				if (railBack && root.hasAttribute('data-rail-collapsed')) press('.rail-expand-btn');
				if (/comments/.test(back) && !root.hasAttribute('data-comments-open')) press('.comments-open-btn');
				root.removeAttribute('data-focus-pressing');
				void root.offsetWidth;
				root.removeAttribute('data-focus-on');
				this.retime();
			}
			applyFocus();
		}
	};
	document.addEventListener('DOMContentLoaded', function () {
		applyFocus(); 
		requestAnimationFrame(applyFocus); 
		window.addEventListener('load', applyFocus); 
		document.addEventListener('click', function (e) {
			var b = e.target.closest('[data-focus-toggle]');
			if (b) { e.preventDefault(); window.ArchitraveFocus.set(!focusOn()); }
		});
		document.addEventListener('keydown', function (e) {
			if (!e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.code !== 'KeyF') return;
			var el = document.activeElement;
			if (el && el.closest('input, textarea, select, [contenteditable]')) return;
			var eye = Array.prototype.some.call(document.querySelectorAll('[data-focus-toggle]'), function (b) { return b.getClientRects().length > 0; });
			if (!eye) return;
			e.preventDefault();
			window.ArchitraveFocus.set(!focusOn());
		});
	});
	
	root.removeAttribute('data-focus-idle');
})();
