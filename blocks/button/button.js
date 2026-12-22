/* eslint-disable import/prefer-default-export */

/**
 * Turns formatted links inside paragraphs into styled call-to-action buttons.
 *
 * Every link in main is first wrapped in a <span class="cta-text"> so its text
 * can be styled independently. A link is then upgraded to a button only when:
 * - its paragraph contains nothing but that link (no extra text or images),
 * - it is not a bare URL display link (link text equal to its own href),
 * - its text is authored bold (<strong>) and/or italic (<em>).
 *
 * Variant is chosen from the formatting:
 * - bold + italic → "accent" (high-impact call to action)
 * - bold only     → "primary"
 * - italic only   → "secondary"
 *
 * Qualifying paragraphs get class "button-wrapper", and the link gets class
 * "button" plus the variant class. The formatting element is replaced by the link.
 *
 * @param {HTMLElement} main The main container element
 */
export function decorateButtons(main) {
	main.querySelectorAll('p a[href]').forEach((a) => {
		a.title = a.title || a.textContent;
		const p = a.closest('p');
		const text = a.textContent.trim();

		// adding a span element to the link text to increase styling flexibility
		// wrap the button text in a span for styling hooks
		const textSpan = document.createElement('span');
		textSpan.className = 'cta-text';
		textSpan.dataset.animationText = text;
		textSpan.append(...a.childNodes);
		a.append(textSpan);

		// quick structural checks
		if (a.querySelector('img') || p.textContent.trim() !== text) return;

		// skip URL display links
		try {
			if (new URL(a.href).href === new URL(text, window.location).href) return;
		} catch { /* continue */ }

		// require authored formatting for buttonization
		const strong = a.closest('strong');
		const em = a.closest('em');
		if (!strong && !em) return;

		p.className = 'button-wrapper';
		a.className = 'button';
		if (strong && em) { // high-impact call-to-action
			a.classList.add('accent');
			const outer = strong.contains(em) ? strong : em;
			outer.replaceWith(a);
		} else if (strong) {
			a.classList.add('primary');
			strong.replaceWith(a);
		} else {
			a.classList.add('secondary');
			em.replaceWith(a);
		}
	});
}
