/* ============================================================
   Ettisaf Rup — portfolio controller
   Keeps the 3D intro intact while adding an accessible
   portfolio overlay, deep links, copy-to-clipboard and a
   mailto fallback for the contact form.
   ============================================================ */

(() => {
	"use strict";

	const doc = document;
	const overlay = doc.getElementById("portfolio");
	if (!overlay) return;

	const contentWrapper = doc.querySelector(".content-wrapper");
	const nav = doc.querySelector(".pf-nav");
	const main = doc.getElementById("pf-overlay-main");
	const closeButton = overlay.querySelector(".pf-close");
	const menuButton = doc.querySelector(".pf-menu-btn");
	const mobileMenu = doc.getElementById("pf-mobile-menu");
	const fallback = doc.getElementById("pf-fallback");
	const entryPrompt = doc.getElementById("pf-entry-prompt");
	const toast = doc.querySelector(".pf-toast");
	const contactForm = doc.querySelector(".kora-contact-form");
	const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
	const sectionIds = ["about", "experience", "work", "resume", "contact"];
	const navigationKeys = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "];

	let lastFocus = null;
	let closeTimer = 0;
	let toastTimer = 0;
	let entryShowTimer = 0;
	let entryHideTimer = 0;
	let entryDismissed = false;
	let scrollTicking = false;

	const isReduced = () => reduceMotion.matches;
	const isOnIntroSection = () => (doc.body.getAttribute("data-section") || "1") === "1";

	function hideEntryPrompt(permanent = false) {
		if (permanent) entryDismissed = true;
		if (!entryPrompt) return;
		window.clearTimeout(entryShowTimer);
		window.clearTimeout(entryHideTimer);
		entryShowTimer = 0;
		entryHideTimer = 0;
		entryPrompt.classList.remove("is-visible");
		if (entryPrompt.hidden) return;
		const delay = isReduced() ? 0 : 280;
		entryHideTimer = window.setTimeout(() => {
			entryHideTimer = 0;
			entryPrompt.hidden = true;
		}, delay);
	}

	function syncEntryPrompt() {
		if (!entryPrompt) return;
		const shouldShow =
			!entryDismissed &&
			doc.body.dataset.ready === "true" &&
			overlay.hidden &&
			isOnIntroSection();

		if (!shouldShow) {
			if (!overlay.hidden || !isOnIntroSection()) entryDismissed = true;
			hideEntryPrompt(false);
			return;
		}

		if (!entryPrompt.hidden || entryShowTimer) return;
		const delay = isReduced() ? 0 : 750;
		entryShowTimer = window.setTimeout(() => {
			entryShowTimer = 0;
			if (entryDismissed || doc.body.dataset.ready !== "true" || !overlay.hidden || !isOnIntroSection()) {
				return;
			}
			window.clearTimeout(entryHideTimer);
			entryHideTimer = 0;
			entryPrompt.hidden = false;
			window.requestAnimationFrame(() => {
				entryPrompt.classList.add("is-visible");
			});
		}, delay);
	}

	function setMenu(open) {
		if (!mobileMenu || !menuButton) return;
		mobileMenu.hidden = !open;
		menuButton.setAttribute("aria-expanded", open ? "true" : "false");
		menuButton.setAttribute("aria-label", open ? "Close portfolio menu" : "Open portfolio menu");
	}

	function closeMenu() {
		setMenu(false);
	}

	function updateActive(sectionId) {
		overlay.querySelectorAll("[data-pf-scroll]").forEach((link) => {
			const active = link.getAttribute("data-pf-scroll") === sectionId;
			link.classList.toggle("is-active", active);
			if (active) link.setAttribute("aria-current", "true");
			else link.removeAttribute("aria-current");
		});
	}

	function scrollToSection(sectionId, smooth = true) {
		const target = doc.getElementById(sectionId);
		if (!target) return;
		target.scrollIntoView({
			behavior: smooth && !isReduced() ? "smooth" : "auto",
			block: "start",
		});
		updateActive(sectionId);
	}

	function focusableElements() {
		return Array.from(
			overlay.querySelectorAll(
				'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), summary, iframe, [tabindex]:not([tabindex="-1"])'
			)
		).filter((element) => {
			if (element.hasAttribute("hidden")) return false;
			if (element.closest("[inert]")) return false;
			return element.getClientRects().length > 0;
		});
	}

	function pauseScene() {
		const app = window.mainScene;
		if (!app || !app.renderer) return;
		app._pfPaused = true;
		app.renderer.setAnimationLoop(null);
	}

	function resumeScene() {
		const app = window.mainScene;
		if (!app || !app.renderer || !app._pfPaused) return;
		app._pfPaused = false;
		if (typeof app.animate === "function") app.renderer.setAnimationLoop(app.animate.bind(app));
	}

	function openPortfolio(sectionId = "about", updateHash = true) {
		window.clearTimeout(closeTimer);
		hideEntryPrompt(true);

		if (overlay.hidden) {
			lastFocus = doc.activeElement;
			overlay.hidden = false;
			doc.body.classList.add("pf-overlay-open");
			if (contentWrapper) contentWrapper.setAttribute("inert", "");
			if (nav) nav.setAttribute("inert", "");
			if (fallback) fallback.hidden = true;
			pauseScene();

			window.requestAnimationFrame(() => {
				overlay.classList.add("is-open");
				if (closeButton) closeButton.focus({ preventScroll: true });
			});
		}

		const target = doc.getElementById(sectionId);
		if (target) {
			window.requestAnimationFrame(() => {
				window.requestAnimationFrame(() => {
					target.scrollIntoView({ behavior: "auto", block: "start" });
				});
			});
		}

		updateActive(sectionId);

		if (updateHash && window.history.replaceState) {
			window.history.replaceState(null, "", `#${sectionId}`);
		}
	}

	function closePortfolio() {
		if (overlay.hidden) return;

		overlay.classList.remove("is-open");
		doc.body.classList.remove("pf-overlay-open");
		if (contentWrapper) contentWrapper.removeAttribute("inert");
		if (nav) nav.removeAttribute("inert");
		resumeScene();

		const delay = isReduced() ? 0 : 220;
		closeTimer = window.setTimeout(() => {
			overlay.hidden = true;
		}, delay);

		if (lastFocus && typeof lastFocus.focus === "function" && lastFocus.offsetParent !== null) {
			lastFocus.focus({ preventScroll: true });
		} else {
			const fallbackFocus = doc.querySelector(".pf-nav-brand");
			if (fallbackFocus) fallbackFocus.focus({ preventScroll: true });
		}

		if (window.history.replaceState) {
			window.history.replaceState(null, "", window.location.pathname + window.location.search);
		}
	}

	/* Open links (nav, mobile menu, brand, fallback, skip link) */
	doc.querySelectorAll("[data-pf-open]").forEach((trigger) => {
		trigger.addEventListener("click", (event) => {
			event.preventDefault();
			closeMenu();
			openPortfolio(trigger.getAttribute("data-pf-open") || "about");
		});
	});

	// Current visiting URL
	const currentUrl = window.location.href.replace(/#.*$/, "");
	const shortUrl = window.location.host ? (window.location.host + window.location.pathname).replace(/\/$/, "") : currentUrl;
	["pf-current-url-side","pf-current-url-text"].forEach((id) => {
		const el = doc.getElementById(id);
		if (el) el.textContent = shortUrl || "ettisafxrup.github.io";
	});
	["pf-current-url-side","pf-current-url-card"].forEach((id) => {
		const el = doc.getElementById(id);
		if (el && el.tagName === "A") el.href = currentUrl;
	});


	/* Close controls */
	overlay.querySelectorAll("[data-pf-close]").forEach((trigger) => {
		trigger.addEventListener("click", closePortfolio);
	});

	/* In-overlay section links */
	overlay.querySelectorAll("[data-pf-scroll]").forEach((link) => {
		link.addEventListener("click", (event) => {
			event.preventDefault();
			const sectionId = link.getAttribute("data-pf-scroll");
			scrollToSection(sectionId);
			if (window.history.replaceState) {
				window.history.replaceState(null, "", `#${sectionId}`);
			}
		});
	});

	/* Mobile menu */
	if (menuButton) {
		menuButton.addEventListener("click", (event) => {
			event.stopPropagation();
			setMenu(mobileMenu.hidden);
		});
	}

	doc.addEventListener("click", (event) => {
		if (!mobileMenu || mobileMenu.hidden) return;
		if (mobileMenu.contains(event.target) || (menuButton && menuButton.contains(event.target))) return;
		closeMenu();
	});

	/* Escape, focus trap and background-key guard */
	doc.addEventListener("keydown", (event) => {
		if (event.key === "Escape") {
			if (mobileMenu && !mobileMenu.hidden) {
				closeMenu();
				return;
			}
			if (!overlay.hidden) {
				event.preventDefault();
				closePortfolio();
			}
			return;
		}

		if (overlay.hidden || event.key !== "Tab") return;

		const items = focusableElements();
		if (!items.length) return;

		const first = items[0];
		const last = items[items.length - 1];
		const active = doc.activeElement;

		if (event.shiftKey && (active === first || !overlay.contains(active))) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && active === last) {
			event.preventDefault();
			first.focus();
		}
	});

	/* Stop the 3D scroller from receiving navigation keys while the overlay is open.
	   The overlay itself still scrolls because the default action is not prevented. */
	overlay.addEventListener(
		"keydown",
		(event) => {
			if (!navigationKeys.includes(event.key)) return;
			const target = event.target;
			if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
			event.stopPropagation();
		},
		false
	);

	/* Keep wheel/touch scrolling inside the overlay. */
	overlay.addEventListener("wheel", (event) => event.stopPropagation(), { passive: true });
	overlay.addEventListener("touchmove", (event) => event.stopPropagation(), { passive: true });

	/* Scroll spy */
	if (main) {
		main.addEventListener(
			"scroll",
			() => {
				if (scrollTicking) return;
				scrollTicking = true;
				window.requestAnimationFrame(() => {
					scrollTicking = false;
					const mainTop = main.getBoundingClientRect().top;
					let current = sectionIds[0];
					sectionIds.forEach((sectionId) => {
						const section = doc.getElementById(sectionId);
						if (section && section.getBoundingClientRect().top - mainTop <= 100) {
							current = sectionId;
						}
					});
					updateActive(current);
				});
			},
			{ passive: true }
		);
	}

	/* Deep links */
	function openFromHash() {
		const hash = decodeURIComponent(window.location.hash.replace(/^#/, ""));
		if (sectionIds.includes(hash)) openPortfolio(hash, false);
	}

	window.addEventListener("hashchange", () => {
		const hash = decodeURIComponent(window.location.hash.replace(/^#/, ""));
		if (sectionIds.includes(hash)) openPortfolio(hash, false);
		else if (!hash && !overlay.hidden) closePortfolio();
	});

	openFromHash();

	/* Copy email */
	function fallbackCopy(text) {
		const area = doc.createElement("textarea");
		area.value = text;
		area.setAttribute("readonly", "");
		area.style.position = "fixed";
		area.style.opacity = "0";
		doc.body.appendChild(area);
		area.select();
		try {
			doc.execCommand("copy");
		} catch (error) {
			/* Clipboard is unavailable; the address is still visible on screen. */
		}
		doc.body.removeChild(area);
	}

	function showToast(message) {
		if (!toast) return;
		toast.textContent = message;
		toast.classList.add("is-visible");
		window.clearTimeout(toastTimer);
		toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
	}

	doc.querySelectorAll("[data-copy]").forEach((button) => {
		button.addEventListener("click", async () => {
			const text = button.getAttribute("data-copy") || "";
			try {
				if (navigator.clipboard && window.isSecureContext) {
					await navigator.clipboard.writeText(text);
				} else {
					fallbackCopy(text);
				}
				showToast("Email copied to clipboard");
			} catch (error) {
				fallbackCopy(text);
				showToast("Email copied to clipboard");
			}
		});
	});

	/* Contact form: keep the 3D thank-you state, then open a prefilled email draft.
	   The bundle's own submit listener runs first; this listener adds the mailto step. */
	if (contactForm) {
		contactForm.addEventListener("submit", (event) => {
			event.preventDefault();
			if (!contactForm.reportValidity()) return;

			const data = new FormData(contactForm);
			const name = String(data.get("name") || "").trim();
			const email = String(data.get("email") || "").trim();
			const message = String(data.get("message") || "").trim();
			if (!name || !email || !message) return;

			const subject = `Portfolio message from ${name}`;
			const body = [
				"Hi Ettisaf,",
				"",
				message,
				"",
				`— ${name}`,
				email,
				"",
				"Sent from ettisafxrup.github.io",
			].join("\n");
			const mailto = `mailto:ettisafrup@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
			window.location.href = mailto;
		});
	}

	/* If the 3D scene never becomes ready, offer a direct way into the portfolio. */
	if (fallback) {
		window.setTimeout(() => {
			if (doc.body.dataset.ready !== "true" && overlay.hidden) {
				fallback.hidden = false;
			}
		}, 10000);

		const dismiss = fallback.querySelector("[data-pf-dismiss]");
		if (dismiss) {
			dismiss.addEventListener("click", () => {
				fallback.hidden = true;
			});
		}

		const readyCheck = window.setInterval(() => {
			if (doc.body.dataset.ready === "true") {
				fallback.hidden = true;
				window.clearInterval(readyCheck);
			}
		}, 1000);
	}

	/* Entry prompt: clear choice between opening the resume or scrolling the 3D view. */
	if (entryPrompt) {
		const entryScrollBtn = entryPrompt.querySelector(".pf-entry-scroll");
		const entryDismissBtn = entryPrompt.querySelector("[data-pf-entry-dismiss]");

		if (entryScrollBtn) {
			entryScrollBtn.addEventListener("click", () => {
				hideEntryPrompt(true);
				const scrollBtn = doc.querySelector(".scroll-btn");
				if (scrollBtn) {
					scrollBtn.click();
				} else if (window.mainScene && typeof window.mainScene.goToSection === "function") {
					window.mainScene.goToSection(1);
				}
			});
		}

		if (entryDismissBtn) {
			entryDismissBtn.addEventListener("click", () => {
				hideEntryPrompt(true);
			});
		}

		if (typeof MutationObserver === "function") {
			const bodyObserver = new MutationObserver(() => {
				syncEntryPrompt();
			});
			bodyObserver.observe(doc.body, {
				attributes: true,
				attributeFilter: ["data-ready", "data-section"],
			});
		}

		syncEntryPrompt();
	}

	/* Keep the overlay's scroll behavior in sync with the motion preference. */
	if (reduceMotion.addEventListener && main) {
		reduceMotion.addEventListener("change", () => {
			main.style.scrollBehavior = isReduced() ? "auto" : "";
		});
	}
})();
