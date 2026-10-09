/**
 * Frame / iframe targeting helpers for puppeteer pages.
 */

export function listFrames(page) {
	return page.frames().map((frame, index) => {
		let name = "";
		try {
			name = frame.name() || "";
		} catch {
			name = "";
		}
		let url = "";
		try {
			url = frame.url() || "";
		} catch {
			url = "";
		}
		return {
			index,
			id: `frame_${index}`,
			name,
			url,
			isMain: frame === page.mainFrame(),
		};
	});
}

/**
 * Resolve a frame from --frame value: main | index | frame_N | name substring | url substring
 */
export function resolveFrame(page, frameSelector) {
	const frames = page.frames();
	if (!frameSelector || frameSelector === "main" || frameSelector === "0") {
		return { frame: page.mainFrame(), info: listFrames(page).find((f) => f.isMain) };
	}

	const catalog = listFrames(page);

	if (/^frame_\d+$/i.test(frameSelector)) {
		const index = Number(frameSelector.slice(6));
		if (frames[index]) return { frame: frames[index], info: catalog[index] };
	}

	if (/^\d+$/.test(frameSelector)) {
		const index = Number(frameSelector);
		if (frames[index]) return { frame: frames[index], info: catalog[index] };
	}

	const byName = catalog.filter(
		(f) => f.name && f.name.toLowerCase().includes(String(frameSelector).toLowerCase()),
	);
	if (byName.length === 1) {
		return { frame: frames[byName[0].index], info: byName[0] };
	}
	if (byName.length > 1) {
		const err = new Error(`Multiple frames matched name filter: ${frameSelector}`);
		err.code = "frame_ambiguous";
		err.frames = byName;
		throw err;
	}

	const byUrl = catalog.filter((f) => f.url && f.url.includes(frameSelector));
	if (byUrl.length === 1) {
		return { frame: frames[byUrl[0].index], info: byUrl[0] };
	}
	if (byUrl.length > 1) {
		const err = new Error(`Multiple frames matched url filter: ${frameSelector}`);
		err.code = "frame_ambiguous";
		err.frames = byUrl;
		throw err;
	}

	const err = new Error(`No frame matched: ${frameSelector}`);
	err.code = "frame_not_found";
	err.frames = catalog;
	throw err;
}

/** Evaluate a function in page or a selected frame. */
export async function evaluateInScope(page, frameSelector, fn, ...args) {
	if (!frameSelector || frameSelector === "main") {
		return page.evaluate(fn, ...args);
	}
	const { frame, info } = resolveFrame(page, frameSelector);
	const result = await frame.evaluate(fn, ...args);
	return { __frame: info, result };
}

export async function scopedEvaluate(page, frameSelector, fn, arg) {
	if (!frameSelector || frameSelector === "main") {
		return { value: await page.evaluate(fn, arg), frame: listFrames(page).find((f) => f.isMain) };
	}
	const { frame, info } = resolveFrame(page, frameSelector);
	return { value: await frame.evaluate(fn, arg), frame: info };
}
