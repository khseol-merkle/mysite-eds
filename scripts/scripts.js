import {
	loadHeader,
	loadFooter,
	decorateIcons,
	decorateSections,
	decorateBlocks,
	decorateTemplateAndTheme,
	waitForFirstImage,
	loadSection,
	loadSections,
	loadCSS,
} from './aem.js';
import { decorateButtons } from '../blocks/button/button.js';

/**
 * Loads the global fonts stylesheet (styles/fonts.css).
 *
 * On non-localhost hosts it also sets a "fonts-loaded" flag in sessionStorage.
 * On later visits, loadEager reads that flag and can start loading fonts
 * earlier, even on narrow screens. Storage errors (for example, when storage
 * is disabled) are ignored.
 */
async function loadFonts() {
	await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
	try {
		if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
	} catch (e) {
		// do nothing
	}
}

/**
 * Decorates a container element, applying all page-level decoration steps in order.
 *
 * Steps, in order:
 * 1. decorateIcons: converts icon placeholders into SVG icons.
 * 2. decorateSections: wraps content in section elements.
 * 3. decorateBlocks: converts authored block tables into block markup.
 * 4. decorateButtons: styles formatted links as call-to-action buttons.
 *
 * Used for the page's main element and for fragments loaded into a page.
 *
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
	decorateIcons(main);
	decorateSections(main);
	decorateBlocks(main);
	decorateButtons(main);
}

/**
 * Phase 1 of page loading (eager): loads only what is needed to reach Largest Contentful Paint.
 *
 * It sets the document language to English, applies the template and theme,
 * and decorates main. It then reveals the page by adding the "appear" class to
 * body and waits for the first section, including its first image, to load.
 * Finally, on desktop-width screens (900px or wider), or when fonts were
 * loaded on a previous visit, it starts loading fonts.
 *
 * @param {Document} doc The document to load
 */
async function loadEager(doc) {
	document.documentElement.lang = 'en';
	decorateTemplateAndTheme();
	const main = doc.querySelector('main');
	if (main) {
		decorateMain(main);
		document.body.classList.add('appear');
		await loadSection(main.querySelector('.section'), waitForFirstImage);
	}

	try {
		/* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
		if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
			loadFonts();
		}
	} catch (e) {
		// do nothing
	}
}

/**
 * Phase 2 of page loading (lazy): loads everything that is not needed for LCP.
 *
 * It loads the header, then the remaining sections. If the URL has a hash that
 * matches an element on the page, it scrolls to that element. It then loads the
 * footer, the non-critical lazy-styles.css, and the fonts.
 *
 * @param {Document} doc The document to load
 */
async function loadLazy(doc) {
	loadHeader(doc.querySelector('header'));

	const main = doc.querySelector('main');
	await loadSections(main);

	const { hash } = window.location;
	const element = hash ? doc.getElementById(hash.substring(1)) : false;
	if (hash && element) element.scrollIntoView();

	loadFooter(doc.querySelector('footer'));

	loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
	loadFonts();
}

/**
 * Phase 3 of page loading (delayed): loads functionality that can wait without affecting the user.
 *
 * It schedules delayed.js to load 3 seconds after the page starts loading. That
 * file holds code that should not compete with rendering, such as martech and
 * analytics. Add new postponable work here.
 */
function loadDelayed() {
	// eslint-disable-next-line import/no-cycle
	window.setTimeout(() => import('./delayed.js'), 3000);
	// load anything that can be postponed to the latest here
}

/**
 * Entry point for the three-phase page loading sequence.
 *
 * Runs loadEager, then loadLazy, then loadDelayed, one after another.
 * It is called once at the bottom of this file, when the script runs.
 */
async function loadPage() {
	await loadEager(document);
	await loadLazy(document);
	loadDelayed();
}

loadPage();
