import { a as ensure_array_like, c as stringify, f as attr, g as escape_html, h as run, i as element, l as getContext, n as attr_style, o as head, p as clsx, r as derived, t as attr_class, u as setContext } from "../../../../chunks/server2.js";
import { t as onDestroy } from "../../../../chunks/index-server.js";
import { t as K } from "../../../../chunks/dist.js";
import "../../../../chunks/last-article.js";
import { a as isSafeCssColor, c as segmentText, i as serializeSegments, o as isSafeLinkUrl, r as segmentStyleParts, t as blockPlainText } from "../../../../chunks/markdown.js";
import "../../../../chunks/passage-scope.js";
globalThis.Date;
globalThis.Set;
var SvelteMap = globalThis.Map;
globalThis.URL;
globalThis.URLSearchParams;
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/dnd/dnd-state.svelte.js
var DndState = class {
	session = null;
	dropZones = [];
	showDebugZones = false;
	isPerformingDrop = false;
	shouldSkipDropPreviewAnimation = false;
	isAnimating = false;
	get dragging() {
		return this.session !== null;
	}
	get element() {
		return this.session?.element ?? null;
	}
	get transform() {
		return this.session?.ghostTransform ?? null;
	}
	get draggedItem() {
		return this.session?.itemId ?? null;
	}
	get draggedType() {
		return this.session?.draggedItemType ?? null;
	}
	get draggedItemData() {
		return this.session?.itemData;
	}
	get ghostSize() {
		return this.session?.ghostSize ?? null;
	}
	get animating() {
		return this.isAnimating;
	}
	get dropPreview() {
		return this.session?.dropPreview ?? null;
	}
	get zones() {
		return this.dropZones;
	}
	get debugZones() {
		return this.showDebugZones;
	}
	get performingDrop() {
		return this.isPerformingDrop;
	}
	get skipDropPreviewAnimation() {
		return this.shouldSkipDropPreviewAnimation;
	}
	get originContainerId() {
		return this.session?.originContainerId ?? null;
	}
	get originPosition() {
		return this.session?.originPosition ?? 0;
	}
	get dragSlotSize() {
		return this.session?.slotSize ?? null;
	}
	get dragSource() {
		return this.session?.dragSource ?? null;
	}
	get originalPosition() {
		const r = this.session?.startRect;
		return r ? {
			x: r.left,
			y: r.top
		} : null;
	}
	startSession(session) {
		this.session = session;
		this.isPerformingDrop = false;
		this.shouldSkipDropPreviewAnimation = false;
	}
	endSession() {
		this.session = null;
	}
	setTransform(transform) {
		if (this.session && transform) this.session.ghostTransform = transform;
	}
	setDropPreview(preview) {
		if (this.session) this.session.dropPreview = preview;
	}
	setAnimating(value) {
		this.isAnimating = value;
	}
	setDropZones(zones) {
		this.dropZones = zones;
	}
	setPerformingDrop(value) {
		this.isPerformingDrop = value;
	}
	setSkipDropPreviewAnimation(value) {
		this.shouldSkipDropPreviewAnimation = value;
	}
	toggleDebugZones() {
		this.showDebugZones = !this.showDebugZones;
	}
	reset() {
		this.session = null;
		this.isAnimating = false;
		this.dropZones = [];
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/scroll/scroll-controller.js
var ScrollController = class {
	state;
	options;
	scrollFrames = /* @__PURE__ */ new Map();
	lastMousePosition = {
		x: 0,
		y: 0
	};
	refreshTimer = null;
	constructor(state, options = {}) {
		this.state = state;
		this.options = options;
	}
	handleAutoScroll(mouseX, mouseY) {
		this.lastMousePosition = {
			x: mouseX,
			y: mouseY
		};
		const scrollableContainers = this.findScrollableContainers(mouseX, mouseY);
		this.clearInvalidIntervals(scrollableContainers);
		this.processContainers(scrollableContainers);
	}
	clearInvalidIntervals(validContainers) {
		for (const [container, frameId] of this.scrollFrames) if (!validContainers.includes(container)) {
			cancelAnimationFrame(frameId);
			this.scrollFrames.delete(container);
		}
	}
	processContainers(containers) {
		containers.forEach((container) => {
			const scrollConfig = this.calculateScrollConfig(container);
			if (scrollConfig.shouldScroll && !this.scrollFrames.has(container)) this.startScrolling(container);
			else if (!scrollConfig.shouldScroll && this.scrollFrames.has(container)) this.stopScrolling(container);
		});
	}
	resolveConfig(container) {
		return this.options.resolveAutoScrollConfig?.(container) ?? null;
	}
	calculateScrollConfig(container) {
		const cfg = this.resolveConfig(container);
		if (!cfg) return {
			shouldScroll: false,
			directionY: null,
			speedY: 0,
			directionX: null,
			speedX: 0
		};
		const rect = container.getBoundingClientRect();
		const { x: mouseX, y: mouseY } = this.lastMousePosition;
		const ratio = cfg.zoneRatio ?? .3;
		const maxSpeed = cfg.maxSpeed ?? 30;
		const scrollZoneY = rect.height * ratio;
		const scrollZoneX = rect.width * ratio;
		const distanceFromTop = mouseY - rect.top;
		const distanceFromBottom = rect.bottom - mouseY;
		const distanceFromLeft = mouseX - rect.left;
		const distanceFromRight = rect.right - mouseX;
		let speedY = 0;
		let directionY = null;
		if (distanceFromTop < scrollZoneY && distanceFromTop > 0) {
			directionY = "up";
			speedY = this.calculateSpeed(1 - distanceFromTop / scrollZoneY, maxSpeed);
		} else if (distanceFromBottom < scrollZoneY && distanceFromBottom > 0) {
			directionY = "down";
			speedY = this.calculateSpeed(1 - distanceFromBottom / scrollZoneY, maxSpeed);
		}
		let speedX = 0;
		let directionX = null;
		if (distanceFromLeft < scrollZoneX && distanceFromLeft > 0) {
			directionX = "left";
			speedX = this.calculateSpeed(1 - distanceFromLeft / scrollZoneX, maxSpeed);
		} else if (distanceFromRight < scrollZoneX && distanceFromRight > 0) {
			directionX = "right";
			speedX = this.calculateSpeed(1 - distanceFromRight / scrollZoneX, maxSpeed);
		}
		return {
			shouldScroll: directionY !== null || directionX !== null,
			directionY,
			speedY,
			directionX,
			speedX
		};
	}
	calculateSpeed(proximityRatio, maxSpeed) {
		let base;
		if (proximityRatio < .33) base = 2 + proximityRatio * 3 * 6;
		else if (proximityRatio < .66) base = 8 + (proximityRatio - .33) * 3 * 10;
		else base = 18 + (proximityRatio - .66) * 3 * 12;
		return base * (maxSpeed / 30);
	}
	startScrolling(container) {
		let lastTime = 0;
		const tick = (time) => {
			if (!this.scrollFrames.has(container)) return;
			const delta = lastTime ? time - lastTime : 16;
			lastTime = time;
			const config = this.calculateScrollConfig(container);
			if (!config.shouldScroll) {
				this.stopScrolling(container);
				return;
			}
			let scrolledX = false;
			let scrolledY = false;
			if (config.directionY === "up" && container.scrollTop > 0) scrolledY = true;
			else if (config.directionY === "down" && container.scrollTop < container.scrollHeight - container.clientHeight) scrolledY = true;
			if (config.directionX === "left" && container.scrollLeft > 0) scrolledX = true;
			else if (config.directionX === "right" && container.scrollLeft < container.scrollWidth - container.clientWidth) scrolledX = true;
			if (scrolledX || scrolledY) {
				const scale = delta / 16;
				container.scrollBy({
					top: scrolledY ? config.directionY === "up" ? -config.speedY * scale : config.speedY * scale : 0,
					left: scrolledX ? config.directionX === "left" ? -config.speedX * scale : config.speedX * scale : 0,
					behavior: "auto"
				});
				this.scheduleRefresh();
			}
			const frameId = requestAnimationFrame(tick);
			this.scrollFrames.set(container, frameId);
		};
		const frameId = requestAnimationFrame(tick);
		this.scrollFrames.set(container, frameId);
	}
	stopScrolling(container) {
		const frameId = this.scrollFrames.get(container);
		if (frameId) {
			cancelAnimationFrame(frameId);
			this.scrollFrames.delete(container);
		}
	}
	scheduleRefresh() {
		if (this.refreshTimer) return;
		this.refreshTimer = setTimeout(() => {
			this.refreshTimer = null;
			this.options.onZoneRefresh?.();
			this.options.onMouseUpdate?.(this.lastMousePosition.x, this.lastMousePosition.y);
		}, 10);
	}
	findScrollableContainers(mouseX, mouseY) {
		const containers = [];
		const elementsAtPoint = document.elementsFromPoint(mouseX, mouseY);
		for (const element of elementsAtPoint) if (element instanceof HTMLElement && (element.hasAttribute("data-dnd-droppable") || element.hasAttribute("data-dnd-scroll"))) {
			const computedStyle = window.getComputedStyle(element);
			const overflowY = computedStyle.overflowY;
			const overflowX = computedStyle.overflowX;
			const hasVerticalScroll = [
				"auto",
				"scroll",
				"overlay"
			].includes(overflowY) && element.scrollHeight > element.clientHeight;
			const hasHorizontalScroll = [
				"auto",
				"scroll",
				"overlay"
			].includes(overflowX) && element.scrollWidth > element.clientWidth;
			if (hasVerticalScroll || hasHorizontalScroll) containers.push(element);
		}
		return containers;
	}
	get stopOnDrop() {
		return this.options.stopOnDrop ?? false;
	}
	/** Replace runtime callbacks/options. Used by `setBehaviors`. */
	updateOptions(options) {
		this.options = {
			...this.options,
			...options
		};
	}
	clearAll() {
		for (const [, frameId] of this.scrollFrames) cancelAnimationFrame(frameId);
		this.scrollFrames.clear();
	}
	destroy() {
		this.clearAll();
		if (this.refreshTimer) clearTimeout(this.refreshTimer);
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/dnd/dnd-event-emitter.js
var DndEventEmitter = class {
	dragStartCallbacks = /* @__PURE__ */ new Set();
	dragEndCallbacks = /* @__PURE__ */ new Set();
	dropCallbacks = /* @__PURE__ */ new Set();
	beforeDropCallbacks = /* @__PURE__ */ new Set();
	dropCommitCallbacks = /* @__PURE__ */ new Set();
	dragOverCallbacks = /* @__PURE__ */ new Set();
	dropCancelledCallbacks = /* @__PURE__ */ new Set();
	zonesInvalidatedCallbacks = /* @__PURE__ */ new Set();
	onDragStart(cb) {
		this.dragStartCallbacks.add(cb);
		return () => {
			this.dragStartCallbacks.delete(cb);
		};
	}
	onDragEnd(cb) {
		this.dragEndCallbacks.add(cb);
		return () => {
			this.dragEndCallbacks.delete(cb);
		};
	}
	onDrop(cb) {
		this.dropCallbacks.add(cb);
		return () => {
			this.dropCallbacks.delete(cb);
		};
	}
	onBeforeDrop(cb) {
		this.beforeDropCallbacks.add(cb);
		return () => this.beforeDropCallbacks.delete(cb);
	}
	onDropCommit(cb) {
		this.dropCommitCallbacks.add(cb);
		return () => this.dropCommitCallbacks.delete(cb);
	}
	onDragOver(cb) {
		this.dragOverCallbacks.add(cb);
		return () => {
			this.dragOverCallbacks.delete(cb);
		};
	}
	onDropCancelled(cb) {
		this.dropCancelledCallbacks.add(cb);
		return () => {
			this.dropCancelledCallbacks.delete(cb);
		};
	}
	notifyDragStart(event) {
		this.dragStartCallbacks.forEach((cb) => cb(event));
	}
	notifyDragEnd(event) {
		this.dragEndCallbacks.forEach((cb) => cb(event));
	}
	notifyDrop(event) {
		this.dropCallbacks.forEach((cb) => cb(event));
	}
	notifyBeforeDrop(event) {
		this.beforeDropCallbacks.forEach((cb) => cb(event));
	}
	notifyDropCommit(event) {
		this.dropCommitCallbacks.forEach((cb) => cb(event));
	}
	notifyDragOver(event) {
		this.dragOverCallbacks.forEach((cb) => cb(event));
	}
	notifyDropCancelled(event) {
		this.dropCancelledCallbacks.forEach((cb) => cb(event));
	}
	onZonesInvalidated(cb) {
		this.zonesInvalidatedCallbacks.add(cb);
		return () => {
			this.zonesInvalidatedCallbacks.delete(cb);
		};
	}
	notifyZonesInvalidated() {
		this.zonesInvalidatedCallbacks.forEach((cb) => cb());
	}
	destroy() {
		this.dragStartCallbacks.clear();
		this.dragEndCallbacks.clear();
		this.dropCallbacks.clear();
		this.beforeDropCallbacks.clear();
		this.dropCommitCallbacks.clear();
		this.dragOverCallbacks.clear();
		this.dropCancelledCallbacks.clear();
		this.zonesInvalidatedCallbacks.clear();
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/zones/translation-engine.svelte.js
var TranslationEngine = class {
	state;
	droppables;
	constructor(state, droppables) {
		this.state = state;
		this.droppables = droppables;
	}
	#translations = derived(() => {
		const map = /* @__PURE__ */ new Map();
		if (!this.state.dragging || !this.state.session) return map;
		const session = this.state.session;
		for (const droppable of this.droppables.values()) {
			const containerTranslations = droppable.strategy.getTranslations(droppable, session);
			for (const [itemId, offset] of containerTranslations) map.set(itemId, offset);
		}
		return map;
	});
	get translations() {
		return this.#translations();
	}
	set translations($$value) {
		return this.#translations($$value);
	}
	#dropTargetPadding = derived(() => {
		if (!this.state.dragging || !this.state.session) return null;
		const session = this.state.session;
		const preview = session.dropPreview;
		if (!preview) return null;
		if (session.originContainerId === preview.containerId) return null;
		let targetDroppable;
		for (const d of this.droppables.values()) if (d.id === preview.containerId) {
			targetDroppable = d;
			break;
		}
		if (!targetDroppable) return null;
		const slotSize = session.slotSize;
		const layout = targetDroppable.layout;
		const size = layout === "horizontal" ? slotSize?.width ?? 0 : slotSize?.height ?? 0;
		const ghostSize = session.ghostSize;
		const elementSize = layout === "horizontal" ? ghostSize.width : ghostSize.height;
		const effectiveSize = size || elementSize;
		if (effectiveSize === 0) return null;
		return layout === "horizontal" ? {
			containerId: preview.containerId,
			x: effectiveSize,
			y: 0
		} : {
			containerId: preview.containerId,
			x: 0,
			y: effectiveSize
		};
	});
	get dropTargetPadding() {
		return this.#dropTargetPadding();
	}
	set dropTargetPadding($$value) {
		return this.#dropTargetPadding($$value);
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/scroll/touch-scroll.js
var TouchScroll = class TouchScroll {
	scrollTarget = null;
	lastPos = {
		x: 0,
		y: 0
	};
	lastTime = 0;
	velocity = {
		x: 0,
		y: 0
	};
	raf = null;
	static DECELERATION = .92;
	static VELOCITY_STOP = .05;
	static VELOCITY_ALPHA = .7;
	get isScrolling() {
		return this.scrollTarget !== null;
	}
	start(fromElement, clientX, clientY) {
		this.stopMomentum();
		this.scrollTarget = this.findScrollableParent(fromElement);
		this.lastPos = {
			x: clientX,
			y: clientY
		};
		this.lastTime = Date.now();
		this.velocity = {
			x: 0,
			y: 0
		};
	}
	update(clientX, clientY) {
		if (!this.scrollTarget) return;
		const dx = this.lastPos.x - clientX;
		const dy = this.lastPos.y - clientY;
		const now = Date.now();
		const dt = now - this.lastTime;
		this.scrollTarget.scrollBy(dx, dy);
		if (dt > 0) {
			const a = TouchScroll.VELOCITY_ALPHA;
			this.velocity.x = a * (dx / dt) + (1 - a) * this.velocity.x;
			this.velocity.y = a * (dy / dt) + (1 - a) * this.velocity.y;
		}
		this.lastPos = {
			x: clientX,
			y: clientY
		};
		this.lastTime = now;
	}
	end() {
		const target = this.scrollTarget;
		this.scrollTarget = null;
		if (target) this.applyMomentum(target);
	}
	stopMomentum() {
		if (this.raf !== null) {
			cancelAnimationFrame(this.raf);
			this.raf = null;
		}
	}
	applyMomentum(target) {
		const tick = () => {
			this.velocity.x *= TouchScroll.DECELERATION;
			this.velocity.y *= TouchScroll.DECELERATION;
			if (Math.abs(this.velocity.x) < TouchScroll.VELOCITY_STOP && Math.abs(this.velocity.y) < TouchScroll.VELOCITY_STOP) {
				this.raf = null;
				return;
			}
			target.scrollBy(this.velocity.x * 16, this.velocity.y * 16);
			this.raf = requestAnimationFrame(tick);
		};
		this.raf = requestAnimationFrame(tick);
	}
	findScrollableParent(el) {
		let parent = el.parentElement;
		while (parent && parent !== document.body) {
			const style = getComputedStyle(parent);
			if ([
				"auto",
				"scroll",
				"overlay"
			].includes(style.overflowY) || [
				"auto",
				"scroll",
				"overlay"
			].includes(style.overflowX)) return parent;
			parent = parent.parentElement;
		}
		return document.scrollingElement;
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/utils/dom-helper.js
/**
* Static DOM utilities for querying DnD-related elements by their data attributes.
* Used internally by the library; exposed for advanced custom implementations.
*/
var isBrowser = typeof window !== "undefined";
var SELECTORS = {
	container: (id) => `[data-dnd-drop-id="${CSS.escape(id)}"]`,
	preview: (position) => `[data-dnd-preview-position="${position}"]`
};
var DOMHelper = class DOMHelper {
	static findContainer(containerId) {
		return document.querySelector(SELECTORS.container(containerId));
	}
	static getContainerRect(containerId) {
		const container = DOMHelper.findContainer(containerId);
		return container ? container.getBoundingClientRect() : null;
	}
	static findPreview(container, position) {
		const all = container.querySelectorAll(SELECTORS.preview(position));
		for (const el of all) if (el.closest("[data-dnd-drop-id]") === container) return el;
		return null;
	}
	static findPreviewSlot(container, position) {
		const preview = DOMHelper.findPreview(container, position);
		if (!preview) return null;
		return preview.parentElement ?? preview;
	}
	static isElementVisibleInContainer(element, container) {
		const containerRect = container.getBoundingClientRect();
		const elementRect = element.getBoundingClientRect();
		return elementRect.top >= containerRect.top && elementRect.bottom <= containerRect.bottom && elementRect.left >= containerRect.left && elementRect.right <= containerRect.right;
	}
	/**
	* Fraction of the element's area that is currently inside the container's
	* rect, in the range [0, 1]. Returns 0 when the element has zero area.
	*/
	static computeVisibleFraction(element, container) {
		const e = element.getBoundingClientRect();
		const c = container.getBoundingClientRect();
		const intersection = Math.max(0, Math.min(e.right, c.right) - Math.max(e.left, c.left)) * Math.max(0, Math.min(e.bottom, c.bottom) - Math.max(e.top, c.top));
		const area = e.width * e.height;
		return area > 0 ? intersection / area : 0;
	}
	static getRect(element) {
		return element.getBoundingClientRect();
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/sensors/activation-constraints.js
var Distance = class {
	config;
	constructor(config) {
		this.config = config;
	}
	evaluate(state) {
		const dx = Math.abs(state.currentX - state.startX);
		const dy = Math.abs(state.currentY - state.startY);
		const distance = Math.sqrt(dx * dx + dy * dy);
		if (this.config.tolerance !== void 0 && distance > this.config.tolerance) return "aborted";
		if (distance >= this.config.value) return "satisfied";
		return "pending";
	}
	getRequiredDuration() {
		return null;
	}
};
var Delay = class {
	config;
	constructor(config) {
		this.config = config;
	}
	evaluate(state) {
		const dx = Math.abs(state.currentX - state.startX);
		const dy = Math.abs(state.currentY - state.startY);
		const distance = Math.sqrt(dx * dx + dy * dy);
		if (this.config.tolerance !== void 0 && distance > this.config.tolerance) return "aborted";
		if (state.elapsedMs >= this.config.value) return "satisfied";
		return "pending";
	}
	getRequiredDuration() {
		return this.config.value;
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/sensors/pointer-sensor.js
var DEFAULT_MOUSE_CONDITIONS = [new Distance({ value: 5 })];
var DEFAULT_TOUCH_CONDITIONS = [new Delay({
	value: 300,
	tolerance: 8
})];
function getDefaultStartConditions(pointerType) {
	if (pointerType === "mouse") return DEFAULT_MOUSE_CONDITIONS;
	return DEFAULT_TOUCH_CONDITIONS;
}
function resolveStartConditions(event, options) {
	const input = options?.startConditions;
	if (!input) return getDefaultStartConditions(event.pointerType);
	if (typeof input === "function") return input(event);
	return input;
}
var PointerSensor = class {
	options;
	constructor(options) {
		this.options = options;
	}
	activate(event, element, callbacks) {
		if (!(event instanceof PointerEvent)) return null;
		if (event.button !== 0) return null;
		const e = event;
		const target = e.target;
		if (!!element.querySelector("[data-dnd-handle]")) {
			if (!target.closest("[data-dnd-handle]")) return null;
		} else if (target.closest("[data-dnd-no-drag]")) return null;
		const rect = element.getBoundingClientRect();
		const styles = getComputedStyle(element);
		const contentTop = rect.top + parseFloat(styles.paddingTop);
		const contentBottom = rect.bottom - parseFloat(styles.paddingBottom);
		const contentLeft = rect.left + parseFloat(styles.paddingLeft);
		const contentRight = rect.right - parseFloat(styles.paddingRight);
		if (e.clientY < contentTop || e.clientY > contentBottom || e.clientX < contentLeft || e.clientX > contentRight) return null;
		e.stopPropagation();
		const offset = {
			x: e.clientX - rect.left,
			y: e.clientY - rect.top
		};
		const initialTransform = {
			x: e.clientX - offset.x,
			y: e.clientY - offset.y
		};
		const conditions = resolveStartConditions(e, this.options);
		const startTime = performance.now();
		const state = {
			startX: e.clientX,
			startY: e.clientY,
			currentX: e.clientX,
			currentY: e.clientY,
			elapsedMs: 0,
			pointerType: e.pointerType
		};
		let isDragging = false;
		let isPotentialDrag = true;
		const lastPointerId = e.pointerId;
		const lastPointerPos = {
			x: e.clientX,
			y: e.clientY
		};
		let conditionTimer = null;
		const touchScroll = new TouchScroll();
		touchScroll.stopMomentum();
		const startActualDrag = (clientX, clientY, pointerId) => {
			if (isDragging) return;
			isDragging = true;
			isPotentialDrag = false;
			if (element.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
			if (isBrowser) {
				window.addEventListener("pointermove", onWindowMove);
				window.addEventListener("pointerup", onWindowUp);
				window.addEventListener("pointercancel", onWindowCancel);
			}
			const transform = {
				x: clientX - offset.x,
				y: clientY - offset.y
			};
			callbacks.onStart(transform);
		};
		const cancelTimer = () => {
			if (conditionTimer) {
				clearTimeout(conditionTimer);
				conditionTimer = null;
			}
		};
		const evaluateConditions = () => {
			let allAborted = true;
			for (const condition of conditions) {
				const result = condition.evaluate(state);
				if (result === "satisfied") return "satisfied";
				if (result !== "aborted") allAborted = false;
			}
			return allAborted ? "all_aborted" : "pending";
		};
		const onWindowMove = (e) => {
			if (!isDragging) return;
			const transform = {
				x: e.clientX - offset.x,
				y: e.clientY - offset.y
			};
			callbacks.onMove(transform, e.clientX, e.clientY);
		};
		const onWindowUp = (_e) => {
			if (!isDragging) return;
			isDragging = false;
			removeWindowListeners();
			callbacks.onEnd();
		};
		const onWindowCancel = () => {
			if (!isDragging) return;
			isDragging = false;
			removeWindowListeners();
			callbacks.onCancel();
		};
		const removeWindowListeners = () => {
			if (!isBrowser) return;
			window.removeEventListener("pointermove", onWindowMove);
			window.removeEventListener("pointerup", onWindowUp);
			window.removeEventListener("pointercancel", onWindowCancel);
		};
		const onElementMove = (e) => {
			if (!isPotentialDrag && !touchScroll.isScrolling) return;
			lastPointerPos.x = e.clientX;
			lastPointerPos.y = e.clientY;
			if (!isPotentialDrag) {
				touchScroll.update(e.clientX, e.clientY);
				return;
			}
			state.currentX = e.clientX;
			state.currentY = e.clientY;
			state.elapsedMs = performance.now() - startTime;
			const result = evaluateConditions();
			if (result === "satisfied") {
				cancelTimer();
				startActualDrag(e.clientX, e.clientY, e.pointerId);
			} else if (result === "all_aborted") {
				cancelTimer();
				isPotentialDrag = false;
				touchScroll.start(element, e.clientX, e.clientY);
			}
		};
		const onElementUp = (e) => {
			if (element.hasPointerCapture(e.pointerId)) element.releasePointerCapture(e.pointerId);
			if (touchScroll.isScrolling) touchScroll.end();
			if (isPotentialDrag) {
				cancelTimer();
				isPotentialDrag = false;
			}
			element.removeEventListener("pointermove", onElementMove);
			element.removeEventListener("pointerup", onElementUp);
			element.removeEventListener("pointercancel", onElementCancel);
		};
		const onElementCancel = () => {
			if (touchScroll.isScrolling) touchScroll.end();
			cancelTimer();
			isPotentialDrag = false;
			element.removeEventListener("pointermove", onElementMove);
			element.removeEventListener("pointerup", onElementUp);
			element.removeEventListener("pointercancel", onElementCancel);
		};
		element.addEventListener("pointermove", onElementMove);
		element.addEventListener("pointerup", onElementUp);
		element.addEventListener("pointercancel", onElementCancel);
		const durations = conditions.map((c) => c.getRequiredDuration?.()).filter((d) => d !== null && d !== void 0);
		const minDuration = durations.length > 0 ? Math.min(...durations) : null;
		if (minDuration !== null && minDuration > 0) conditionTimer = setTimeout(() => {
			conditionTimer = null;
			if (!isPotentialDrag || touchScroll.isScrolling) return;
			state.elapsedMs = performance.now() - startTime;
			const result = evaluateConditions();
			if (result === "satisfied") {
				element.setPointerCapture(lastPointerId);
				startActualDrag(lastPointerPos.x, lastPointerPos.y, lastPointerId);
			} else if (result === "all_aborted") {
				isPotentialDrag = false;
				touchScroll.start(element, lastPointerPos.x, lastPointerPos.y);
			}
		}, minDuration);
		return {
			initialTransform,
			offset,
			destroy: () => {
				cancelTimer();
				touchScroll.stopMomentum();
				removeWindowListeners();
				element.removeEventListener("pointermove", onElementMove);
				element.removeEventListener("pointerup", onElementUp);
				element.removeEventListener("pointercancel", onElementCancel);
			}
		};
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/sensors/keyboard-sensor.js
var KeyboardSensor = class {
	activate(event, element, callbacks) {
		if (!(event instanceof KeyboardEvent)) return null;
		if (event.key !== "Enter" && event.key !== " ") return null;
		if (event.target && event.target !== element) return null;
		event.preventDefault();
		event.stopPropagation();
		const rect = element.getBoundingClientRect();
		const offset = {
			x: rect.width / 2,
			y: rect.height / 2
		};
		const initialTransform = {
			x: rect.left,
			y: rect.top
		};
		let started = false;
		const keyToDirection = {
			ArrowUp: "up",
			ArrowDown: "down",
			ArrowLeft: "left",
			ArrowRight: "right",
			Home: "home",
			End: "end"
		};
		const onWindowKeyDown = (e) => {
			if (e.key === "Escape") {
				e.preventDefault();
				cleanup();
				callbacks.onCancel();
				return;
			}
			if (e.key === "Enter" || e.key === " ") {
				e.preventDefault();
				cleanup();
				callbacks.onEnd();
				return;
			}
			const direction = keyToDirection[e.key];
			if (direction) {
				e.preventDefault();
				if (!started) {
					callbacks.onStart(initialTransform);
					started = true;
				}
				callbacks.onNavigate?.(direction);
			}
		};
		const timerId = setTimeout(() => window.addEventListener("keydown", onWindowKeyDown), 0);
		callbacks.onStart(initialTransform);
		started = true;
		function cleanup() {
			clearTimeout(timerId);
			window.removeEventListener("keydown", onWindowKeyDown);
		}
		return {
			initialTransform,
			offset,
			destroy: cleanup
		};
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/collision/center-point.js
var centerPoint = ({ zones, ghost }) => {
	const cx = ghost.x + ghost.width / 2;
	const cy = ghost.y + ghost.height / 2;
	return zones.find((zone) => cx >= zone.rect.x && cx <= zone.rect.x + zone.rect.width && cy >= zone.rect.y && cy <= zone.rect.y + zone.rect.height) ?? null;
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/zones/drop-resolver.js
/**
* Resolves which drop zone contains a given point during an active drag.
* Uses pluggable collision algorithms with the following priority:
* 1. Per-container algorithm (from droppable entity)
* 2. Global algorithm (passed to constructor)
* 3. centerPoint (default)
*/
var DropResolver = class {
	state;
	droppablesById;
	globalAlgorithm;
	constructor(state, droppablesById, globalAlgorithm) {
		this.state = state;
		this.droppablesById = droppablesById;
		this.globalAlgorithm = globalAlgorithm;
	}
	/** All zones filtered to only those that accept the currently dragged item type. */
	get filteredZones() {
		return this.filterZonesByType(this.state.zones);
	}
	findZoneAt(point) {
		if (!this.state.draggedItem) return null;
		const filteredZones = this.filterZonesByType(this.state.zones);
		const ghost = this.getGhostRect();
		const groups = /* @__PURE__ */ new Map();
		for (const zone of filteredZones) {
			const list = groups.get(zone.containerId);
			if (list) list.push(zone);
			else groups.set(zone.containerId, [zone]);
		}
		for (const [containerId, zones] of groups) {
			const hit = (this.droppablesById.get(containerId)?.collision ?? this.globalAlgorithm ?? centerPoint)({
				zones,
				pointer: point,
				ghost
			});
			if (hit) return hit;
		}
		return null;
	}
	filterZonesByType(zones) {
		const draggedType = this.state.draggedType;
		if (!draggedType) return zones;
		return zones.filter((zone) => {
			const accepts = this.droppablesById.get(zone.containerId)?.accepts;
			if (!accepts) return true;
			if (Array.isArray(accepts)) return accepts.includes(draggedType);
			return accepts === draggedType;
		});
	}
	getGhostRect() {
		const transform = this.state.transform;
		const size = this.state.ghostSize;
		return {
			x: transform?.x ?? 0,
			y: transform?.y ?? 0,
			width: size?.width ?? 0,
			height: size?.height ?? 0
		};
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/steps/animation-pipeline.js
var AnimationPipeline = class AnimationPipeline {
	steps = [];
	currentIndex = 0;
	cancelled = false;
	static chain(...steps) {
		const pipeline = new AnimationPipeline();
		pipeline.steps = steps;
		return pipeline;
	}
	async execute() {
		for (this.currentIndex = 0; this.currentIndex < this.steps.length; this.currentIndex++) {
			if (this.cancelled) return;
			await this.steps[this.currentIndex].execute();
		}
	}
	cancel() {
		this.cancelled = true;
		if (this.steps[this.currentIndex]) this.steps[this.currentIndex].cancel();
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/animation-config.js
var DEFAULT_ANIMATION_CONFIG = {
	preview: {
		show: {
			delay: 300,
			duration: 200,
			easing: "ease"
		},
		hide: {
			delay: 200,
			duration: 200,
			easing: "ease"
		}
	},
	siblingShift: {
		duration: 200,
		easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)"
	},
	ghostResize: {
		duration: 150,
		easing: "ease"
	},
	drop: {
		duration: 250,
		easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)"
	},
	return: {
		duration: 300,
		easing: "cubic-bezier(0.33, 1, 0.68, 1)"
	},
	slotCollapse: {
		duration: 250,
		easing: "cubic-bezier(0.45, 0, 0.55, 1)"
	},
	layout: {
		duration: 300,
		easing: "ease"
	},
	keyboardFlight: {
		duration: 150,
		easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)"
	}
};
function resolveTransition(partial, fallback) {
	return {
		duration: partial?.duration ?? fallback.duration,
		easing: partial?.easing ?? fallback.easing
	};
}
function resolveDelayedTransition(partial, fallback) {
	return {
		delay: partial?.delay ?? fallback.delay,
		duration: partial?.duration ?? fallback.duration,
		easing: partial?.easing ?? fallback.easing
	};
}
function resolveDurationOrTransition(val, fallback) {
	if (val == null) return fallback;
	if (typeof val === "number") return {
		duration: val,
		easing: fallback.easing
	};
	return resolveTransition(val, fallback);
}
/**
* Resolve a partial AnimationConfig against a base. Defaults to library
* defaults when no base is supplied. Use a different base (e.g. the
* controller's current resolved config) to apply a partial patch.
*/
function resolveAnimationConfig(config, base = DEFAULT_ANIMATION_CONFIG) {
	return {
		preview: {
			show: resolveDelayedTransition(config?.preview?.show, base.preview.show),
			hide: resolveDelayedTransition(config?.preview?.hide, base.preview.hide)
		},
		siblingShift: resolveTransition(config?.siblingShift, base.siblingShift),
		ghostResize: resolveTransition(config?.ghostResize, base.ghostResize),
		drop: resolveDurationOrTransition(config?.drop, base.drop),
		return: resolveDurationOrTransition(config?.return, base.return),
		slotCollapse: resolveDurationOrTransition(config?.slotCollapse, base.slotCollapse),
		layout: resolveDurationOrTransition(config?.layout, base.layout),
		keyboardFlight: resolveDurationOrTransition(config?.keyboardFlight, base.keyboardFlight)
	};
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/easing.js
/**
* Parses a CSS timing-function string into a JS interpolation function.
*
* Supports:
* - Keywords: `linear`, `ease`, `ease-in`, `ease-out`, `ease-in-out`
* - `cubic-bezier(x1, y1, x2, y2)` with arbitrary control points
*
* Falls back to `ease-out` and emits a console warning on unknown input.
*
* @example
* const ease = parseEasing('cubic-bezier(0.25, 0.46, 0.45, 0.94)')
* ease(0)    // => 0
* ease(0.5)  // => ~0.62
* ease(1)    // => 1
*/
function parseEasing(easing) {
	const trimmed = easing.trim().toLowerCase();
	if (trimmed === "linear") return (t) => t;
	if (trimmed === "ease") return cubicBezierFn(.25, .1, .25, 1);
	if (trimmed === "ease-in") return cubicBezierFn(.42, 0, 1, 1);
	if (trimmed === "ease-out") return cubicBezierFn(0, 0, .58, 1);
	if (trimmed === "ease-in-out") return cubicBezierFn(.42, 0, .58, 1);
	const m = trimmed.match(/^cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)$/);
	if (m) return cubicBezierFn(parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]), parseFloat(m[4]));
	if (typeof console !== "undefined") console.warn(`[svelte-dnd] Unsupported easing "${easing}", falling back to ease-out`);
	return cubicBezierFn(0, 0, .58, 1);
}
/**
* Cubic-bezier solver. Builds a sample table once, then for each t finds the
* matching point on the curve via Newton-Raphson. Same algorithm browsers use.
*/
function cubicBezierFn(x1, y1, x2, y2) {
	const SAMPLE_COUNT = 11;
	const SAMPLE_STEP = .1;
	const samples = new Float32Array(SAMPLE_COUNT);
	const a = (a1, a2) => 1 - 3 * a2 + 3 * a1;
	const b = (a1, a2) => 3 * a2 - 6 * a1;
	const c = (a1) => 3 * a1;
	const calc = (t, a1, a2) => ((a(a1, a2) * t + b(a1, a2)) * t + c(a1)) * t;
	const slope = (t, a1, a2) => 3 * a(a1, a2) * t * t + 2 * b(a1, a2) * t + c(a1);
	for (let i = 0; i < SAMPLE_COUNT; i++) samples[i] = calc(i * SAMPLE_STEP, x1, x2);
	const tForX = (x) => {
		let intervalStart = 0;
		let i = 1;
		for (; i !== 10 && samples[i] <= x; i++) intervalStart += SAMPLE_STEP;
		i--;
		const dist = (x - samples[i]) / (samples[i + 1] - samples[i]);
		let guess = intervalStart + dist * SAMPLE_STEP;
		for (let j = 0; j < 4; j++) {
			const s = slope(guess, x1, x2);
			if (s === 0) return guess;
			guess -= (calc(guess, x1, x2) - x) / s;
		}
		return guess;
	};
	return (x) => {
		if (x <= 0) return 0;
		if (x >= 1) return 1;
		return calc(tForX(x), y1, y2);
	};
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/preview-slot-rect.js
/**
* Absolute viewport position the ghost should sit at for the preview slot at
* `(droppable, position)`. Returns `null` for `target` mode, an unmounted
* preview entity, or missing ghost size.
*/
function computePreviewSlotTarget(droppable, position, ghostSize) {
	if (droppable.mode === "target") return null;
	const previewEntity = droppable.getSlotAt(position)?.preview ?? droppable.tailPreview;
	const previewEl = previewEntity?.element;
	if (!previewEl || !previewEntity) return null;
	const wrapperRect = (previewEl.parentElement ?? previewEl).getBoundingClientRect();
	const isHorizontal = previewEntity.isHorizontal;
	const alignEndY = previewEntity.align === "end" && !isHorizontal;
	const alignEndX = previewEntity.align === "end" && isHorizontal;
	const y = alignEndY ? wrapperRect.bottom - (ghostSize?.height ?? 0) : wrapperRect.top;
	return {
		x: alignEndX ? wrapperRect.right - (ghostSize?.width ?? 0) : wrapperRect.left,
		y
	};
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/steps/ghost-to-target-step.js
var GhostToTargetStep = class {
	state;
	targetZone;
	droppablesById;
	duration;
	easing;
	cancelled = false;
	constructor(state, targetZone, droppablesById, duration = DEFAULT_ANIMATION_CONFIG.drop.duration, easing = DEFAULT_ANIMATION_CONFIG.drop.easing) {
		this.state = state;
		this.targetZone = targetZone;
		this.droppablesById = droppablesById;
		this.duration = duration;
		this.easing = easing;
	}
	execute() {
		return new Promise((resolve, reject) => {
			if (!this.state.element || !this.state.transform) {
				resolve();
				return;
			}
			this.state.setAnimating(true);
			const startPos = { ...this.state.transform };
			const startTime = Date.now();
			const easeFn = parseEasing(this.easing);
			const finish = () => {
				this.state.setAnimating(false);
				resolve();
			};
			const animate = () => {
				try {
					if (this.cancelled) {
						finish();
						return;
					}
					const elapsed = Date.now() - startTime;
					const progress = Math.min(elapsed / this.duration, 1);
					const easedProgress = easeFn(progress);
					const targetPos = this.calculateTargetPosition();
					this.state.setTransform({
						x: startPos.x + (targetPos.x - startPos.x) * easedProgress,
						y: startPos.y + (targetPos.y - startPos.y) * easedProgress
					});
					if (progress < 1) requestAnimationFrame(animate);
					else finish();
				} catch (err) {
					this.state.setAnimating(false);
					reject(err);
				}
			};
			requestAnimationFrame(animate);
		});
	}
	cancel() {
		this.cancelled = true;
	}
	calculateTargetPosition() {
		const droppable = this.droppablesById.get(this.targetZone.containerId);
		const container = droppable?.element ?? null;
		if (!container || !droppable) return this.fallbackPosition();
		if (droppable.mode === "target") {
			const rect = container.getBoundingClientRect();
			const width = this.state.ghostSize?.width ?? 0;
			const height = this.state.ghostSize?.height ?? 0;
			return {
				x: rect.left + rect.width / 2 - width / 2,
				y: rect.top + rect.height / 2 - height / 2
			};
		}
		const slotTarget = computePreviewSlotTarget(droppable, this.targetZone.position, this.state.ghostSize);
		if (slotTarget) return slotTarget;
		return {
			x: container.getBoundingClientRect().left,
			y: this.targetZone.rect.y
		};
	}
	fallbackPosition() {
		return {
			x: this.targetZone.rect.x + (this.targetZone.rect.width - (this.state.ghostSize?.width ?? 0)) / 2,
			y: this.targetZone.rect.y + (this.targetZone.rect.height - (this.state.ghostSize?.height ?? 0)) / 2
		};
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/steps/ghost-return-step.js
/**
* Animates the ghost back to the dragged item's origin position.
*
* The step itself is layout-agnostic — it interpolates from the current ghost
* transform to the live origin slot rect each frame. Scroll-aware behaviour
* (scroll the container in lockstep when the origin slot is off-screen) is
* provided by the `scrollSync()` behavior wrapping this step.
*/
var GhostReturnStep = class {
	state;
	containerId;
	position;
	droppablesById;
	duration;
	easing;
	cancelled = false;
	constructor(state, containerId, position, droppablesById, duration = DEFAULT_ANIMATION_CONFIG.return.duration, easing = DEFAULT_ANIMATION_CONFIG.return.easing) {
		this.state = state;
		this.containerId = containerId;
		this.position = position;
		this.droppablesById = droppablesById;
		this.duration = duration;
		this.easing = easing;
	}
	execute() {
		return new Promise((resolve, reject) => {
			if (!this.state.element || !this.state.transform || !this.state.originalPosition) {
				resolve();
				return;
			}
			const fallbackPos = { ...this.state.originalPosition };
			const startPos = { ...this.state.transform };
			this.state.setAnimating(true);
			const startTime = Date.now();
			const easeFn = parseEasing(this.easing);
			const finish = () => {
				this.state.setAnimating(false);
				resolve();
			};
			const animate = () => {
				try {
					if (this.cancelled) {
						finish();
						return;
					}
					const progress = Math.min((Date.now() - startTime) / this.duration, 1);
					const eased = easeFn(progress);
					const target = this.getCurrentSlotPosition(fallbackPos);
					this.state.setTransform({
						x: startPos.x + (target.x - startPos.x) * eased,
						y: startPos.y + (target.y - startPos.y) * eased
					});
					if (progress < 1) requestAnimationFrame(animate);
					else finish();
				} catch (err) {
					this.state.setAnimating(false);
					reject(err);
				}
			};
			requestAnimationFrame(animate);
		});
	}
	cancel() {
		this.cancelled = true;
	}
	getCurrentSlotPosition(fallback) {
		if (!this.containerId) return fallback;
		const slotEl = this.getSlotWrapper();
		if (!slotEl) return fallback;
		const rect = slotEl.getBoundingClientRect();
		return {
			x: rect.left,
			y: rect.top
		};
	}
	/** Returns the slot wrapper element for the origin position, using entity lookup. */
	getSlotWrapper() {
		if (!this.containerId) return null;
		const droppable = this.droppablesById.get(this.containerId);
		const slotEl = droppable?.getSlotAt(this.position)?.element;
		if (slotEl) return slotEl;
		const container = droppable?.element;
		if (!container) return null;
		return DOMHelper.findPreviewSlot(container, this.position);
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/apply-behaviors.js
/**
* Resolves the effective behavior list for a droppable: per-strategy behaviors
* if non-empty, otherwise the controller-level defaults. The first listed
* behavior wraps outer-most.
*/
function resolveBehaviors(droppable, defaults) {
	const strategyBehaviors = droppable?.strategy.behaviors;
	if (strategyBehaviors && strategyBehaviors.length > 0) return strategyBehaviors;
	return defaults;
}
/**
* Wraps a base animation step with every behavior that provides
* `wrapDropAnimation`. Order matches the resolved behavior list — the first
* listed becomes the outer-most wrapper.
*/
function wrapWithBehaviors(step, behaviors, ctx) {
	let wrapped = step;
	for (let i = behaviors.length - 1; i >= 0; i--) {
		const b = behaviors[i];
		if (b.wrapDropAnimation) wrapped = b.wrapDropAnimation(wrapped, ctx);
	}
	return wrapped;
}
/**
* Finds the slot wrapper element of the destination position inside a
* droppable. Returns `null` for `target()` containers (no per-slot preview)
* or when no preview entity is registered for that position yet.
*/
function findTargetSlotWrapper(droppable, position) {
	if (!droppable || droppable.mode === "target") return null;
	const previewEl = (droppable.getSlotAt(position)?.preview ?? droppable.tailPreview)?.element;
	if (!previewEl) return null;
	return previewEl.parentElement ?? previewEl;
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/drop-animation-coordinator.js
var DropAnimationCoordinator = class {
	state;
	eventEmitter;
	scrollController;
	dropResolver;
	droppablesById;
	animation;
	defaultBehaviors;
	currentAnimation = null;
	lastPreviewKey = null;
	constructor(state, eventEmitter, scrollController, dropResolver, droppablesById = /* @__PURE__ */ new Map(), animation = DEFAULT_ANIMATION_CONFIG, defaultBehaviors = []) {
		this.state = state;
		this.eventEmitter = eventEmitter;
		this.scrollController = scrollController;
		this.dropResolver = dropResolver;
		this.droppablesById = droppablesById;
		this.animation = animation;
		this.defaultBehaviors = defaultBehaviors;
	}
	buildContext(droppable, position, duration, easing) {
		const layout = droppable?.layout;
		return {
			state: this.state,
			direction: layout === "horizontal" ? "horizontal" : "vertical",
			targetEl: findTargetSlotWrapper(droppable, position),
			container: droppable?.element ?? null,
			duration,
			easing,
			padding: droppable?.spacing ?? 0
		};
	}
	wrap(step, droppable, position, duration, easing) {
		return wrapWithBehaviors(step, resolveBehaviors(droppable, this.defaultBehaviors), this.buildContext(droppable, position, duration, easing));
	}
	setDefaultBehaviors(behaviors) {
		this.defaultBehaviors = behaviors;
	}
	setAnimationConfig(animation) {
		this.animation = animation;
	}
	updateDropPreview(pointer) {
		if (!this.state.dragging) {
			this.state.setDropPreview(null);
			return;
		}
		const targetZone = this.dropResolver.findZoneAt(pointer);
		if (targetZone) {
			this.notifyPreviewChange({
				containerId: targetZone.containerId,
				position: targetZone.position
			});
			if (this.state.skipDropPreviewAnimation) requestAnimationFrame(() => {
				this.state.setSkipDropPreviewAnimation(false);
			});
		} else if (this.state.dropPreview) {
			this.state.setDropPreview(null);
			this.lastPreviewKey = null;
		}
	}
	/** Set the active drop preview from outside the pointer path (e.g. keyboard navigation). Fires `onDragOver` like `updateDropPreview`. */
	setActivePreview(preview) {
		if (!this.state.dragging) return;
		this.notifyPreviewChange(preview);
		if (this.state.skipDropPreviewAnimation) requestAnimationFrame(() => {
			this.state.setSkipDropPreviewAnimation(false);
		});
	}
	notifyPreviewChange(preview) {
		this.state.setDropPreview(preview);
		const previewKey = `${preview.containerId}:${preview.position}`;
		if (previewKey === this.lastPreviewKey) return;
		const prevKey = this.lastPreviewKey;
		this.lastPreviewKey = previewKey;
		const sourceId = this.state.draggedItem;
		const element = this.state.element;
		if (!sourceId || !element) return;
		const originContainerId = this.state.originContainerId;
		const sourceDroppable = originContainerId ? this.droppablesById.get(originContainerId) : null;
		const targetDroppable = this.droppablesById.get(preview.containerId);
		if (!sourceDroppable || !targetDroppable) return;
		const itemInfo = {
			id: sourceId,
			data: this.state.draggedItemData,
			type: this.state.draggedType ?? void 0,
			element
		};
		const sourceInfo = sourceDroppable.toContainerInfo(this.state.originPosition);
		const currentInfo = targetDroppable.toContainerInfo(preview.position);
		let previousInfo = null;
		if (prevKey) {
			const sepIdx = prevKey.lastIndexOf(":");
			const prevContainerId = prevKey.slice(0, sepIdx);
			const prevPosition = parseInt(prevKey.slice(sepIdx + 1));
			const prevDroppable = this.droppablesById.get(prevContainerId);
			if (prevDroppable) previousInfo = prevDroppable.toContainerInfo(prevPosition);
		}
		const event = {
			item: itemInfo,
			source: sourceInfo,
			current: currentInfo,
			previous: previousInfo
		};
		this.eventEmitter.notifyDragOver(event);
	}
	performDrop(sourceId, sourceData, targetContainerId, position) {
		const element = this.state.element;
		const type = this.state.draggedType ?? void 0;
		const originContainerId = this.state.originContainerId;
		const originPosition = this.state.originPosition;
		const sourceDroppable = originContainerId ? this.droppablesById.get(originContainerId) : null;
		const targetDroppable = this.droppablesById.get(targetContainerId);
		const targetZone = this.state.zones.find((zone) => zone.containerId === targetContainerId && zone.position === position);
		this.state.setPerformingDrop(true);
		if (this.scrollController.stopOnDrop) this.scrollController.clearAll();
		const isCrossContainer = targetContainerId !== originContainerId;
		if (element && sourceDroppable && targetDroppable) {
			const dropEvent = {
				item: {
					id: sourceId,
					data: sourceData,
					type,
					element
				},
				source: sourceDroppable.toContainerInfo(originPosition),
				target: targetDroppable.toContainerInfo(position)
			};
			this.eventEmitter.notifyBeforeDrop(dropEvent);
		}
		const collapsePromise = isCrossContainer && element && sourceDroppable ? this.startSlotCollapse(element, sourceDroppable, sourceId, originPosition) : Promise.resolve();
		const onDropComplete = async () => {
			await collapsePromise;
			if (element && sourceDroppable && targetDroppable) {
				const itemInfo = {
					id: sourceId,
					data: sourceData,
					type,
					element
				};
				const sourceInfo = sourceDroppable.toContainerInfo(originPosition);
				const targetInfo = targetDroppable.toContainerInfo(position);
				const dropEvent = {
					item: itemInfo,
					source: sourceInfo,
					target: targetInfo
				};
				const dragEndEvent = {
					item: itemInfo,
					source: sourceInfo,
					target: targetInfo,
					cancelled: false
				};
				const srcScrollTarget = !sourceDroppable.isVirtualized ? sourceDroppable.element : void 0;
				const tgtScrollTarget = sourceDroppable !== targetDroppable && !targetDroppable.isVirtualized ? targetDroppable.element : void 0;
				const srcScroll = srcScrollTarget?.scrollTop;
				const tgtScroll = tgtScrollTarget?.scrollTop;
				this.eventEmitter.notifyDropCommit(dropEvent);
				this.eventEmitter.notifyDrop(dropEvent);
				this.finalizeDragEnd(dragEndEvent);
				queueMicrotask(() => queueMicrotask(() => {
					if (srcScroll !== void 0 && srcScrollTarget) srcScrollTarget.scrollTop = srcScroll;
					if (tgtScroll !== void 0 && tgtScrollTarget) tgtScrollTarget.scrollTop = tgtScroll;
				}));
			} else this.finalizeDragEnd(null);
		};
		if (targetZone && this.state.element && this.state.transform) {
			const baseStep = new GhostToTargetStep(this.state, targetZone, this.droppablesById, this.animation.drop.duration, this.animation.drop.easing);
			const wrapped = this.wrap(baseStep, targetDroppable ?? null, position, this.animation.drop.duration, this.animation.drop.easing);
			this.animate(wrapped, onDropComplete);
		} else onDropComplete();
	}
	endDrag(shouldAnimate = true) {
		const itemId = this.state.draggedItem;
		const session = this.state.session;
		const element = this.state.element;
		const type = this.state.draggedType ?? void 0;
		const originContainerId = this.state.originContainerId;
		const originPosition = this.state.originPosition;
		const sourceDroppable = originContainerId ? this.droppablesById.get(originContainerId) : null;
		let cancelledEvent = null;
		let dragEndEvent = null;
		if (itemId && element && sourceDroppable) {
			const itemInfo = {
				id: itemId,
				data: this.state.draggedItemData,
				type,
				element
			};
			const sourceInfo = sourceDroppable.toContainerInfo(originPosition);
			cancelledEvent = {
				item: itemInfo,
				source: sourceInfo
			};
			dragEndEvent = {
				item: itemInfo,
				source: sourceInfo,
				target: null,
				cancelled: true
			};
		}
		if (cancelledEvent) this.eventEmitter.notifyDropCancelled(cancelledEvent);
		if (shouldAnimate && session?.originContainerId) this.state.setDropPreview({
			containerId: session.originContainerId,
			position: session.originPosition
		});
		if (shouldAnimate && session) requestAnimationFrame(() => {
			const originId = this.state.originContainerId;
			const originPos = this.state.originPosition;
			const originDroppable = originId ? this.droppablesById.get(originId) ?? null : null;
			const baseStep = new GhostReturnStep(this.state, originId, originPos, this.droppablesById, this.animation.return.duration, this.animation.return.easing);
			const wrapped = this.wrap(baseStep, originDroppable, originPos, this.animation.return.duration, this.animation.return.easing);
			this.animate(wrapped, () => this.finalizeDragEnd(dragEndEvent));
		});
		else this.finalizeDragEnd(dragEndEvent);
	}
	cancelCurrentAnimation() {
		this.currentAnimation?.cancel();
	}
	destroy() {
		this.currentAnimation?.cancel();
	}
	startSlotCollapse(element, sourceDroppable, sourceId, originPosition) {
		const slotEl = element.parentElement;
		if (!slotEl?.hasAttribute("data-dnd-slot")) return Promise.resolve();
		const isHorizontal = sourceDroppable.layout === "horizontal";
		const slotSize = this.state.dragSlotSize;
		const fullSize = isHorizontal ? slotSize?.width ?? 0 : slotSize?.height ?? 0;
		const startDim = isHorizontal ? slotEl.offsetWidth : slotEl.offsetHeight;
		const computed = getComputedStyle(slotEl);
		const startMargin = isHorizontal ? parseFloat(computed.marginRight) || 0 : parseFloat(computed.marginBottom) || 0;
		const affectedDraggables = sourceDroppable.getSortedSlots().filter((s) => s.draggable.id !== sourceId && s.position > originPosition).map((s) => s.draggable.element);
		slotEl.style.flexShrink = "0";
		slotEl.style.overflow = "hidden";
		const duration = this.animation.slotCollapse.duration;
		const easeFn = parseEasing(this.animation.slotCollapse.easing);
		return new Promise((resolve) => {
			const startTime = performance.now();
			const tick = (now) => {
				const elapsed = now - startTime;
				const t = Math.min(elapsed / duration, 1);
				const eased = easeFn(t);
				const remaining = 1 - eased;
				const collapseAmount = (startDim + startMargin) * eased;
				if (isHorizontal) {
					slotEl.style.width = startDim * remaining + "px";
					slotEl.style.marginRight = startMargin * remaining + "px";
				} else {
					slotEl.style.height = startDim * remaining + "px";
					slotEl.style.marginBottom = startMargin * remaining + "px";
				}
				if (fullSize > 0 && affectedDraggables.length > 0) {
					const adj = -(fullSize - collapseAmount);
					for (const el of affectedDraggables) el.style.transform = isHorizontal ? `translate3d(${adj}px, 0, 0)` : `translate3d(0, ${adj}px, 0)`;
				}
				if (t < 1) requestAnimationFrame(tick);
				else resolve();
			};
			requestAnimationFrame(tick);
		});
	}
	animate(step, onComplete) {
		this.currentAnimation?.cancel();
		const pipeline = AnimationPipeline.chain(step);
		this.currentAnimation = pipeline;
		pipeline.execute().then(() => {
			this.currentAnimation = null;
			return onComplete();
		});
	}
	finalizeDragEnd(dragEndEvent) {
		this.lastPreviewKey = null;
		this.state.setSkipDropPreviewAnimation(true);
		this.scrollController.clearAll();
		this.state.reset();
		requestAnimationFrame(() => {
			this.state.setPerformingDrop(false);
		});
		if (dragEndEvent) this.eventEmitter.notifyDragEnd(dragEndEvent);
		setTimeout(() => {
			this.state.setSkipDropPreviewAnimation(false);
		}, 100);
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/dnd/drag-session.svelte.js
var DragSession = class {
	source;
	sourceContainer;
	startRect;
	dragSource;
	ghostTransform = {
		x: 0,
		y: 0
	};
	dropPreview = null;
	ghostSize = {
		width: 0,
		height: 0
	};
	slotSize = null;
	sources = /* @__PURE__ */ new Map();
	constructor(source, sourceContainer, startRect, initialTransform, dragSource = "user") {
		this.source = source;
		this.sourceContainer = sourceContainer;
		this.startRect = startRect;
		this.ghostTransform = initialTransform;
		this.dragSource = dragSource;
		this.ghostSize = {
			width: source.element.offsetWidth,
			height: source.element.offsetHeight
		};
		this.slotSize = source.slot ? source.slot.getSize() : null;
	}
	/**
	* Register a strategy-owned geometry source for a container. Called from
	* `ContainerStrategy.onSessionStart`, before any reactive translations are
	* applied to slot elements.
	*/
	setSource(containerId, source) {
		this.sources.set(containerId, source);
	}
	getSource(containerId) {
		return this.sources.get(containerId);
	}
	get itemId() {
		return this.source.id;
	}
	get element() {
		return this.source.element;
	}
	get itemData() {
		return this.source.data;
	}
	get draggedItemType() {
		return this.source.type ?? null;
	}
	get originContainerId() {
		return this.sourceContainer.id;
	}
	get originPosition() {
		return this.source.slot?.position ?? 0;
	}
	get originalPosition() {
		return {
			x: this.startRect.left,
			y: this.startRect.top
		};
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/dnd/dnd-simulator.js
var DndSimulator = class {
	state;
	droppablesById;
	slots;
	eventEmitter;
	animation;
	defaultBehaviors;
	layoutAnimating = false;
	constructor(state, droppablesById, slots, eventEmitter, animation = DEFAULT_ANIMATION_CONFIG, defaultBehaviors = []) {
		this.state = state;
		this.droppablesById = droppablesById;
		this.slots = slots;
		this.eventEmitter = eventEmitter;
		this.animation = animation;
		this.defaultBehaviors = defaultBehaviors;
	}
	setDefaultBehaviors(behaviors) {
		this.defaultBehaviors = behaviors;
	}
	setAnimationConfig(animation) {
		this.animation = animation;
	}
	/**
	* Animate a single item flying to a destination through the ghost system.
	*
	* @example
	* // Animate task `t1` from backlog to position 0 in in-progress.
	* await controller.animateItem('t1', {
	*     to: { containerId: 'in-progress', position: 0 }
	* })
	*
	* @example
	* // Undo a move — fly back to where it came from with scroll-aware return.
	* await controller.animateItem('t1', {
	*     to: { containerId: 'backlog', position: 4 },
	*     style: 'return'
	* })
	*/
	animateItem(itemId, options) {
		const { to, from, style = "drop", emitEvents = false, duration, easing, behaviors } = options;
		const sourceContainerId = from?.containerId ?? this.findItemContainer(itemId);
		if (!sourceContainerId) return Promise.reject(/* @__PURE__ */ new Error(`DndSimulator.animateItem: item "${itemId}" not found in any container`));
		const toPosition = to.position ?? 0;
		const useReturnStep = style === "return" && to.containerId === sourceContainerId;
		const baseTransition = useReturnStep ? this.animation.return : this.animation.drop;
		const stepDuration = duration ?? baseTransition.duration;
		const stepEasing = easing ?? baseTransition.easing;
		const makeStep = () => {
			const baseStep = useReturnStep ? new GhostReturnStep(this.state, to.containerId, toPosition, this.droppablesById, stepDuration, stepEasing) : new GhostToTargetStep(this.state, this.syntheticZone(to.containerId, toPosition), this.droppablesById, stepDuration, stepEasing);
			const targetDroppable = this.droppablesById.get(to.containerId) ?? null;
			return wrapWithBehaviors(baseStep, behaviors ?? resolveBehaviors(targetDroppable, this.defaultBehaviors), {
				state: this.state,
				direction: targetDroppable?.layout === "horizontal" ? "horizontal" : "vertical",
				targetEl: findTargetSlotWrapper(targetDroppable, toPosition),
				container: targetDroppable?.element ?? null,
				duration: stepDuration,
				easing: stepEasing,
				padding: targetDroppable?.spacing ?? 0
			});
		};
		const emitKind = style === "return" ? "cancel" : "drop";
		return this.run(itemId, sourceContainerId, to.containerId, toPosition, makeStep, emitEvents, emitKind);
	}
	/**
	* Animate a layout/state change. Captures item rects before `applyState`,
	* mutates state via `applyState`, then FLIPs items to their new positions.
	*
	* @example
	* // Sort the list and animate every item to its new spot.
	* await controller.animateLayout(() => {
	*     items = [...items].sort((a, b) => a.label.localeCompare(b.label))
	* })
	*
	* @example
	* // Swap two items by id and morph their class-driven shapes.
	* await controller.animateLayout(() => swap(a, b), {
	*     items: [a.id, b.id],
	*     morph: true
	* })
	*/
	async animateLayout(applyState, options = {}) {
		if (this.layoutAnimating) throw new Error("DndSimulator.animateLayout: another layout animation is already running");
		this.layoutAnimating = true;
		const { items, morph = false, duration = this.animation.layout.duration, easing = this.animation.layout.easing } = options;
		const ids = items ?? this.collectAllItemIds().filter((id) => id !== this.state.draggedItem);
		const oldRects = /* @__PURE__ */ new Map();
		const oldClasses = morph ? /* @__PURE__ */ new Map() : null;
		for (const id of ids) {
			const el = this.findElementById(id);
			if (!el) continue;
			oldRects.set(id, el.getBoundingClientRect());
			if (oldClasses) oldClasses.set(id, [...el.classList]);
		}
		const elements = [];
		try {
			const result = applyState();
			if (result && typeof result.then === "function") await result;
			for (const id of ids) {
				const el = this.findElementById(id);
				const oldRect = oldRects.get(id);
				if (!el || !oldRect) continue;
				const newRect = el.getBoundingClientRect();
				const dx = oldRect.left - newRect.left;
				const dy = oldRect.top - newRect.top;
				let addedClasses = [];
				if (oldClasses) {
					const old = oldClasses.get(id) ?? [];
					const newSet = new Set(el.classList);
					addedClasses = old.filter((c) => !newSet.has(c));
					for (const c of addedClasses) el.classList.add(c);
				}
				if (dx === 0 && dy === 0 && addedClasses.length === 0) continue;
				el.style.transition = "none";
				if (dx !== 0 || dy !== 0) el.style.transform = `translate(${dx}px, ${dy}px)`;
				elements.push({
					el,
					addedClasses
				});
			}
			if (elements.length === 0) return;
			await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
			const transitionProp = morph ? "all" : "transform";
			for (const { el, addedClasses } of elements) {
				el.style.transition = `${transitionProp} ${duration}ms ${easing}`;
				el.style.transform = "";
				for (const c of addedClasses) el.classList.remove(c);
			}
			await new Promise((resolve) => setTimeout(resolve, duration + 50));
		} finally {
			for (const { el, addedClasses } of elements) {
				el.style.transition = "";
				for (const c of addedClasses) el.classList.remove(c);
			}
			this.layoutAnimating = false;
		}
	}
	run(itemId, fromContainerId, toContainerId, toPosition, makeStep, emitEvents, emitKind) {
		return new Promise((resolve, reject) => {
			if (this.state.dragging) {
				reject(/* @__PURE__ */ new Error("DndSimulator: cannot animate while a drag is in progress"));
				return;
			}
			const fromDroppable = this.droppablesById.get(fromContainerId);
			if (!fromDroppable) {
				reject(/* @__PURE__ */ new Error(`DndSimulator: container "${fromContainerId}" not found`));
				return;
			}
			const fromSlot = fromDroppable.getSortedSlots().find((s) => s.draggable.id === itemId);
			if (!fromSlot) {
				reject(/* @__PURE__ */ new Error(`DndSimulator: item "${itemId}" not found in container "${fromContainerId}"`));
				return;
			}
			const element = fromSlot.draggable.element;
			const rect = element.getBoundingClientRect();
			const positionInFrom = fromSlot.position;
			let slotSize = fromSlot.getSize();
			if (toContainerId !== fromContainerId) {
				const toDroppable = this.droppablesById.get(toContainerId);
				if (toDroppable) {
					const toSlots = toDroppable.getSortedSlots();
					if (toSlots.length > 0) {
						const toSlotSize = toSlots[0].getSize();
						const gapH = toSlotSize.height - toSlots[0].draggable.element.offsetHeight;
						const gapW = toSlotSize.width - toSlots[0].draggable.element.offsetWidth;
						slotSize = {
							height: element.offsetHeight + Math.max(0, gapH),
							width: element.offsetWidth + Math.max(0, gapW)
						};
					}
				}
			}
			const session = new DragSession(fromSlot.draggable, fromDroppable, rect, {
				x: rect.left,
				y: rect.top
			}, "programmatic");
			session.slotSize = slotSize;
			session.ghostSize = {
				width: element.offsetWidth,
				height: element.offsetHeight
			};
			session.dropPreview = {
				containerId: toContainerId,
				position: toPosition
			};
			for (const droppable of this.droppablesById.values()) droppable.strategy.onSessionStart?.(droppable, session);
			this.state.startSession(session);
			this.state.setAnimating(true);
			const step = makeStep();
			requestAnimationFrame(() => {
				AnimationPipeline.chain(step).execute().then(() => {
					this.state.setPerformingDrop(true);
					if (emitEvents && this.eventEmitter) {
						const draggable = fromSlot.draggable;
						const itemInfo = {
							id: itemId,
							data: draggable.data,
							type: draggable.type,
							element
						};
						const sourceInfo = fromDroppable.toContainerInfo(positionInFrom >= 0 ? positionInFrom : 0);
						if (emitKind === "drop") {
							const toDroppable = this.droppablesById.get(toContainerId);
							if (toDroppable) {
								const dropEvent = {
									item: itemInfo,
									source: sourceInfo,
									target: toDroppable.toContainerInfo(toPosition)
								};
								this.eventEmitter.notifyDrop(dropEvent);
							}
						} else {
							const cancelEvent = {
								item: itemInfo,
								source: sourceInfo
							};
							this.eventEmitter.notifyDropCancelled(cancelEvent);
						}
					}
					this.cleanup();
					resolve();
				});
			});
		});
	}
	syntheticZone(containerId, position) {
		return {
			containerId,
			position,
			layout: "vertical",
			rect: {
				x: 0,
				y: 0,
				width: 0,
				height: 0
			}
		};
	}
	collectAllItemIds() {
		const ids = [];
		for (const slot of this.slots.values()) ids.push(slot.draggable.id);
		return ids;
	}
	findItemContainer(itemId) {
		for (const droppable of this.droppablesById.values()) if (droppable.getSortedSlots().some((s) => s.draggable.id === itemId)) return droppable.id;
		return null;
	}
	findElementById(id) {
		for (const slot of this.slots.values()) if (slot.draggable.id === id) return slot.draggable.element;
		return null;
	}
	cleanup() {
		this.state.setSkipDropPreviewAnimation(true);
		this.state.reset();
		requestAnimationFrame(() => {
			this.state.setPerformingDrop(false);
		});
		setTimeout(() => {
			this.state.setSkipDropPreviewAnimation(false);
		}, 100);
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/behaviors/auto-scroll.js
/**
* Edge-triggered auto-scroll while a drag is in progress.
*
* Built-in default — present in the controller's behavior list out of the box,
* so opting out means passing an explicit `behaviors` array without this entry.
*
* @example
* ```ts
* // Controller-level (also applies to non-droppable `data-dnd-scroll` wrappers)
* new DndController({
*     behaviors: [autoScroll({ zoneRatio: 0.2, maxSpeed: 20 })]
* })
*
* // Per-strategy override
* sortable({
*     layout: 'vertical',
*     behaviors: [autoScroll({ maxSpeed: 60 })]
* })
* ```
*/
function autoScroll(opts = {}) {
	return {
		name: "autoScroll",
		autoScrollConfig: opts
	};
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/direction-adapter.js
var VerticalDirectionAdapter = class {
	getScroll(container) {
		return container.scrollTop;
	}
	setScroll(container, value) {
		container.scrollTop = value;
	}
	getPosition(rect) {
		return rect.top;
	}
	getSize(rect) {
		return rect.height;
	}
	getEndPosition(rect, size) {
		return rect.top + size;
	}
};
var HorizontalDirectionAdapter = class {
	getScroll(container) {
		return container.scrollLeft;
	}
	setScroll(container, value) {
		container.scrollLeft = value;
	}
	getPosition(rect) {
		return rect.left;
	}
	getSize(rect) {
		return rect.width;
	}
	getEndPosition(rect, size) {
		return rect.left + size;
	}
};
function getDirectionAdapter(direction) {
	return direction === "horizontal" ? new HorizontalDirectionAdapter() : new VerticalDirectionAdapter();
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/scroll-sync-calculator.js
var ANIMATION_DURATION = {
	SCROLL_MIN: 400,
	SCROLL_MAX: 1500
};
var SCROLL_SPEED_PX_PER_SEC = 1800;
var ScrollSyncCalculator = class {
	calculateScrollTarget(params) {
		const { preview, container, expectedSize, direction, padding = 0 } = params;
		const adapter = getDirectionAdapter(direction);
		const previewRect = preview.getBoundingClientRect();
		const containerRect = container.getBoundingClientRect();
		const startScroll = adapter.getScroll(container);
		const containerSize = adapter.getSize(containerRect);
		const containerStart = adapter.getPosition(containerRect);
		const containerEnd = containerStart + containerSize;
		const previewSize = adapter.getSize(previewRect) || expectedSize;
		const previewStart = adapter.getPosition(previewRect);
		const previewEnd = adapter.getEndPosition(previewRect, previewSize);
		const visibleStart = containerStart + padding;
		const visibleEnd = containerEnd - padding;
		let targetScroll = startScroll;
		if (previewStart < visibleStart) targetScroll = startScroll - (visibleStart - previewStart);
		else if (previewEnd > visibleEnd) targetScroll = startScroll + (previewEnd - visibleEnd);
		const finalScroll = Math.max(0, targetScroll);
		return {
			targetScroll: finalScroll,
			scrollDelta: finalScroll - startScroll
		};
	}
	calculateAdaptiveDuration(scrollDistance) {
		const idealDuration = scrollDistance / SCROLL_SPEED_PX_PER_SEC * 1e3;
		return Math.max(ANIMATION_DURATION.SCROLL_MIN, Math.min(ANIMATION_DURATION.SCROLL_MAX, idealDuration));
	}
	calculateFinalGhostPosition(params) {
		const { previewRect, scrollDelta, direction } = params;
		if (direction === "horizontal") return {
			x: previewRect.left - scrollDelta,
			y: previewRect.top
		};
		else return {
			x: previewRect.left,
			y: previewRect.top - scrollDelta
		};
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/scroll-sync-runner.js
var calc = new ScrollSyncCalculator();
/**
* Builds an adaptive scroll-sync plan that ferries a ghost to a target element
* inside a scrollable container. Used when the target element is off-screen:
* the container scrolls in lockstep with the ghost flight so the ghost never
* disappears past the container's viewport.
*
* Caller drives the rAF loop and supplies its own cancellation check; this
* helper stays loop-agnostic so different animation steps can share the same
* scroll-aware behaviour.
*/
function planScrollSync(args) {
	const { state, container, targetEl, direction, padding = 0, snapToTargetOnFinalize = true } = args;
	const adapter = getDirectionAdapter(direction);
	const startScroll = adapter.getScroll(container);
	const startGhostPos = { ...state.transform ?? {
		x: 0,
		y: 0
	} };
	const previewRect = targetEl.getBoundingClientRect();
	const expectedSize = direction === "horizontal" ? state.ghostSize?.width ?? 0 : state.ghostSize?.height ?? 0;
	const { targetScroll, scrollDelta } = calc.calculateScrollTarget({
		preview: targetEl,
		container,
		expectedSize,
		direction,
		padding
	});
	const duration = calc.calculateAdaptiveDuration(Math.abs(scrollDelta));
	const finalGhostPos = calc.calculateFinalGhostPosition({
		previewRect,
		scrollDelta,
		direction
	});
	return {
		duration,
		update(eased) {
			adapter.setScroll(container, startScroll + scrollDelta * eased);
			state.setTransform({
				x: startGhostPos.x + (finalGhostPos.x - startGhostPos.x) * eased,
				y: startGhostPos.y + (finalGhostPos.y - startGhostPos.y) * eased
			});
		},
		finalize() {
			adapter.setScroll(container, targetScroll);
			if (snapToTargetOnFinalize) {
				const finalRect = targetEl.getBoundingClientRect();
				state.setTransform({
					x: finalRect.left,
					y: finalRect.top
				});
			}
		}
	};
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/behaviors/scroll-sync.js
/**
* Wraps the drop / return animation: when the destination slot is hidden
* enough inside its scrollable container, the container scrolls together
* with the ghost flight instead of letting the ghost fly off-screen.
*
* Built-in default — present in the controller's behavior list out of the box.
*
* @example
* ```ts
* sortable({
*     layout: 'vertical',
*     behaviors: [scrollSync({ threshold: 0.5 })]
* })
* ```
*/
function scrollSync(opts = {}) {
	const threshold = opts.threshold ?? 1;
	return {
		name: "scrollSync",
		wrapDropAnimation(next, ctx) {
			let cancelled = false;
			return {
				execute() {
					return new Promise((resolve) => {
						if (!ctx.targetEl || !ctx.container || threshold <= 0) {
							next.execute().then(resolve);
							return;
						}
						if (DOMHelper.computeVisibleFraction(ctx.targetEl, ctx.container) >= threshold) {
							next.execute().then(resolve);
							return;
						}
						ctx.state.setAnimating(true);
						const plan = planScrollSync({
							state: ctx.state,
							container: ctx.container,
							targetEl: ctx.targetEl,
							direction: ctx.direction,
							padding: ctx.padding
						});
						const startTime = Date.now();
						const easeFn = parseEasing(ctx.easing);
						const animate = () => {
							if (cancelled) {
								ctx.state.setAnimating(false);
								resolve();
								return;
							}
							const progress = Math.min((Date.now() - startTime) / plan.duration, 1);
							plan.update(easeFn(progress));
							if (progress < 1) requestAnimationFrame(animate);
							else {
								plan.finalize();
								ctx.state.setAnimating(false);
								resolve();
							}
						};
						requestAnimationFrame(animate);
					});
				},
				cancel() {
					cancelled = true;
					next.cancel?.();
				}
			};
		}
	};
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/animation/keyboard-flight.js
/** Cancellable rAF runner for keyboard-driven ghost flights. A new `run`/`animateTo` replaces any in-flight. */
var KeyboardFlight = class {
	state;
	rafId = null;
	constructor(state) {
		this.state = state;
	}
	run(plan, easing) {
		this.cancel();
		const startTime = performance.now();
		const easeFn = parseEasing(easing);
		const tick = (now) => {
			const progress = Math.min((now - startTime) / plan.duration, 1);
			plan.update(easeFn(progress));
			if (progress < 1) this.rafId = requestAnimationFrame(tick);
			else {
				plan.finalize?.();
				this.rafId = null;
			}
		};
		this.rafId = requestAnimationFrame(tick);
	}
	animateTo(target, options) {
		const start = this.state.transform;
		if (!start) {
			this.cancel();
			this.state.setTransform(target);
			return;
		}
		const startPos = {
			x: start.x,
			y: start.y
		};
		const state = this.state;
		this.run({
			duration: options.duration,
			update(eased) {
				state.setTransform({
					x: startPos.x + (target.x - startPos.x) * eased,
					y: startPos.y + (target.y - startPos.y) * eased
				});
			}
		}, options.easing);
	}
	cancel() {
		if (this.rafId !== null) {
			cancelAnimationFrame(this.rafId);
			this.rafId = null;
		}
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/scroll/scroll-into-view.js
var SCROLL_OVERFLOW_VALUES = /* @__PURE__ */ new Set([
	"auto",
	"scroll",
	"overlay"
]);
function isScrollableY(el, style) {
	return SCROLL_OVERFLOW_VALUES.has(style.overflowY) && el.scrollHeight > el.clientHeight;
}
function isScrollableX(el, style) {
	return SCROLL_OVERFLOW_VALUES.has(style.overflowX) && el.scrollWidth > el.clientWidth;
}
function* scrollableAncestors(start) {
	let parent = start.parentElement;
	while (parent) {
		const style = window.getComputedStyle(parent);
		if (isScrollableY(parent, style) || isScrollableX(parent, style)) yield parent;
		parent = parent.parentElement;
	}
}
/**
* Find the nearest scrollable ancestor of `slotEl` where the slot sits outside
* the visible band (container rect minus `padding` on each edge), and return
* the axis that needs to scroll. Returns `null` when the slot is already fully
* inside every scrollable ancestor.
*/
function findScrollTarget(slotEl, padding = 0) {
	if (!isBrowser) return null;
	for (const container of scrollableAncestors(slotEl)) {
		const slotRect = slotEl.getBoundingClientRect();
		const containerRect = container.getBoundingClientRect();
		const style = window.getComputedStyle(container);
		if (isScrollableY(container, style)) {
			if (slotRect.top < containerRect.top + padding || slotRect.bottom > containerRect.bottom - padding) return {
				container,
				direction: "vertical"
			};
		}
		if (isScrollableX(container, style)) {
			if (slotRect.left < containerRect.left + padding || slotRect.right > containerRect.right - padding) return {
				container,
				direction: "horizontal"
			};
		}
	}
	return null;
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/dnd/dnd-controller.svelte.js
var DndController = class {
	state = new DndState();
	eventEmitter = new DndEventEmitter();
	translationEngine;
	dropResolver;
	scrollController;
	animationCoordinator;
	simulator;
	modifiers;
	keyboardFlight = null;
	lastPointer = null;
	droppables = new SvelteMap();
	droppablesById = new SvelteMap();
	/**
	* Global element→Slot lookup used by sensors and attachSlot.
	* @internal
	*/
	slots = /* @__PURE__ */ new Map();
	/** Current drag session. Read-only — stored in DndState. */
	get session() {
		return this.state.session;
	}
	debug = false;
	sensors = void 0;
	announcements = void 0;
	defaultBehaviors = [];
	/**
	* Reactive resolved animation config. DndPreview, DndProvider, DndDraggable
	* and DndDroppable read live values from here for delays, durations and
	* easings.
	*/
	animation = DEFAULT_ANIMATION_CONFIG;
	constructor({ animation, behaviors, debug = false, sensors, collision, modifiers = [], announcements } = {}) {
		this.debug = debug;
		this.sensors = sensors ?? [new PointerSensor(), new KeyboardSensor()];
		this.announcements = announcements;
		this.modifiers = modifiers;
		this.animation = resolveAnimationConfig(animation);
		this.defaultBehaviors = behaviors ?? [autoScroll(), scrollSync()];
		this.translationEngine = new TranslationEngine(this.state, this.droppables);
		this.dropResolver = new DropResolver(this.state, this.droppablesById, collision);
		this.scrollController = new ScrollController(this.state, {
			onZoneRefresh: () => this.eventEmitter.notifyZonesInvalidated(),
			onMouseUpdate: (x, y) => this.updateMousePosition(x, y),
			resolveAutoScrollConfig: (container) => this.resolveAutoScrollConfig(container),
			stopOnDrop: this.controllerAutoScrollConfig()?.stopOnDrop ?? false
		});
		this.animationCoordinator = new DropAnimationCoordinator(this.state, this.eventEmitter, this.scrollController, this.dropResolver, this.droppablesById, this.animation, this.defaultBehaviors);
		this.simulator = new DndSimulator(this.state, this.droppablesById, this.slots, this.eventEmitter, this.animation, this.defaultBehaviors);
	}
	/** First `autoScroll(...)` config among the controller's default behaviors. */
	controllerAutoScrollConfig() {
		return this.defaultBehaviors.find((b) => b.autoScrollConfig)?.autoScrollConfig ?? null;
	}
	/** Looks up the active auto-scroll config for any scrollable element ScrollController encounters. */
	resolveAutoScrollConfig(container) {
		const dropId = container.getAttribute("data-dnd-drop-id");
		if (dropId) return resolveBehaviors(this.droppablesById.get(dropId) ?? null, this.defaultBehaviors).find((b) => b.autoScrollConfig)?.autoScrollConfig ?? null;
		return this.controllerAutoScrollConfig();
	}
	/**
	* CSS translate offsets for each draggable item during an active drag. Keyed by item id.
	* @internal
	*/
	get translations() {
		return this.translationEngine.translations;
	}
	/**
	* Extra margin for the cross-container drop target so it grows in layout flow,
	* preventing translated items from visually overflowing into siblings.
	* null when not in a cross-container drag.
	* @internal
	*/
	get dropTargetPadding() {
		return this.translationEngine.dropTargetPadding;
	}
	/** `true` while the user is dragging an item. */
	get dragging() {
		return this.state.dragging;
	}
	/** The DOM element currently being dragged. */
	get element() {
		return this.state.element;
	}
	/** @internal Alias of `element` used by `DroppableControllerRef` to disambiguate the dragged element from other DOM elements a consumer might track. */
	get draggedElement() {
		return this.state.element;
	}
	/** Current `{ x, y }` transform of the ghost element. */
	get transform() {
		return this.state.transform;
	}
	/** Id of the item being dragged. */
	get draggedItem() {
		return this.state.draggedItem;
	}
	/** `type` field from the dragged item's data, used for accept filtering. */
	get draggedType() {
		return this.state.draggedType;
	}
	/** Full data object of the dragged item. */
	get draggedItemData() {
		return this.state.draggedItemData;
	}
	/** Width/height of the dragged element. */
	get ghostSize() {
		return this.state.ghostSize;
	}
	/** `true` while the ghost is animating back to its origin. */
	get animatingReturn() {
		return this.state.animating;
	}
	/** Current drop preview (target container + insertion position). */
	get dropPreview() {
		return this.state.dropPreview;
	}
	firstSlotRectCache = /* @__PURE__ */ new Map();
	#dropPreviewSize = derived(
		/**
		* Reactive size for sizing ghost/preview to match the destination layout.
		* Returns `null` when no drop preview is active, the target is empty, no
		* first slot is mounted yet, or the target uses `target()` strategy (which
		* doesn't constrain item size at all).
		*
		* Mixes target-sibling and dragged-item dimensions based on the target's
		* layout — only the cross-axis is borrowed, because that's where target-side
		* layout shrinkage shows up (e.g. a scrollbar narrowing items):
		*
		* - `vertical` sortable: width from target sibling, height from dragged.
		* - `horizontal` sortable: height from target sibling, width from dragged.
		* - `grid` sortable: both from target sibling (cells constrain both axes).
		*
		* For dimensions taken from the dragged item, falls back to the target
		* sibling when `ghostSize` is missing (defensive — should always be set
		* during an active preview).
		*/
		() => {
			const preview = this.state.dropPreview;
			if (!preview) return null;
			const droppable = this.droppablesById.get(preview.containerId);
			if (!droppable || droppable.mode !== "sortable") return null;
			const draggedId = this.state.draggedItem;
			const firstSlot = droppable.getSortedSlots().find((s) => s.draggable?.id !== draggedId);
			if (!firstSlot?.draggable?.element) return null;
			const slotId = firstSlot.draggable.id;
			let cached = this.firstSlotRectCache.get(preview.containerId);
			if (!cached || cached.slotId !== slotId) {
				const r = firstSlot.draggable.element.getBoundingClientRect();
				cached = {
					slotId,
					width: r.width,
					height: r.height
				};
				this.firstSlotRectCache.set(preview.containerId, cached);
			}
			const ghost = this.state.ghostSize;
			const ghostW = ghost?.width ?? cached.width;
			const ghostH = ghost?.height ?? cached.height;
			const layout = droppable.layout;
			if (layout === "horizontal") return {
				width: ghostW,
				height: cached.height
			};
			if (layout === "grid") return {
				width: cached.width,
				height: cached.height
			};
			return {
				width: cached.width,
				height: ghostH
			};
		}
	);
	get dropPreviewSize() {
		return this.#dropPreviewSize();
	}
	set dropPreviewSize($$value) {
		return this.#dropPreviewSize($$value);
	}
	get dropZones() {
		return this.state.zones;
	}
	/** @internal */
	get debugZones() {
		return this.state.debugZones;
	}
	/**
	* Drop zones filtered to only those that accept the currently dragged item type.
	* @internal
	*/
	get filteredDropZones() {
		return this.dropResolver.filteredZones;
	}
	/** `true` while the drop animation is in progress. */
	get performingDrop() {
		return this.state.performingDrop;
	}
	/** @internal */
	get skipDropPreviewAnimation() {
		return this.state.skipDropPreviewAnimation;
	}
	/** `'user'` during real drag, `'programmatic'` during simulation. */
	get dragSource() {
		return this.state.dragSource;
	}
	/** Fired when a drag begins. */
	onDragStart(cb) {
		return this.eventEmitter.onDragStart(cb);
	}
	/** Fired when a drag ends (drop or cancel). */
	onDragEnd(cb) {
		return this.eventEmitter.onDragEnd(cb);
	}
	/** Fired when a drag is cancelled (ghost returns to origin, no drop occurred). */
	onDropCancelled(cb) {
		return this.eventEmitter.onDropCancelled(cb);
	}
	/** Fired when an item is successfully dropped into a container. */
	onDrop(cb) {
		return this.eventEmitter.onDrop(cb);
	}
	/**
	* Fired the moment a drop is accepted — before the ghost starts flying to the
	* target. The item is still rendered in its source container, so handlers must
	* not move it between containers here (that would unmount the element the ghost
	* animates from). Use it for projections that don't touch the item itself:
	* counters, badges, placeholder state.
	*/
	onBeforeDrop(cb) {
		return this.eventEmitter.onBeforeDrop(cb);
	}
	/**
	* Fired when the ghost has landed, immediately before {@link onDrop} — the point
	* where the item may safely be moved in your data model.
	*/
	onDropCommit(cb) {
		return this.eventEmitter.onDropCommit(cb);
	}
	/** Fired each time the drag-over target (container + position) changes. */
	onDragOver(cb) {
		return this.eventEmitter.onDragOver(cb);
	}
	/**
	* Fired after auto-scroll moves a container, invalidating existing drop zone
	* coordinates. Subscribe to recalculate zones if you manage them manually.
	*/
	onZonesInvalidated(cb) {
		return this.eventEmitter.onZonesInvalidated(cb);
	}
	/** @internal */
	setSkipDropPreviewAnimation(value) {
		this.state.setSkipDropPreviewAnimation(value);
	}
	updateTransform(rawTransform) {
		if (this.modifiers.length === 0) {
			this.state.setTransform(rawTransform);
			return;
		}
		const initialTransform = this.state.session?.ghostTransform ?? rawTransform;
		const ghostSize = this.state.ghostSize ?? {
			width: 0,
			height: 0
		};
		const originContainerId = this.state.session?.originContainerId ?? "";
		let transform = rawTransform;
		for (const modifier of this.modifiers) transform = modifier({
			transform,
			initialTransform,
			ghostSize,
			originContainerId
		});
		this.state.setTransform(transform);
	}
	updateMousePosition(mouseX, mouseY) {
		this.lastPointer = {
			x: mouseX,
			y: mouseY
		};
		if (this.state.dragging && !this.state.performingDrop) this.animationCoordinator.updateDropPreview({
			x: mouseX,
			y: mouseY
		});
	}
	/**
	* Re-resolve the drop preview against the last known pointer position without
	* a new pointer event. Used when zones shift under a stationary cursor, such
	* as scrolling the container mid-drag.
	*/
	recomputeDropPreview() {
		if (!this.lastPointer) return;
		if (this.state.dragging && !this.state.performingDrop) this.animationCoordinator.updateDropPreview(this.lastPointer);
	}
	handleAutoScroll(mouseX, mouseY) {
		if (this.state.dragging && !this.state.performingDrop) this.scrollController.handleAutoScroll(mouseX, mouseY);
	}
	/** @internal */
	navigate(direction) {
		if (!this.state.dragging) return;
		const session = this.state.session;
		if (!session) return;
		const current = this.state.dropPreview ?? {
			containerId: session.originContainerId,
			position: session.originPosition
		};
		const currentDroppable = this.droppablesById.get(current.containerId);
		if (!currentDroppable) return;
		const target = this.isMainAxisDirection(currentDroppable.layout, direction) ? this.navigateWithinContainer(currentDroppable, current.position, direction) : this.navigateAcrossContainers(currentDroppable, current.position, direction);
		if (target) this.applyKeyboardTarget(target);
	}
	isMainAxisDirection(layout, direction) {
		if (direction === "home" || direction === "end") return true;
		if (layout === "grid") return true;
		if (layout === "horizontal") return direction === "left" || direction === "right";
		return direction === "up" || direction === "down";
	}
	validPositions(droppable) {
		const itemCount = droppable.itemCount;
		const max = this.state.session?.originContainerId === droppable.id ? itemCount - 1 : itemCount;
		const out = [];
		for (let i = 0; i <= max; i++) out.push(i);
		return out;
	}
	slotOrTailRect(droppable, position) {
		const slotEl = droppable.getSlotAt(position)?.element;
		if (slotEl) return slotEl.getBoundingClientRect();
		if (position === droppable.itemCount) {
			const tailEl = droppable.tailPreview?.element?.parentElement;
			if (tailEl) return tailEl.getBoundingClientRect();
		}
		return null;
	}
	navigateWithinContainer(droppable, currentPosition, direction) {
		const positions = this.validPositions(droppable);
		if (positions.length === 0) return null;
		if (direction === "home") return {
			containerId: droppable.id,
			position: positions[0]
		};
		if (direction === "end") return {
			containerId: droppable.id,
			position: positions[positions.length - 1]
		};
		const currentIdx = positions.indexOf(currentPosition);
		const safeIdx = currentIdx === -1 ? 0 : currentIdx;
		if (droppable.layout === "grid") return this.navigateWithinGrid(droppable, positions, safeIdx, direction);
		const next = positions[direction === "down" || direction === "right" ? safeIdx + 1 : safeIdx - 1];
		if (next === void 0) return null;
		return {
			containerId: droppable.id,
			position: next
		};
	}
	navigateWithinGrid(droppable, positions, currentIdx, direction) {
		const currentPos = positions[currentIdx];
		const currentRect = this.slotOrTailRect(droppable, currentPos);
		if (!currentRect) {
			const next = positions[direction === "down" || direction === "right" ? currentIdx + 1 : currentIdx - 1];
			if (next === void 0) return null;
			return {
				containerId: droppable.id,
				position: next
			};
		}
		const isHorizontal = direction === "left" || direction === "right";
		const isForward = direction === "down" || direction === "right";
		const bandHalf = isHorizontal ? currentRect.height / 2 : currentRect.width / 2;
		const currentMain = isHorizontal ? currentRect.left + currentRect.width / 2 : currentRect.top + currentRect.height / 2;
		const currentCross = isHorizontal ? currentRect.top + currentRect.height / 2 : currentRect.left + currentRect.width / 2;
		let best = null;
		let bestScore = 1e400;
		for (const position of positions) {
			if (position === currentPos) continue;
			const rect = this.slotOrTailRect(droppable, position);
			if (!rect) continue;
			const main = isHorizontal ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
			const cross = isHorizontal ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
			const dMain = main - currentMain;
			if (isForward ? dMain <= 0 : dMain >= 0) continue;
			if (isHorizontal) {
				if (!(Math.abs(cross - currentCross) < bandHalf)) continue;
				const score = Math.abs(dMain);
				if (score < bestScore) {
					bestScore = score;
					best = position;
				}
			} else {
				const score = Math.abs(dMain) * 2 + Math.abs(cross - currentCross);
				if (score < bestScore) {
					bestScore = score;
					best = position;
				}
			}
		}
		if (best === null) return null;
		return {
			containerId: droppable.id,
			position: best
		};
	}
	navigateAcrossContainers(currentDroppable, currentPosition, direction) {
		const isHorizontal = direction === "left" || direction === "right";
		const draggedType = this.state.draggedType ?? void 0;
		const candidates = [];
		for (const droppable of this.droppablesById.values()) {
			if (droppable.disabled) continue;
			if (droppable.mode !== "sortable") continue;
			if (!droppable.acceptsType(draggedType)) continue;
			candidates.push({
				droppable,
				rect: droppable.element.getBoundingClientRect()
			});
		}
		candidates.sort((a, b) => isHorizontal ? a.rect.left - b.rect.left : a.rect.top - b.rect.top);
		const currentIdx = candidates.findIndex((c) => c.droppable.id === currentDroppable.id);
		if (currentIdx === -1) return null;
		const next = candidates[direction === "down" || direction === "right" ? currentIdx + 1 : currentIdx - 1];
		if (!next) return null;
		const nextPositions = this.validPositions(next.droppable);
		if (nextPositions.length === 0) return null;
		const refRect = this.slotOrTailRect(currentDroppable, currentPosition);
		if (!refRect) return {
			containerId: next.droppable.id,
			position: nextPositions[0]
		};
		const refCoord = isHorizontal ? refRect.top + refRect.height / 2 : refRect.left + refRect.width / 2;
		let best = nextPositions[0];
		let bestDist = 1e400;
		for (const position of nextPositions) {
			const slotRect = this.slotOrTailRect(next.droppable, position);
			if (!slotRect) continue;
			const center = isHorizontal ? slotRect.top + slotRect.height / 2 : slotRect.left + slotRect.width / 2;
			const dist = Math.abs(center - refCoord);
			if (dist < bestDist) {
				bestDist = dist;
				best = position;
			}
		}
		return {
			containerId: next.droppable.id,
			position: best
		};
	}
	applyKeyboardTarget(target) {
		const targetDroppable = this.droppablesById.get(target.containerId);
		if (!targetDroppable) return;
		this.animationCoordinator.setActivePreview({
			containerId: target.containerId,
			position: target.position
		});
		requestAnimationFrame(() => {
			if (!this.state.dragging) return;
			const preview = this.state.dropPreview;
			if (preview?.containerId !== target.containerId) return;
			if (preview?.position !== target.position) return;
			const slotEl = findTargetSlotWrapper(targetDroppable, target.position);
			const padding = targetDroppable.spacing ?? 0;
			const flightCfg = this.animation.keyboardFlight;
			const flight = this.getKeyboardFlight();
			const ghostSize = this.state.ghostSize;
			const scrollTarget = slotEl ? findScrollTarget(slotEl, padding) : null;
			if (slotEl && scrollTarget) {
				this.runScrollSyncFlight(flight, flightCfg, targetDroppable, target.position, slotEl, scrollTarget.container, scrollTarget.direction, padding, ghostSize);
				return;
			}
			const ghostTarget = computePreviewSlotTarget(targetDroppable, target.position, ghostSize);
			if (ghostTarget) {
				flight.animateTo(ghostTarget, flightCfg);
				return;
			}
			const fallback = this.state.zones.find((z) => z.containerId === target.containerId && z.position === target.position);
			if (fallback) flight.animateTo({
				x: fallback.rect.x + (fallback.rect.width - (ghostSize?.width ?? 0)) / 2,
				y: fallback.rect.y
			}, flightCfg);
		});
	}
	runScrollSyncFlight(flight, flightCfg, droppable, position, slotEl, container, direction, padding, ghostSize) {
		const adapter = getDirectionAdapter(direction);
		const ghostW = ghostSize?.width ?? 0;
		const ghostH = ghostSize?.height ?? 0;
		const previewRect = slotEl.getBoundingClientRect();
		const previewEntity = droppable.getSlotAt(position)?.preview ?? droppable.tailPreview;
		const previewHorizontal = previewEntity?.isHorizontal ?? false;
		const alignEnd = previewEntity?.align === "end";
		const currentGhostX = alignEnd && previewHorizontal ? previewRect.right - ghostW : previewRect.left;
		const currentGhostY = alignEnd && !previewHorizontal ? previewRect.bottom - ghostH : previewRect.top;
		const containerRect = container.getBoundingClientRect();
		const startScroll = adapter.getScroll(container);
		let scrollDelta = 0;
		let ghostFinalX = currentGhostX;
		let ghostFinalY = currentGhostY;
		if (direction === "vertical") {
			const visibleTop = containerRect.top + padding;
			const visibleBottom = containerRect.bottom - padding;
			if (currentGhostY < visibleTop) {
				ghostFinalY = visibleTop;
				scrollDelta = currentGhostY - visibleTop;
			} else if (currentGhostY + ghostH > visibleBottom) {
				ghostFinalY = visibleBottom - ghostH;
				scrollDelta = currentGhostY + ghostH - visibleBottom;
			}
		} else {
			const visibleLeft = containerRect.left + padding;
			const visibleRight = containerRect.right - padding;
			if (currentGhostX < visibleLeft) {
				ghostFinalX = visibleLeft;
				scrollDelta = currentGhostX - visibleLeft;
			} else if (currentGhostX + ghostW > visibleRight) {
				ghostFinalX = visibleRight - ghostW;
				scrollDelta = currentGhostX + ghostW - visibleRight;
			}
		}
		if (scrollDelta === 0) {
			flight.animateTo({
				x: currentGhostX,
				y: currentGhostY
			}, flightCfg);
			return;
		}
		const targetScroll = startScroll + scrollDelta;
		const startGhost = { ...this.state.transform ?? {
			x: 0,
			y: 0
		} };
		const state = this.state;
		flight.run({
			duration: flightCfg.duration,
			update(eased) {
				adapter.setScroll(container, startScroll + scrollDelta * eased);
				state.setTransform({
					x: startGhost.x + (ghostFinalX - startGhost.x) * eased,
					y: startGhost.y + (ghostFinalY - startGhost.y) * eased
				});
			},
			finalize: () => {
				adapter.setScroll(container, targetScroll);
				const snap = computePreviewSlotTarget(droppable, position, ghostSize);
				if (snap) state.setTransform(snap);
			}
		}, flightCfg.easing);
	}
	getKeyboardFlight() {
		if (!this.keyboardFlight) this.keyboardFlight = new KeyboardFlight(this.state);
		return this.keyboardFlight;
	}
	performDrop(sourceId, sourceData, targetContainerId, position) {
		this.animationCoordinator.performDrop(sourceId, sourceData, targetContainerId, position);
	}
	/** Cancel the current drag and animate the ghost back to its origin. */
	endDrag(shouldAnimate = true) {
		this.keyboardFlight?.cancel();
		this.animationCoordinator.endDrag(shouldAnimate);
	}
	/**
	* Recalculate drop zones for a Droppable entity. Called by Droppable.invalidateZones().
	* @internal
	*/
	refreshDroppableZones(droppable) {
		const newZones = droppable.strategy.calculateDropZones(droppable, this.state.session);
		const otherZones = this.state.zones.filter((z) => z.containerId !== droppable.id);
		this.state.setDropZones([...otherZones, ...newZones]);
	}
	/**
	* Replace the controller-level default `behaviors` at runtime. Per-strategy
	* `behaviors` set on a `sortable()` / `target()` instance are unaffected.
	* Changes take effect on the next scroll tick / next drop animation.
	*/
	setBehaviors(behaviors) {
		this.defaultBehaviors = behaviors;
		this.scrollController.updateOptions({ stopOnDrop: this.controllerAutoScrollConfig()?.stopOnDrop ?? false });
		this.animationCoordinator.setDefaultBehaviors(behaviors);
		this.simulator.setDefaultBehaviors(behaviors);
	}
	/**
	* Update animation config at runtime. Accepts a partial — provided fields
	* override, omitted fields keep their current value. Changes propagate
	* reactively to every live DndPreview, DndDraggable, DndDroppable, and to
	* the next drop / return / FLIP animation.
	*/
	setAnimation(config = {}) {
		this.animation = resolveAnimationConfig(config, this.animation);
		this.animationCoordinator.setAnimationConfig(this.animation);
		this.simulator.setAnimationConfig(this.animation);
	}
	/** Toggle dev warnings (duplicate positions, etc.) at runtime. */
	setDebug(value) {
		this.debug = value;
	}
	/**
	* Replace the active sensors at runtime. Pass `undefined` to fall back to
	* the default `[PointerSensor, KeyboardSensor]` set.
	*/
	setSensors(sensors) {
		this.sensors = sensors ?? [new PointerSensor(), new KeyboardSensor()];
	}
	/**
	* Replace the screen-reader announcement strings at runtime. Pass
	* `undefined` to restore the defaults.
	*/
	setAnnouncements(announcements) {
		this.announcements = announcements;
	}
	/**
	* Replace the active transform modifier pipeline at runtime. Pass an empty
	* array to disable all modifiers.
	*/
	setModifiers(modifiers) {
		this.modifiers = modifiers;
	}
	/** Toggle visual overlay of drop zones — useful for debugging layout. */
	toggleDebugZones() {
		this.state.toggleDebugZones();
	}
	/** Delegates to {@link DndSimulator.animateItem}. */
	animateItem(itemId, options) {
		return this.simulator.animateItem(itemId, options);
	}
	/** Delegates to {@link DndSimulator.animateLayout}. */
	animateLayout(applyState, options) {
		return this.simulator.animateLayout(applyState, options);
	}
	/**
	* @attach handler for DndDroppable — registers a Droppable in the entity maps
	* and binds its strategy to controller state on first attach.
	* @internal
	*/
	attachDroppable(droppable) {
		return (element) => {
			droppable.element = element;
			droppable.strategy.bindContext?.({
				state: this.state,
				droppablesById: this.droppablesById
			});
			this.droppables.set(element, droppable);
			this.droppablesById.set(droppable.id, droppable);
			droppable.setupEventListeners();
			return () => {
				this.droppables.delete(element);
				this.droppablesById.delete(droppable.id);
				droppable.destroy();
				this.state.setDropZones(this.state.zones.filter((z) => z.containerId !== droppable.id));
			};
		};
	}
	/**
	* Start a drag session from an entity-based Draggable.
	* The same DragSession instance is shared with DndState.
	* @internal
	*/
	startSession(draggable, initialTransform) {
		const slot = draggable.slot;
		const sourceContainer = slot.droppable;
		const newSession = new DragSession(draggable, sourceContainer, draggable.element.getBoundingClientRect(), initialTransform, "user");
		for (const droppable of this.droppablesById.values()) droppable.strategy.onSessionStart?.(droppable, newSession);
		this.firstSlotRectCache.clear();
		this.state.startSession(newSession);
		this.state.setSkipDropPreviewAnimation(true);
		const startEvent = {
			item: {
				id: draggable.id,
				data: draggable.data,
				type: draggable.type,
				element: draggable.element
			},
			source: sourceContainer.toContainerInfo(slot.position)
		};
		this.eventEmitter.notifyDragStart(startEvent);
		return newSession;
	}
	/**
	* Cancel the current drag session (no drop, no return animation).
	* @internal
	*/
	cancelSession() {
		this.endDrag(false);
	}
	/**
	* Commit the current drag session — perform drop if a valid target exists,
	* otherwise animate the ghost back to origin.
	* @internal
	*/
	commitSession() {
		this.keyboardFlight?.cancel();
		const dropPreview = this.state.dropPreview;
		const session = this.state.session;
		const srcId = session?.source.id ?? this.state.draggedItem;
		const srcData = session?.source.data ?? this.state.draggedItemData;
		if (dropPreview && srcId) {
			this.state.setSkipDropPreviewAnimation(true);
			this.animationCoordinator.performDrop(srcId, srcData, dropPreview.containerId, dropPreview.position);
		} else this.endDrag(true);
	}
	/** Release all resources. Call when the `DndProvider` is destroyed. */
	destroy() {
		this.keyboardFlight?.cancel();
		this.animationCoordinator.destroy();
		this.scrollController.destroy();
		this.eventEmitter.destroy();
		this.state.reset();
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/types.js
var defaultAnnouncements = {
	onDragStart: ({ item }) => `Started dragging item ${item.id}.`,
	onDragOver: ({ item, current }) => `Item ${item.id} is over ${current.id} at position ${current.position}.`,
	onDrop: ({ item, target }) => `Dropped item ${item.id} into ${target.id} at position ${target.position}.`,
	onCancel: ({ item }) => `Dragging ${item.id} was cancelled.`
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/components/DndProvider.svelte
function DndProvider($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** Optional `DndController` instance. If omitted, one is created and destroyed with the provider. */
		/** Optional snippet for rendering a custom ghost. Falls back to a DOM clone of the dragged element. */
		let { children, ghost, $$slots, $$events, ...rest } = $$props;
		const dragController = run(() => rest.controller) ?? new DndController();
		const ownsController = run(() => !rest.controller);
		setContext("dnd", dragController);
		let announcement = "";
		derived(() => ({
			...defaultAnnouncements,
			...dragController.announcements
		}));
		onDestroy(() => {
			if (ownsController) dragController.destroy();
		});
		children($$renderer);
		$$renderer.push(`<!----> <div aria-live="assertive" aria-atomic="true" class="dnd-sr-only svelte-1q992x2">${escape_html(announcement)}</div> `);
		if ((dragController.dragging || dragController.animatingReturn) && dragController.element && dragController.transform && dragController.ghostSize) {
			$$renderer.push("<!--[0-->");
			const previewSize = dragController.dropPreviewSize;
			const ghostW = previewSize?.width ?? dragController.ghostSize.width;
			const ghostH = previewSize?.height ?? dragController.ghostSize.height;
			const resize = dragController.animation.ghostResize;
			$$renderer.push(`<div${attr_class("dnd-ghost svelte-1q992x2", void 0, { "dnd-ghost--returning": dragController.animatingReturn })} data-dnd-dragged-element=""${attr_style(` left: ${stringify(dragController.transform.x)}px; top: ${stringify(dragController.transform.y)}px; width: ${stringify(ghostW)}px; height: ${stringify(ghostH)}px; --dnd-ghost-resize-duration: ${stringify(resize.duration)}ms; --dnd-ghost-resize-easing: ${stringify(resize.easing)}; `)}>`);
			if (ghost && dragController.draggedItem) {
				$$renderer.push("<!--[0-->");
				ghost($$renderer, {
					element: dragController.element,
					data: dragController.draggedItemData,
					itemId: dragController.draggedItem
				});
				$$renderer.push(`<!---->`);
			} else $$renderer.push(`<!--[-1--><div style="display: contents"></div>`);
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (dragController.debugZones && dragController.dropZones) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array = ensure_array_like(dragController.dragging ? dragController.filteredDropZones : dragController.dropZones);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let zone = each_array[$$index];
				$$renderer.push(`<div${attr_class("dnd-debug-zone svelte-1q992x2", void 0, { "dnd-debug-zone--first": zone.position === 0 })}${attr_style(`left: ${stringify(zone.rect.x)}px; top: ${stringify(zone.rect.y)}px; width: ${stringify(zone.rect.width)}px; height: ${stringify(zone.rect.height)}px;`)}><span class="dnd-debug-zone__label svelte-1q992x2">${escape_html(zone.containerId)} pos:${escape_html(zone.position)}</span></div>`);
			}
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/entities/slot.js
var Slot = class {
	element;
	draggable;
	preview = void 0;
	droppable;
	position;
	constructor(position) {
		this.position = position;
	}
	/**
	* Replaces DOMHelper.calculateSlotSize — finds neighbors via droppable.getSlotAt()
	* instead of DOM traversal. Preserves all 4 edge cases of the original implementation.
	*/
	getSize() {
		const nextSlot = this.droppable.getSlotAt(this.position + 1);
		const prevSlot = this.droppable.getSlotAt(this.position - 1);
		if (nextSlot) {
			const elementRect = this.element.getBoundingClientRect();
			const nextRect = nextSlot.element.getBoundingClientRect();
			return {
				width: nextRect.left - elementRect.left,
				height: nextRect.top - elementRect.top
			};
		} else if (prevSlot) {
			const elementRect = this.element.getBoundingClientRect();
			const prevRect = prevSlot.element.getBoundingClientRect();
			const gapH = elementRect.top - (prevRect.top + prevSlot.draggable.element.offsetHeight);
			const gapW = elementRect.left - (prevRect.left + prevSlot.draggable.element.offsetWidth);
			return {
				width: this.draggable.element.offsetWidth + Math.max(0, gapW),
				height: this.draggable.element.offsetHeight + Math.max(0, gapH)
			};
		} else {
			const spacing = this.droppable?.spacing ?? 0;
			const isHorizontal = this.droppable?.layout === "horizontal";
			return {
				width: this.draggable.element.offsetWidth + (isHorizontal ? spacing : 0),
				height: this.draggable.element.offsetHeight + (isHorizontal ? 0 : spacing)
			};
		}
	}
	getBoundingRect() {
		return this.element.getBoundingClientRect();
	}
	/**
	* @attach handler — sets element, links Draggable↔Slot, registers data-dnd-drag-id.
	* Called via {@attach slot.attachDraggable(draggable)} on the inner draggable div.
	*/
	attachDraggable(draggable) {
		return (element) => {
			draggable.element = element;
			draggable.slot = this;
			this.draggable = draggable;
			return () => {
				draggable.destroy();
			};
		};
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/entities/draggable.svelte.js
var DEFAULT_SENSORS = [new PointerSensor()];
var Draggable = class {
	element;
	slot;
	id;
	data;
	type;
	disabled;
	sensors;
	isDragging = false;
	dragOccurred = false;
	translate = {
		x: 0,
		y: 0
	};
	dragOffset = {
		x: 0,
		y: 0
	};
	activeActivation = null;
	controller;
	constructor(config, controller) {
		this.id = config.id;
		this.data = config.data;
		this.type = config.type;
		this.disabled = config.disabled ?? false;
		this.sensors = config.sensors;
		this.controller = controller;
	}
	get isDraggingSession() {
		return this.controller.session?.source === this;
	}
	getCenter() {
		const rect = this.element.getBoundingClientRect();
		return {
			x: rect.left + rect.width / 2,
			y: rect.top + rect.height / 2
		};
	}
	handlePointerDown = (e) => {
		if (this.disabled) return;
		if (!this.element) return;
		const sensors = this.getSensors();
		for (const sensor of sensors) {
			const activationRef = { current: null };
			const activation = sensor.activate(e, this.element, {
				onStart: (transform) => {
					this.dragOffset = activationRef.current?.offset ?? {
						x: 0,
						y: 0
					};
					this.startDragSession(transform);
				},
				onMove: (transform, mouseX, mouseY) => {
					this.handleDragMove(transform, mouseX, mouseY);
				},
				onEnd: () => {
					this.handleDragEnd();
				},
				onCancel: () => {
					this.handleDragCancel();
				},
				onNavigate: (direction) => {
					this.controller.navigate(direction);
				}
			});
			if (activation) {
				activationRef.current = activation;
				this.activeActivation = activation;
				this.dragOffset = activation.offset;
				break;
			}
		}
	};
	handleKeyDown = (e) => {
		if (this.isDragging) return;
		if (this.disabled) return;
		if (!this.element) return;
		const sensors = this.getSensors();
		let handled = false;
		for (const sensor of sensors) {
			const activationRef = { current: null };
			const activation = sensor.activate(e, this.element, {
				onStart: (transform) => {
					this.dragOffset = activationRef.current?.offset ?? {
						x: 0,
						y: 0
					};
					this.startDragSession(transform);
				},
				onMove: (transform, mouseX, mouseY) => {
					this.handleDragMove(transform, mouseX, mouseY);
				},
				onEnd: () => {
					this.handleDragEnd();
				},
				onCancel: () => {
					this.handleDragCancel();
				},
				onNavigate: (direction) => {
					this.controller.navigate(direction);
				}
			});
			if (activation) {
				activationRef.current = activation;
				this.activeActivation = activation;
				this.dragOffset = activation.offset;
				handled = true;
				break;
			}
		}
		if (!handled && (e.key === "Enter" || e.key === " ")) this.element.click();
	};
	destroy() {
		this.activeActivation?.destroy();
		this.activeActivation = null;
	}
	getSensors() {
		if (this.sensors) return this.sensors;
		if (this.controller.sensors) return this.controller.sensors;
		return DEFAULT_SENSORS;
	}
	startDragSession(initialTransform) {
		if (this.isDragging) return;
		this.isDragging = true;
		this.dragOccurred = true;
		this.controller.startSession(this, initialTransform);
		this.controller.updateMousePosition?.(initialTransform.x + this.dragOffset.x, initialTransform.y + this.dragOffset.y);
	}
	handleDragMove(transform, mouseX, mouseY) {
		if (!this.isDragging) return;
		this.controller.updateTransform(transform);
		this.controller.updateMousePosition?.(mouseX, mouseY);
		this.controller.handleAutoScroll?.(mouseX, mouseY);
	}
	handleDragEnd() {
		if (!this.isDragging) return;
		this.isDragging = false;
		this.activeActivation = null;
		const dropPreview = this.controller.dropPreview;
		if (dropPreview) {
			this.controller.setSkipDropPreviewAnimation(true);
			this.controller.performDrop(this.id, this.data, dropPreview.containerId, dropPreview.position);
		} else this.controller.endDrag(true);
	}
	handleDragCancel() {
		if (!this.isDragging) return;
		this.isDragging = false;
		this.activeActivation = null;
		this.controller.endDrag(false);
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/entities/preview.svelte.js
var Preview = class {
	element;
	slot = void 0;
	droppable = void 0;
	position = 0;
	height = 0;
	width = 0;
	revealed = false;
	instant = false;
	showDelay;
	hideDelay;
	controller;
	showTimer = null;
	collapseTimer = null;
	constructor(controller, init) {
		this.controller = controller;
		this.slot = init.slot;
		this.droppable = init.droppable;
		this.position = init.position;
		this.showDelay = init.config?.showDelay ?? 300;
		this.hideDelay = init.config?.hideDelay ?? 200;
	}
	get containerId() {
		return this.slot?.droppable?.id ?? this.droppable?.id ?? "";
	}
	get isHorizontal() {
		return this.slot?.droppable?.isHorizontal ?? this.droppable?.isHorizontal ?? false;
	}
	get isVisible() {
		const dp = this.controller.dropPreview;
		const cid = this.containerId;
		if (!cid) return false;
		return !!dp && dp.containerId === cid && dp.position === this.position;
	}
	/**
	* Which edge of the slot wrapper the preview anchors to.
	* Computed from this slot's translate — a negative translate means the slot
	* has moved backward, so the ghost lands at the far edge of the wrapper.
	* Tail previews (no slot) always anchor to 'start'.
	*/
	get align() {
		const id = this.slot?.draggable?.id;
		if (!id) return "start";
		const translate = this.controller.translations.get(id) ?? {
			x: 0,
			y: 0
		};
		return (this.isHorizontal ? translate.x : translate.y) < 0 ? "end" : "start";
	}
	show() {
		const previewSize = this.controller.dropPreviewSize;
		const ghostSize = this.controller.ghostSize;
		this.height = previewSize?.height ?? ghostSize?.height ?? 0;
		this.width = previewSize?.width ?? ghostSize?.width ?? 0;
		if (this.collapseTimer) {
			clearTimeout(this.collapseTimer);
			this.collapseTimer = null;
		}
		if (run(() => this.controller.skipDropPreviewAnimation)) {
			if (this.showTimer) {
				clearTimeout(this.showTimer);
				this.showTimer = null;
			}
			this.revealed = true;
			this.instant = true;
			requestAnimationFrame(() => {
				this.instant = false;
			});
		} else if (!this.showTimer) this.showTimer = setTimeout(() => {
			this.revealed = true;
			this.showTimer = null;
		}, this.showDelay);
	}
	hide(instant = false) {
		if (this.showTimer) {
			clearTimeout(this.showTimer);
			this.showTimer = null;
		}
		this.revealed = false;
		if (this.collapseTimer) {
			clearTimeout(this.collapseTimer);
			this.collapseTimer = null;
		}
		if (instant) {
			this.instant = true;
			this.height = 0;
			this.width = 0;
			requestAnimationFrame(() => {
				this.instant = false;
			});
		} else {
			this.instant = false;
			this.collapseTimer = setTimeout(() => {
				this.height = 0;
				this.width = 0;
				this.collapseTimer = null;
			}, this.hideDelay);
		}
	}
	destroy() {
		if (this.showTimer) clearTimeout(this.showTimer);
		if (this.collapseTimer) clearTimeout(this.collapseTimer);
	}
	/** @attach handler — sets element reference and links to slot or droppable (tail preview). */
	attach() {
		return (element) => {
			this.element = element;
			if (this.slot) this.slot.preview = this;
			else if (this.droppable) this.droppable.tailPreview = this;
			return () => {
				this.destroy();
				if (this.slot) this.slot.preview = void 0;
				else if (this.droppable) this.droppable.tailPreview = void 0;
			};
		};
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/components/DndPreview.svelte
function DndPreview($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** Pass a Slot entity — container and layout are resolved from slot.droppable. */
		/** Tail preview: pass the Droppable entity directly. */
		/** Position within the droppable (required). */
		let { slot, droppable, position, class: className = "" } = $$props;
		const dndController = getContext("dnd");
		const preview = new Preview(dndController, run(() => ({
			slot,
			droppable,
			position,
			config: {
				showDelay: dndController?.animation.preview.show.delay,
				hideDelay: dndController?.animation.preview.hide.delay
			}
		})));
		const showT = derived(() => dndController?.animation.preview.show ?? {
			duration: 200,
			easing: "ease"
		});
		const hideT = derived(() => dndController?.animation.preview.hide ?? {
			duration: 200,
			easing: "ease"
		});
		$$renderer.push(`<div data-dnd-preview=""${attr("data-dnd-preview-position", position)}${attr_class(`dnd-preview ${stringify(className)}`, "svelte-g0h9rd", {
			"dnd-preview--revealed": preview.revealed,
			"dnd-preview--instant": preview.instant,
			"dnd-preview--align-bottom": preview.align === "end" && !preview.isHorizontal,
			"dnd-preview--align-right": preview.align === "end" && preview.isHorizontal
		})}${attr_style("", {
			height: `${preview.height}px`,
			width: `${preview.width}px`,
			visibility: preview.height === 0 ? "hidden" : void 0,
			"--dnd-preview-duration-in": `${showT().duration}ms`,
			"--dnd-preview-duration-out": `${hideT().duration}ms`,
			"--dnd-preview-easing-in": showT().easing,
			"--dnd-preview-easing-out": hideT().easing
		})}></div>`);
	});
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/components/DndDraggable.svelte
function DndDraggable($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** Unique item identifier. */
		/** Item type; matched against the target droppable's `accepts` filter. */
		/** Arbitrary data attached to the item, surfaced on drag/drop events. */
		/** When `true`, dragging is prevented. */
		/** Per-item sensor override; falls back to the controller's sensors. */
		/** CSS class forwarded to the draggable element. */
		/** Zero-based index of this item within its parent container's list. Required for `sortable` mode. */
		let { id, type = void 0, data = {}, disabled = false, sensors = void 0, class: className, children, position = void 0 } = $$props;
		const dndController = getContext("dnd");
		const droppable = getContext("dnd-droppable");
		if (!dndController) throw new Error("[svelte-dnd] <DndDraggable> must be rendered inside a <DndProvider>.");
		if (!droppable) throw new Error("[svelte-dnd] <DndDraggable> must be rendered inside a <DndDroppable>.");
		getContext("dnd-position-registry");
		const slot = new Slot(run(() => position ?? 0));
		const draggable = new Draggable(run(() => ({
			id,
			type,
			data,
			disabled,
			sensors
		})), dndController);
		const translate = derived(() => dndController?.translations.get(id) ?? {
			x: 0,
			y: 0
		});
		const suppressSpacing = derived(() => {
			if (position === void 0 || !droppable) return false;
			const total = droppable.itemCount;
			if (!(position === total - 1)) return false;
			const preview = dndController?.dropPreview;
			return !(preview && preview.containerId === droppable.id && preview.position === total);
		});
		const spacingPx = derived(() => {
			if (suppressSpacing() || droppable?.spacing === void 0) return 0;
			return droppable.spacing;
		});
		const performingDrop = derived(() => dndController?.performingDrop ?? false);
		const isGhostActive = derived(() => draggable.isDragging || dndController?.animatingReturn === true && dndController?.draggedItem === id || dndController?.performingDrop === true && dndController?.draggedItem === id);
		const shift = derived(() => dndController?.animation.siblingShift ?? {
			duration: 200,
			easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)"
		});
		$$renderer.push(`<div class="dnd-slot" data-dnd-slot=""${attr_style(`position: relative; overflow: visible; ${droppable?.layout === "grid" ? "" : droppable?.layout === "horizontal" ? `margin-right: ${spacingPx()}px` : `margin-bottom: ${spacingPx()}px`}`)}>`);
		if (position !== void 0) {
			$$renderer.push("<!--[0-->");
			DndPreview($$renderer, {
				slot,
				position
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div${attr_class(`dnd-draggable ${stringify(className ?? "")}`, "svelte-1u089dy", {
			"dnd-draggable--dragging": isGhostActive(),
			"dnd-draggable--disabled": disabled
		})} role="button"${attr("tabindex", disabled ? -1 : 0)} aria-roledescription="draggable item" data-dnd-draggable=""${attr("data-dnd-drag-id", id)}${attr_style(`transform: translate3d(${stringify(translate().x)}px, ${stringify(translate().y)}px, 0); transition: ${isGhostActive() || performingDrop() ? "none" : `transform ${shift().duration}ms ${shift().easing}`}`)}>`);
		children($$renderer);
		$$renderer.push(`<!----></div></div>`);
	});
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/entities/droppable.svelte.js
var Droppable = class {
	element;
	id;
	data;
	disabled;
	collision;
	accepts;
	strategy;
	spacing = void 0;
	slots = new SvelteMap();
	tailPreview = void 0;
	controller;
	scrollListeners = [];
	scrollTimeout = null;
	unsubscribeDragStart;
	unsubscribeZonesInvalidated;
	unsubscribeDragEnd;
	constructor(config, controller) {
		this.id = config.id;
		this.data = config.data;
		this.disabled = config.disabled ?? false;
		this.collision = config.collision;
		this.accepts = config.accepts;
		this.strategy = config.strategy;
		this.controller = controller;
	}
	get mode() {
		return this.strategy.mode;
	}
	get layout() {
		return this.strategy.layout ?? "vertical";
	}
	get isHorizontal() {
		return this.layout === "horizontal";
	}
	/**
	* Number of items the container holds in its public list (the array users
	* splice into on drop). For DOM-rendered lists this is `slots.size`; for
	* virtualized strategies it comes from the strategy's virtual source so
	* "last slot" / "tail position" math reflects the full data length, not the
	* mounted window.
	*/
	get itemCount() {
		const reported = this.strategy.virtual?.itemCount?.();
		if (typeof reported === "number" && reported >= 0) return reported;
		return this.slots.size;
	}
	/**
	* Whether this container delegates its scroll viewport to a virtualizer
	* (virtua, tanstack/virtual, …) rather than scrolling its own element.
	* The drop coordinator uses this to skip its DOM scroll save/restore for
	* virtualized droppables — those manage their own scroll-jump compensation
	* and an extra write fights it.
	*/
	get isVirtualized() {
		return !!this.strategy.virtual;
	}
	/** Build a public-facing snapshot for event callbacks. */
	toContainerInfo(position) {
		return {
			id: this.id,
			data: this.data,
			layout: this.layout,
			mode: this.mode,
			disabled: this.disabled,
			accepts: this.accepts,
			position
		};
	}
	get isOver() {
		return this.controller.session?.dropPreview?.containerId === this.id;
	}
	/**
	* @attach handler — registers a Slot with this droppable and the global controller slots map.
	* Called via {@attach droppable.attachSlot(slot)} on the wrapper element in DndDraggable.
	*/
	attachSlot(slot) {
		return (element) => {
			slot.element = element;
			slot.droppable = this;
			this.slots.set(element, slot);
			this.controller.slots.set(element, slot);
			return () => {
				if (this.controller.session?.source.slot === slot) this.controller.cancelSession();
				this.slots.delete(element);
				this.controller.slots.delete(element);
			};
		};
	}
	getSlotAt(position) {
		for (const slot of this.slots.values()) if (slot.position === position) return slot;
	}
	getSortedSlots() {
		return Array.from(this.slots.values()).sort((a, b) => a.position - b.position);
	}
	acceptsType(type) {
		if (!this.accepts) return true;
		if (!type) return true;
		if (Array.isArray(this.accepts)) return this.accepts.includes(type);
		return this.accepts === type;
	}
	getScrollOffset() {
		if (!this.element) return {
			x: 0,
			y: 0
		};
		return {
			x: this.element.scrollLeft,
			y: this.element.scrollTop
		};
	}
	invalidateZones() {
		if (!this.element || this.disabled) return;
		if (this.controller.draggedElement?.contains(this.element)) return;
		this.controller.refreshDroppableZones(this);
	}
	setupEventListeners() {
		this.unsubscribeDragStart = this.controller.onDragStart(() => {
			this.invalidateZones();
			this.setupScrollListeners();
		});
		this.unsubscribeZonesInvalidated = this.controller.onZonesInvalidated(() => {
			this.invalidateZones();
		});
		this.unsubscribeDragEnd = this.controller.onDragEnd(() => {
			this.cleanupScrollListeners();
		});
	}
	handleScroll = () => {
		if (this.controller.dragging) {
			if (this.scrollTimeout) clearTimeout(this.scrollTimeout);
			this.scrollTimeout = setTimeout(() => {
				this.invalidateZones();
				this.controller.recomputeDropPreview();
				this.scrollTimeout = null;
			}, 10);
		}
	};
	setupScrollListeners() {
		if (!isBrowser) return;
		let parent = this.element;
		while (parent) {
			const style = window.getComputedStyle(parent);
			if ([
				"auto",
				"scroll",
				"overlay"
			].includes(style.overflowY) || [
				"auto",
				"scroll",
				"overlay"
			].includes(style.overflowX)) this.addScrollListener(parent);
			parent = parent.parentElement;
		}
		this.element?.querySelectorAll("[data-dnd-scroll]").forEach((el) => this.addScrollListener(el));
		window.addEventListener("scroll", this.handleScroll, { passive: true });
	}
	addScrollListener(el) {
		if (this.scrollListeners.includes(el)) return;
		el.addEventListener("scroll", this.handleScroll, { passive: true });
		this.scrollListeners.push(el);
	}
	cleanupScrollListeners() {
		this.scrollListeners.forEach((el) => el.removeEventListener("scroll", this.handleScroll));
		if (isBrowser) window.removeEventListener("scroll", this.handleScroll);
		this.scrollListeners = [];
		if (this.scrollTimeout) {
			clearTimeout(this.scrollTimeout);
			this.scrollTimeout = null;
		}
	}
	destroy() {
		this.cleanupScrollListeners();
		this.unsubscribeDragStart?.();
		this.unsubscribeZonesInvalidated?.();
		this.unsubscribeDragEnd?.();
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/components/DndDroppable.svelte
function DndDroppable($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** Unique container identifier. */
		/**
		* Container strategy — defines mode, layout, and drop-zone geometry.
		* Use the `sortable()` or `target()` factory functions.
		*
		* @example
		* ```svelte
		* <DndDroppable strategy={sortable({ layout: 'grid', flow: 'row' })} />
		* <DndDroppable strategy={target()} />
		* ```
		*/
		/** Arbitrary data attached to the container, surfaced on drop events. */
		/** When `true`, drops are not allowed. */
		/**
		* Collision detection algorithm for this container.
		* Overrides the global `collision` set on `DndController`.
		* Defaults to `centerPoint` if neither is set.
		*
		* @example
		* ```svelte
		* <DndDroppable collision={overlap('25%')} />
		* ```
		*/
		/** Item type(s) this container accepts. If omitted, accepts everything. */
		/**
		* Gap between draggable items in pixels.
		* Applied as margin between adjacent `[data-dnd-slot]` elements (not after the last one).
		* Useful as a drop-in for `space-y-*` / `space-x-*` without requiring Tailwind.
		*/
		/** CSS class forwarded to the root element. */
		let { id, strategy, data = {}, disabled = false, collision = void 0, accepts = void 0, spacing = void 0, children, class: className } = $$props;
		const dndController = getContext("dnd");
		if (!dndController) throw new Error("[svelte-dnd] <DndDroppable> must be rendered inside a <DndProvider>.");
		if (dndController.debug) setContext("dnd-position-registry", /* @__PURE__ */ new Map());
		const droppable = new Droppable(run(() => ({
			id,
			data,
			disabled,
			collision,
			accepts,
			strategy
		})), dndController);
		setContext("dnd-droppable", droppable);
		const crossContainerSpacer = derived(() => {
			const info = dndController?.dropTargetPadding;
			if (!info || info.containerId !== id) return {
				x: 0,
				y: 0
			};
			return {
				x: info.x,
				y: info.y
			};
		});
		const tailPosition = derived(() => {
			if (!dndController?.dropPreview || dndController.dropPreview.containerId !== id) return -1;
			return droppable.itemCount;
		});
		let lastValidTailPosition = 0;
		const spacerHeight = derived(() => {
			if (crossContainerSpacer().y === 0) return 0;
			const tailActive = tailPosition() >= 0 && dndController?.dropPreview?.position === tailPosition();
			return Math.max(0, crossContainerSpacer().y - (tailActive ? spacing ?? 0 : 0));
		});
		const isSortable = derived(() => strategy.mode === "sortable");
		const shift = derived(() => dndController?.animation.siblingShift ?? {
			duration: 200,
			easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)"
		});
		$$renderer.push(`<div${attr_class(`dnd-droppable ${stringify(className ?? "")}`, "svelte-iprn0y", { "dnd-droppable--disabled": disabled })}${attr("aria-dropeffect", disabled ? "none" : "move")} data-dnd-droppable=""${attr("data-dnd-drop-id", id)}${attr("data-dnd-layout", strategy.mode === "sortable" ? strategy.layout ?? "vertical" : void 0)}>`);
		children?.($$renderer);
		$$renderer.push(`<!----> `);
		if (isSortable()) {
			$$renderer.push(`<!--[0--><div style="position: relative">`);
			DndPreview($$renderer, {
				droppable,
				position: tailPosition() >= 0 ? tailPosition() : lastValidTailPosition
			});
			$$renderer.push(`<!----></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div aria-hidden="true"${attr_style(`height: ${stringify(spacerHeight())}px; width: ${crossContainerSpacer().x > 0 ? crossContainerSpacer().x + "px" : "0"}; flex-shrink: 0; transition: ${dndController?.dragging ? `height ${shift().duration}ms ${shift().easing}, width ${shift().duration}ms ${shift().easing}` : "none"}`)}></div></div>`);
	});
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/zones/layout-snapshot.js
/**
* Capture the current layout of a droppable's slots. Must be called at drag start,
* before any translations are applied. Uses the slot wrapper element (not the inner
* draggable) because the wrapper never receives transforms — its rect is always
* the true layout rect.
*/
function captureLayoutSnapshot(droppable, draggedId) {
	const container = droppable.element;
	const containerRect = container.getBoundingClientRect();
	const scrollLeft = container.scrollLeft;
	const scrollTop = container.scrollTop;
	const slots = droppable.getSortedSlots();
	const rects = [];
	let draggedIndex = -1;
	for (const slot of slots) {
		const r = slot.element.getBoundingClientRect();
		rects.push({
			slotId: slot.draggable.id,
			position: slot.position,
			offsetLeft: r.left - containerRect.left + scrollLeft,
			offsetTop: r.top - containerRect.top + scrollTop,
			width: r.width,
			height: r.height
		});
		if (slot.draggable.id === draggedId) draggedIndex = rects.length - 1;
	}
	return {
		containerId: droppable.id,
		rects,
		draggedIndex
	};
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/zones/sortable-source.js
/**
* Source backed by a one-shot DOM snapshot taken at drag start. All rects are
* known up front — `visibleRects` just clips the snapshot to the live viewport,
* `mountedSlots` returns every slot in the snapshot.
*/
var DomSortableSource = class {
	snapshot;
	draggedId;
	constructor(snapshot, draggedId) {
		this.snapshot = snapshot;
		this.draggedId = draggedId;
	}
	get containerId() {
		return this.snapshot.containerId;
	}
	get draggedIndex() {
		return this.snapshot.draggedIndex;
	}
	visibleRects(ctx) {
		const { containerRect, scrollLeft, scrollTop } = ctx;
		return this.snapshot.rects.filter((r) => {
			if (r.slotId === this.draggedId) return false;
			const vy = r.offsetTop + containerRect.top - scrollTop;
			const vx = r.offsetLeft + containerRect.left - scrollLeft;
			return vy + r.height > containerRect.top && vy < containerRect.bottom && vx + r.width > containerRect.left && vx < containerRect.right;
		});
	}
	mountedSlots() {
		return this.snapshot.rects.map((r) => ({
			id: r.slotId,
			position: r.position
		}));
	}
};
/**
* Source for virtualized sortable lists. Geometry is read live from each
* mounted slot's bounding rect — that lets us work alongside any virtualizer
* (virtua, tanstack/virtual, …) without knowing where its scroll container
* lives, since the rect is already in viewport coordinates. Slots not mounted
* by the virtualizer simply don't contribute zones or translations.
*/
var VirtualSortableSource = class {
	containerId;
	draggedIndex;
	droppable;
	virtual;
	draggedId;
	constructor(containerId, draggedIndex, droppable, virtual, draggedId) {
		this.containerId = containerId;
		this.draggedIndex = draggedIndex;
		this.droppable = droppable;
		this.virtual = virtual;
		this.draggedId = draggedId;
	}
	visibleRects(ctx) {
		const { containerRect } = ctx;
		const slots = this.droppable.getSortedSlots();
		const itemCount = this.virtual.itemCount?.();
		const out = [];
		for (const slot of slots) {
			if (slot.draggable.id === this.draggedId) continue;
			const position = slot.position;
			if (itemCount !== void 0 && (position < 0 || position >= itemCount)) continue;
			if (!slot.element) continue;
			const r = slot.element.getBoundingClientRect();
			if (r.bottom <= containerRect.top || r.top >= containerRect.bottom || r.right <= containerRect.left || r.left >= containerRect.right) continue;
			out.push({
				slotId: slot.draggable.id,
				position,
				offsetLeft: r.left - containerRect.left,
				offsetTop: r.top - containerRect.top,
				width: r.width,
				height: r.height
			});
		}
		out.sort((a, b) => a.position - b.position);
		return out;
	}
	mountedSlots() {
		const out = [];
		for (const slot of this.droppable.getSortedSlots()) out.push({
			id: slot.draggable.id,
			position: slot.position
		});
		return out;
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/zones/geometries/axis-zone-geometry.js
/**
* Zone geometry for single-axis layouts (vertical / horizontal lists).
* Each item contributes two half-rect zones: one for "insert before me",
* one for "insert after me". Adjacent halves belong to neighbouring positions.
*/
var AxisZoneGeometry = class {
	axis;
	constructor(axis) {
		this.axis = axis;
	}
	buildZones(visibleRects, ctx) {
		if (visibleRects.length === 0) return [this.buildEmptyZone(ctx)];
		const zones = [];
		const layout = this.axis;
		const beforePos = (rect) => ctx.draggedIndex !== -1 && rect.position > ctx.draggedIndex ? rect.position - 1 : rect.position;
		visibleRects.forEach((rect, index) => {
			const viewport = this.toViewport(rect, ctx);
			const before = beforePos(rect);
			if (this.axis === "vertical") {
				const halfHeight = viewport.height / 2;
				if (index === 0) zones.push({
					containerId: ctx.containerId,
					position: before,
					layout,
					rect: {
						x: ctx.containerRect.left,
						y: ctx.containerRect.top,
						width: ctx.containerRect.width,
						height: Math.max(halfHeight, viewport.y - ctx.containerRect.top + halfHeight)
					}
				});
				const next = visibleRects[index + 1];
				const zoneY = viewport.y + halfHeight;
				let zoneHeight = halfHeight;
				if (next) {
					const nextViewport = this.toViewport(next, ctx);
					zoneHeight = halfHeight + (nextViewport.y - (viewport.y + viewport.height)) + nextViewport.height / 2;
				} else zoneHeight = Math.max(halfHeight, ctx.containerRect.bottom - zoneY);
				zones.push({
					containerId: ctx.containerId,
					position: before + 1,
					layout,
					rect: {
						x: ctx.containerRect.left,
						y: zoneY,
						width: ctx.containerRect.width,
						height: zoneHeight
					}
				});
			} else {
				const halfWidth = viewport.width / 2;
				if (index === 0) zones.push({
					containerId: ctx.containerId,
					position: before,
					layout,
					rect: {
						x: ctx.containerRect.left,
						y: ctx.containerRect.top,
						width: Math.max(halfWidth, viewport.x - ctx.containerRect.left + halfWidth),
						height: ctx.containerRect.height
					}
				});
				const next = visibleRects[index + 1];
				const zoneX = viewport.x + halfWidth;
				let zoneWidth = halfWidth;
				if (next) {
					const nextViewport = this.toViewport(next, ctx);
					zoneWidth = halfWidth + (nextViewport.x - (viewport.x + viewport.width)) + nextViewport.width / 2;
				} else zoneWidth = Math.max(halfWidth, ctx.containerRect.right - zoneX);
				zones.push({
					containerId: ctx.containerId,
					position: before + 1,
					layout,
					rect: {
						x: zoneX,
						y: ctx.containerRect.top,
						width: zoneWidth,
						height: ctx.containerRect.height
					}
				});
			}
		});
		return zones;
	}
	buildEmptyZone(ctx) {
		return {
			containerId: ctx.containerId,
			position: 0,
			layout: this.axis,
			rect: {
				x: ctx.containerRect.left,
				y: ctx.containerRect.top,
				width: ctx.containerRect.width,
				height: Math.max(ctx.containerRect.height, 20)
			}
		};
	}
	toViewport(rect, ctx) {
		return {
			x: rect.offsetLeft + ctx.containerRect.left - ctx.scrollLeft,
			y: rect.offsetTop + ctx.containerRect.top - ctx.scrollTop,
			width: rect.width,
			height: rect.height
		};
	}
};
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/zones/geometries/grid-zone-geometry.js
/**
* Zone geometry for 2D grid layouts.
*
* `flow: 'row'` (default): items fill left-to-right, wrapping to next row.
* `flow: 'column'`: items fill top-to-bottom, wrapping to next column.
*
* Items are grouped along the secondary (wrap) axis using the captured snapshot,
* then each item is split into two halves along the primary axis — one for
* "insert before me", one for "insert after me".
*/
var GridZoneGeometry = class {
	flow;
	constructor(flow = "row") {
		this.flow = flow;
	}
	buildZones(visibleRects, ctx) {
		if (visibleRects.length === 0) return [this.buildEmptyZone(ctx)];
		const ax = axisFor(this.flow);
		const groups = groupByTrack(visibleRects, ax);
		const zones = [];
		const beforePos = (rect) => ctx.draggedIndex !== -1 && rect.position > ctx.draggedIndex ? rect.position - 1 : rect.position;
		for (let gi = 0; gi < groups.length; gi++) {
			const group = groups[gi];
			const prevGroup = groups[gi - 1];
			const nextGroup = groups[gi + 1];
			const trackStart = Math.min(...group.map((r) => ax.secondaryOf(r)));
			const trackEnd = Math.max(...group.map((r) => ax.secondaryOf(r) + ax.secondarySizeOf(r)));
			const secStart = prevGroup ? (Math.max(...prevGroup.map((r) => ax.secondaryOf(r) + ax.secondarySizeOf(r))) + trackStart) / 2 : Math.min(0, trackStart);
			const secEnd = nextGroup ? (trackEnd + Math.min(...nextGroup.map((r) => ax.secondaryOf(r)))) / 2 : Math.max(ax.containerSecondaryLength(ctx) + ax.scrollSecondary(ctx), trackEnd);
			for (let ii = 0; ii < group.length; ii++) {
				const rect = group[ii];
				const prev = group[ii - 1];
				const next = group[ii + 1];
				const before = beforePos(rect);
				const primaryStart = ax.primaryOf(rect);
				const primarySize = ax.primarySizeOf(rect);
				const primaryMid = primaryStart + primarySize / 2;
				const beforeStart = prev ? (ax.primaryOf(prev) + ax.primarySizeOf(prev) + primaryStart) / 2 : Math.min(0, primaryStart);
				zones.push(ax.toZone(ctx, before, beforeStart, primaryMid, secStart, secEnd));
				const afterEnd = next ? (primaryStart + primarySize + ax.primaryOf(next)) / 2 : Math.max(ax.containerPrimaryLength(ctx) + ax.scrollPrimary(ctx), primaryStart + primarySize);
				zones.push(ax.toZone(ctx, before + 1, primaryMid, afterEnd, secStart, secEnd));
			}
		}
		return zones;
	}
	buildEmptyZone(ctx) {
		return {
			containerId: ctx.containerId,
			position: 0,
			layout: "grid",
			rect: {
				x: ctx.containerRect.left,
				y: ctx.containerRect.top,
				width: ctx.containerRect.width,
				height: Math.max(ctx.containerRect.height, 20)
			}
		};
	}
};
function axisFor(flow) {
	if (flow === "row") return {
		primaryOf: (r) => r.offsetLeft,
		secondaryOf: (r) => r.offsetTop,
		primarySizeOf: (r) => r.width,
		secondarySizeOf: (r) => r.height,
		containerPrimaryLength: (ctx) => ctx.containerRect.width,
		containerSecondaryLength: (ctx) => ctx.containerRect.height,
		scrollPrimary: (ctx) => ctx.scrollLeft,
		scrollSecondary: (ctx) => ctx.scrollTop,
		toZone: (ctx, position, pStart, pEnd, sStart, sEnd) => ({
			containerId: ctx.containerId,
			position,
			layout: "grid",
			rect: {
				x: pStart + ctx.containerRect.left - ctx.scrollLeft,
				y: sStart + ctx.containerRect.top - ctx.scrollTop,
				width: pEnd - pStart,
				height: sEnd - sStart
			}
		})
	};
	return {
		primaryOf: (r) => r.offsetTop,
		secondaryOf: (r) => r.offsetLeft,
		primarySizeOf: (r) => r.height,
		secondarySizeOf: (r) => r.width,
		containerPrimaryLength: (ctx) => ctx.containerRect.height,
		containerSecondaryLength: (ctx) => ctx.containerRect.width,
		scrollPrimary: (ctx) => ctx.scrollTop,
		scrollSecondary: (ctx) => ctx.scrollLeft,
		toZone: (ctx, position, pStart, pEnd, sStart, sEnd) => ({
			containerId: ctx.containerId,
			position,
			layout: "grid",
			rect: {
				x: sStart + ctx.containerRect.left - ctx.scrollLeft,
				y: pStart + ctx.containerRect.top - ctx.scrollTop,
				width: sEnd - sStart,
				height: pEnd - pStart
			}
		})
	};
}
/**
* Group rects into tracks along the secondary axis. A track is a set of rects
* whose secondary position overlaps (same row in flow=row, same column in flow=column).
*/
function groupByTrack(rects, ax) {
	if (rects.length === 0) return [];
	const groups = [];
	let current = [rects[0]];
	let trackStart = ax.secondaryOf(rects[0]);
	for (let i = 1; i < rects.length; i++) {
		const r = rects[i];
		if (Math.abs(ax.secondaryOf(r) - trackStart) < ax.secondarySizeOf(r) * .5) current.push(r);
		else {
			groups.push(current);
			current = [r];
			trackStart = ax.secondaryOf(r);
		}
	}
	groups.push(current);
	return groups;
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/zones/geometry-registry.js
var VERTICAL_GEOMETRY = new AxisZoneGeometry("vertical");
var HORIZONTAL_GEOMETRY = new AxisZoneGeometry("horizontal");
var GRID_ROW_GEOMETRY = new GridZoneGeometry("row");
var GRID_COLUMN_GEOMETRY = new GridZoneGeometry("column");
function pickGeometry(layout, flow = "row") {
	if (layout === "grid") return flow === "column" ? GRID_COLUMN_GEOMETRY : GRID_ROW_GEOMETRY;
	if (layout === "horizontal") return HORIZONTAL_GEOMETRY;
	return VERTICAL_GEOMETRY;
}
// node_modules/.pnpm/@horuse+svelte-dnd@1.1.0_svelte@5.60.2/node_modules/@horuse/svelte-dnd/dist/core/containers/strategies/sortable-container-strategy.js
/**
* Sortable container strategy — position-based drop zones with insert previews.
*
* Layout-agnostic. Reads all geometry from a LayoutSnapshot captured at drag start
* (transform-free), so reactive transforms during drag never feed back into
* zone or translation calculations. Direction-specific logic lives exclusively
* in ZoneGeometry implementations.
*/
var SortableContainerStrategy = class {
	mode = "sortable";
	layout;
	flow;
	behaviors;
	virtual;
	state;
	droppablesById;
	constructor(options = {}) {
		this.layout = options.layout ?? "vertical";
		this.flow = options.flow ?? "row";
		this.behaviors = options.behaviors ?? [];
		this.virtual = options.virtual;
	}
	bindContext(ctx) {
		this.state = ctx.state;
		this.droppablesById = ctx.droppablesById;
	}
	onSessionStart(droppable, session) {
		if (this.virtual && (this.layout === "vertical" || this.layout === "horizontal")) {
			const draggedIndex = droppable.id === session.originContainerId ? session.originPosition : -1;
			session.setSource(droppable.id, new VirtualSortableSource(droppable.id, draggedIndex, droppable, this.virtual, session.itemId));
			return;
		}
		const snapshot = captureLayoutSnapshot(droppable, session.itemId);
		session.setSource(droppable.id, new DomSortableSource(snapshot, session.itemId));
	}
	calculateDropZones(droppable, session) {
		const containerRect = droppable.element.getBoundingClientRect();
		const scrollLeft = droppable.element.scrollLeft;
		const scrollTop = droppable.element.scrollTop;
		const geometry = pickGeometry(this.layout, this.flow);
		const source = session?.getSource(droppable.id);
		const ctx = {
			containerId: droppable.id,
			containerRect,
			scrollLeft,
			scrollTop,
			draggedIndex: source?.draggedIndex ?? -1
		};
		if (!source) return [geometry.buildEmptyZone(ctx)];
		const visible = source.visibleRects(ctx);
		if (visible.length === 0) return [geometry.buildEmptyZone(ctx)];
		return geometry.buildZones(visible, ctx);
	}
	getTranslations(droppable, session) {
		const map = /* @__PURE__ */ new Map();
		const source = session.getSource(droppable.id);
		if (!source) return map;
		const containerId = droppable.id;
		const slotSize = session.slotSize;
		const layout = this.layout;
		if (layout === "grid") {
			if (!(source instanceof DomSortableSource)) return map;
			const snapshot = source.snapshot;
			return this.getGridTranslations(snapshot.rects, snapshot.draggedIndex, session.dropPreview, containerId, session);
		}
		const axis = layout === "vertical" ? "y" : "x";
		const step = !slotSize ? 0 : axis === "y" ? slotSize.height : slotSize.width;
		if (step === 0) return map;
		const applyShift = (slotId, delta) => {
			if (delta === 0) return;
			map.set(slotId, axis === "y" ? {
				x: 0,
				y: delta
			} : {
				x: delta,
				y: 0
			});
		};
		const D = source.draggedIndex;
		const preview = session.dropPreview;
		const mounted = source.mountedSlots();
		if (!preview) {
			if (containerId !== session.originContainerId || D === -1) return map;
			for (const s of mounted) if (s.position > D) applyShift(s.id, -step);
			return map;
		}
		if (preview.containerId === containerId) {
			const P = preview.position;
			if (D === -1) {
				for (const s of mounted) if (s.position >= P) applyShift(s.id, step);
			} else {
				const targetIdx = P <= D ? P : P + 1;
				if (targetIdx < D) {
					for (const s of mounted) if (s.position >= targetIdx && s.position < D) applyShift(s.id, step);
				} else if (targetIdx > D) {
					for (const s of mounted) if (s.position > D && s.position < targetIdx) applyShift(s.id, -step);
				}
			}
		} else if (containerId === session.originContainerId && D !== -1) {
			for (const s of mounted) if (s.position > D) applyShift(s.id, -step);
		}
		return map;
	}
	getGridTranslations(rects, D, preview, containerId, session) {
		const map = /* @__PURE__ */ new Map();
		const slotSize = session.slotSize;
		const extrapolateNext = (rect) => {
			if (!slotSize) return null;
			return {
				...rect,
				offsetLeft: rect.offsetLeft + slotSize.width,
				offsetTop: rect.offsetTop
			};
		};
		const shift = (rect, target) => {
			if (!target) return;
			const dx = target.offsetLeft - rect.offsetLeft;
			const dy = target.offsetTop - rect.offsetTop;
			if (dx === 0 && dy === 0) return;
			map.set(rect.slotId, {
				x: dx,
				y: dy
			});
		};
		if (!preview) {
			if (containerId !== session.originContainerId || D === -1) return map;
			for (let i = D + 1; i < rects.length; i++) shift(rects[i], rects[i - 1]);
			return map;
		}
		if (preview.containerId === containerId) {
			const P = preview.position;
			if (D === -1) for (let i = P; i < rects.length; i++) {
				const target = rects[i + 1] ?? extrapolateNext(rects[i]);
				shift(rects[i], target);
			}
			else {
				const targetIdx = P <= D ? P : P + 1;
				for (let i = 0; i < rects.length; i++) {
					if (i === D) continue;
					if (i < D && i >= targetIdx) shift(rects[i], rects[i + 1]);
					else if (i > D && i < targetIdx) shift(rects[i], rects[i - 1]);
				}
			}
		} else if (containerId === session.originContainerId && D !== -1) for (let i = D + 1; i < rects.length; i++) shift(rects[i], rects[i - 1]);
		return map;
	}
	getDropAnimation(session, targetZone) {
		return new GhostToTargetStep(this.state, targetZone, this.droppablesById);
	}
	getReturnAnimation(session) {
		return new GhostReturnStep(this.state, session.originContainerId, session.originPosition, this.droppablesById);
	}
};
/**
* Factory for `SortableContainerStrategy`. Pass options to configure layout
* and (for grid) flow axis.
*
* @example
* ```svelte
* <DndDroppable strategy={sortable({ layout: 'grid', flow: 'row' })} />
* ```
*/
function sortable(options) {
	return new SortableContainerStrategy(options);
}
// src/lib/components/editor/history.ts
var DEFAULT_CAPACITY = 100;
var COALESCING_MS = 1e3;
function cloneBlocks(blocks) {
	K.array(blocks, "History blocks must be an array");
	return JSON.parse(JSON.stringify(blocks));
}
function createHistory(capacity = DEFAULT_CAPACITY) {
	K.integer(capacity, "History capacity must be an integer");
	K.greaterOrEqual(capacity, 1, "History capacity must be at least 1");
	const undoStack = [];
	const redoStack = [];
	return {
		record(blocks, label) {
			K.array(blocks, "Recorded blocks must be an array");
			K.notEmpty(label, "History entry label must not be empty");
			redoStack.length = 0;
			const last = undoStack.at(-1);
			if (last && last.label === label && Date.now() - last.recordedAt <= COALESCING_MS) return;
			undoStack.push({
				label,
				blocks: cloneBlocks(blocks),
				recordedAt: Date.now()
			});
			while (undoStack.length > capacity) undoStack.shift();
		},
		undo(current) {
			const entry = undoStack.pop();
			if (!entry) return null;
			redoStack.push({
				label: entry.label,
				blocks: cloneBlocks(current),
				recordedAt: Date.now()
			});
			return cloneBlocks(entry.blocks);
		},
		redo(current) {
			const entry = redoStack.pop();
			if (!entry) return null;
			undoStack.push({
				label: entry.label,
				blocks: cloneBlocks(current),
				recordedAt: Date.now()
			});
			return cloneBlocks(entry.blocks);
		},
		canUndo() {
			return undoStack.length > 0;
		},
		canRedo() {
			return redoStack.length > 0;
		},
		reset() {
			undoStack.length = 0;
			redoStack.length = 0;
		}
	};
}
// src/lib/components/editor/review-scope.ts
function selectedReviewBlocks(blocks, selectedBlockIds) {
	return blocks.filter((block) => selectedBlockIds.includes(block.id));
}
function hasNonEmptyReviewText(blocks, selectedBlockIds) {
	return selectedReviewBlocks(blocks, selectedBlockIds).some((block) => {
		if (block.type === "divider" || block.type === "image") return false;
		if (block.type === "table") {
			const rowHasText = (row) => row.some((cell) => segmentText(cell).trim().length > 0);
			return rowHasText(block.header) || block.rows.some(rowHasText);
		}
		if (block.type === "list" || block.type === "ordered-list") return block.items.some((item) => segmentText(item).trim().length > 0);
		if (block.type === "task-list") return block.items.some((item) => segmentText(item.text).trim().length > 0);
		if (block.type === "code") return block.text.trim().length > 0;
		if (block.type === "paragraph" || block.type === "heading" || block.type === "quote") return segmentText(block.segments).trim().length > 0;
		return false;
	});
}
// src/lib/components/editor/inline-marks.ts
function blockSourceText(block) {
	K.notNil(block, "Block must be provided");
	K.string(block.type, "Block type must be a string");
	switch (block.type) {
		case "paragraph":
		case "quote":
		case "heading": return serializeSegments(block.segments);
		case "list":
		case "ordered-list": return block.items.map((item) => serializeSegments(item)).join("\n");
		case "task-list": return block.items.map((item) => serializeSegments(item.text)).join("\n");
		case "code": return block.text;
		case "table":
		case "image":
		case "divider": return "";
		default: throw new Error(`Unhandled block type: ${JSON.stringify(block)}`);
	}
}
// src/routes/posts/[postId=integer]/+page.svelte
function renderedInline($$renderer, segment) {
	if (segment.link && isSafeLinkUrl(segment.link)) {
		$$renderer.push(`<!--[0--><a${attr("href", segment.link)} class="text-accent underline">`);
		renderedMark($$renderer, segment);
		$$renderer.push(`<!----></a>`);
	} else {
		$$renderer.push("<!--[-1-->");
		renderedMark($$renderer, segment);
	}
	$$renderer.push(`<!--]-->`);
}
function renderedMark($$renderer, segment) {
	if (segment.code) $$renderer.push(`<!--[0--><code class="rounded bg-surface px-1 font-mono text-[0.9em]">${escape_html(segment.text)}</code>`);
	else if (segment.bold) {
		$$renderer.push(`<!--[1--><strong>`);
		renderedItalic($$renderer, segment);
		$$renderer.push(`<!----></strong>`);
	} else {
		$$renderer.push("<!--[-1-->");
		renderedItalic($$renderer, segment);
	}
	$$renderer.push(`<!--]-->`);
}
function renderedItalic($$renderer, segment) {
	if (segment.italic) {
		$$renderer.push(`<!--[0--><em>`);
		renderedStrike($$renderer, segment);
		$$renderer.push(`<!----></em>`);
	} else {
		$$renderer.push("<!--[-1-->");
		renderedStrike($$renderer, segment);
	}
	$$renderer.push(`<!--]-->`);
}
function renderedStrike($$renderer, segment) {
	if (segment.strike) $$renderer.push(`<!--[0--><s>${escape_html(segment.text)}</s>`);
	else $$renderer.push(`<!--[-1-->${escape_html(segment.text)}`);
	$$renderer.push(`<!--]-->`);
}
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const insertCommands = [
			{
				type: "paragraph",
				label: "Paragraph"
			},
			{
				type: "heading",
				label: "Heading"
			},
			{
				type: "quote",
				label: "Quote"
			},
			{
				type: "list",
				label: "Unordered list"
			},
			{
				type: "ordered-list",
				label: "Ordered list"
			},
			{
				type: "task-list",
				label: "Task list"
			},
			{
				type: "code",
				label: "Code"
			},
			{
				type: "table",
				label: "Table"
			},
			{
				type: "image",
				label: "Image"
			},
			{
				type: "divider",
				label: "Divider"
			}
		];
		let { data } = $$props;
		let notesByBlock = run(() => Object.fromEntries(data.notes.map((note) => [note.blockId, note])));
		let orphanNotes = derived(() => Object.values(notesByBlock).filter((note) => !blocks.some((block) => block.id === note.blockId)));
		let noteModalBlockId = null;
		derived(() => blocks.find((block) => block.id === noteModalBlockId) ?? null);
		derived(() => false);
		const initialMetadata = run(() => ({
			title: data.post.title,
			status: data.post.status,
			date: data.post.created_at.slice(0, 10)
		}));
		let pageTitle = initialMetadata.title;
		let pageStatus = initialMetadata.status;
		let pageDate = initialMetadata.date;
		let metadataMessage = "";
		let metadataBusy = false;
		const initialAiSettings = run(() => ({
			override: data.aiSettings.override,
			routeId: data.aiSettings.routeId ?? data.globalAiSettings.routeId ?? "",
			model: data.aiSettings.override ? data.aiSettings.model : data.globalAiSettings.model,
			thinking: data.aiSettings.override ? data.aiSettings.thinking : data.globalAiSettings.thinking,
			mode: data.aiSettings.override ? data.aiSettings.mode : data.globalAiSettings.mode,
			toneOverride: data.aiSettings.toneOverride,
			tone: data.aiSettings.toneOverride ? data.aiSettings.tone : data.globalAiSettings.tone,
			guidelines: data.aiSettings.toneOverride ? data.aiSettings.guidelines : data.globalAiSettings.guidelines
		}));
		let aiOverride = initialAiSettings.override;
		let aiRouteId = initialAiSettings.routeId;
		let aiModel = initialAiSettings.model;
		let aiThinking = initialAiSettings.thinking;
		let aiMode = initialAiSettings.mode;
		let toneOverride = initialAiSettings.toneOverride;
		let tone = initialAiSettings.tone;
		initialAiSettings.guidelines;
		initialAiSettings.toneOverride;
		initialAiSettings.tone;
		initialAiSettings.guidelines;
		let aiSettingsStatus = "";
		let savingAiSettings = false;
		let inspectorVerification = void 0;
		const initial = run(() => ({
			postId: data.post.id,
			version: data.postDocument.version,
			blocks: data.postDocument.document.blocks.map((block) => ({ ...block }))
		}));
		class CapturingPointerSensor extends PointerSensor {
			activate(event, element, callbacks) {
				const activation = super.activate(event, element, callbacks);
				if (activation && event instanceof PointerEvent && event.pointerType === "mouse") element.setPointerCapture(event.pointerId);
				return activation;
			}
		}
		const keyNavigationDirections = {
			ArrowUp: "up",
			ArrowDown: "down",
			ArrowLeft: "left",
			ArrowRight: "right",
			Home: "home",
			End: "end"
		};
		class ImmediateKeyboardSensor {
			controller = null;
			activate(event, element, callbacks) {
				if (!(event instanceof KeyboardEvent)) return null;
				if (event.key !== "Enter" && event.key !== " ") return null;
				if (event.target && event.target !== element) return null;
				event.preventDefault();
				event.stopPropagation();
				const rect = element.getBoundingClientRect();
				const offset = {
					x: rect.width / 2,
					y: rect.height / 2
				};
				const initialTransform = {
					x: rect.left,
					y: rect.top
				};
				const activatingEvent = event;
				const onWindowKeyDown = (keyboardEvent) => {
					if (keyboardEvent === activatingEvent) return;
					if (keyboardEvent.key === "Escape") {
						keyboardEvent.preventDefault();
						cleanup();
						callbacks.onCancel();
						return;
					}
					if (keyboardEvent.key === "Enter" || keyboardEvent.key === " ") {
						keyboardEvent.preventDefault();
						cleanup();
						callbacks.onEnd();
						return;
					}
					const direction = keyNavigationDirections[keyboardEvent.key];
					if (direction) {
						keyboardEvent.preventDefault();
						callbacks.onNavigate?.(direction);
					}
				};
				window.addEventListener("keydown", onWindowKeyDown);
				if (this.controller) this.controller.pointerlessDrag = true;
				callbacks.onStart(initialTransform);
				const cleanup = () => {
					window.removeEventListener("keydown", onWindowKeyDown);
					if (this.controller) this.controller.pointerlessDrag = false;
				};
				return {
					initialTransform,
					offset,
					destroy: cleanup
				};
			}
		}
		class KeyboardAwareDndController extends DndController {
			pointerlessDrag = false;
			recomputeDropPreview() {
				if (this.pointerlessDrag) return;
				super.recomputeDropPreview();
			}
		}
		const keyboardSensor = new ImmediateKeyboardSensor();
		const dndController = new KeyboardAwareDndController({ sensors: [new CapturingPointerSensor(), keyboardSensor] });
		keyboardSensor.controller = dndController;
		dndController.onDrop(({ item, target }) => {
			if (target.id !== "blocks") return;
			const fromIndex = blocks.findIndex((block) => block.id === item.id);
			if (fromIndex === -1) return;
			const updated = [...blocks];
			const [moved] = updated.splice(fromIndex, 1);
			if (!moved) return;
			const insertAt = Math.max(0, Math.min(target.position, updated.length));
			updated.splice(insertAt, 0, moved);
			if (blocksEqual(blocks, updated)) return;
			recordHistory("reorder");
			blocks = updated;
			persistBlocksNow();
		});
		let blocks = initial.blocks.map((block) => ({ ...block }));
		let savedBlocks = initial.blocks.map((block) => ({ ...block }));
		let version = initial.version;
		let status = "Saved";
		let editorReady = false;
		let saveTimer;
		let saveInFlight = false;
		let saveQueued = false;
		let openActionsBlockId = null;
		let editingBlockId = null;
		const history = createHistory();
		let historyVersion = 0;
		derived(() => {
			return history.canUndo();
		});
		derived(() => {
			return history.canRedo();
		});
		function recordHistory(label) {
			history.record(blocks, label);
			historyVersion += 1;
		}
		let linkUrlDraft = "";
		derived(() => false);
		derived(() => editorReady);
		let insertMenuOpen = false;
		let slashMenuBlockId = null;
		let slashActiveIndex = 0;
		let pendingDeleteBlockId = null;
		let overviewTab = "insert";
		let editorOptionsOpen = false;
		let clipboardStatus = "";
		function blockText(block) {
			return blockPlainText(block);
		}
		let selectedBlockIds = [];
		let flaggedBlockIds = [];
		let acceptingProposal = false;
		function cloneBlocks(source) {
			return source.map((block) => ({ ...block }));
		}
		function blocksEqual(a, b) {
			if (a.length !== b.length) return false;
			for (let index = 0; index < a.length; index += 1) {
				const left = a[index];
				const right = b[index];
				if (!right || JSON.stringify(left) !== JSON.stringify(right)) return false;
			}
			return true;
		}
		function currentDocument() {
			return {
				version: 5,
				blocks: cloneBlocks(blocks)
			};
		}
		derived(() => !blocksEqual(blocks, savedBlocks));
		derived(() => hasNonEmptyReviewText(blocks, selectedBlockIds));
		const canGenerateProposal = derived(() => editorReady);
		derived(() => false);
		derived(() => editorReady);
		async function saveNow() {
			if (saveInFlight) {
				saveQueued = true;
				return;
			}
			if (blocksEqual(blocks, savedBlocks)) {
				status = "Saved";
				return;
			}
			saveInFlight = true;
			saveQueued = false;
			status = "Saving…";
			const documentToSave = currentDocument();
			try {
				const response = await fetch(`/posts/${initial.postId}`, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({
						version,
						document: documentToSave
					})
				});
				if (!response.ok) {
					saveQueued = false;
					status = "Save failed";
					return;
				}
				const result = await response.json();
				version = result.version;
				savedBlocks = cloneBlocks(result.document.blocks);
				if (blocksEqual(blocks, savedBlocks)) status = "Saved";
				else {
					status = "Unsaved changes";
					saveQueued = true;
				}
			} catch {
				saveQueued = false;
				status = "Save failed";
			} finally {
				saveInFlight = false;
				if (saveQueued && !blocksEqual(blocks, savedBlocks)) {
					saveQueued = false;
					saveNow();
				} else if (blocksEqual(blocks, savedBlocks) && status !== "Save failed") {
					saveQueued = false;
					status = "Saved";
				}
			}
		}
		function scheduleSave() {
			clearTimeout(saveTimer);
			if (blocksEqual(blocks, savedBlocks) && !saveInFlight) {
				status = "Saved";
				return;
			}
			status = "Unsaved changes";
			if (saveInFlight) {
				saveQueued = true;
				return;
			}
			saveTimer = setTimeout(() => {
				saveNow();
			}, 400);
		}
		function segmentStyle(segment) {
			return segmentStyleParts(segment).join("; ");
		}
		function headingClass(level) {
			switch (level) {
				case 1: return "text-4xl font-semibold tracking-tight";
				case 2: return "text-3xl font-semibold tracking-tight";
				case 3: return "text-2xl font-semibold tracking-tight";
				case 4: return "text-xl font-semibold";
				case 5: return "text-lg font-semibold";
				case 6: return "text-base font-semibold";
				default: throw new Error(`Heading level must be between 1 and 6, got ${level}`);
			}
		}
		function persistBlocksNow() {
			clearTimeout(saveTimer);
			if (blocksEqual(blocks, savedBlocks) && !saveInFlight) {
				status = "Saved";
				return;
			}
			status = "Unsaved changes";
			if (saveInFlight) {
				saveQueued = true;
				return;
			}
			saveNow();
		}
		function blockPreviewText(block) {
			const text = blockText(block).trim();
			if (text.length > 0) return text;
			return block.type === "heading" ? "Heading" : `Empty ${block.type}`;
		}
		function handleBlockTypeChange(index, event) {
			const target = event.currentTarget;
			if (target instanceof HTMLSelectElement) {
				const block = blocks[index];
				K.notNil(block, "edited block must exist");
				flaggedBlockIds = flaggedBlockIds.filter((id) => id !== block.id);
				target.value;
			}
		}
		function renderedSegments($$renderer, segments) {
			$$renderer.push(`<!--[-->`);
			const each_array = ensure_array_like(segments);
			for (let segmentIndex = 0, $$length = each_array.length; segmentIndex < $$length; segmentIndex++) {
				let segment = each_array[segmentIndex];
				if (segment.color && isSafeCssColor(segment.color) || segment.background && isSafeCssColor(segment.background)) {
					$$renderer.push(`<!--[0--><span${attr_style(segmentStyle(segment))}>`);
					renderedInline($$renderer, segment);
					$$renderer.push(`<!----></span>`);
				} else {
					$$renderer.push("<!--[-1-->");
					renderedInline($$renderer, segment);
				}
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]-->`);
		}
		function dragGhost($$renderer, { data }) {
			const block = data?.block;
			const index = typeof data?.index === "number" ? data.index : 0;
			$$renderer.push(`<div class="drag-ghost svelte-zzysph" aria-hidden="true"><div class="drag-ghost-header svelte-zzysph"><span class="drag-ghost-badge svelte-zzysph">${escape_html(block?.type === "heading" ? "Heading" : "Paragraph")}</span> <span class="drag-ghost-label">Block ${escape_html(index + 1)}</span></div> <p class="drag-ghost-text svelte-zzysph">${escape_html(block ? blockPreviewText(block) : "")}</p></div>`);
		}
		head("zzysph", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>${escape_html(data.post.title)}</title>`);
			});
		});
		$$renderer.push(`<section class="editor-workspace mx-auto flex w-full flex-1 flex-col px-4 py-4 text-text sm:px-6"><header class="editor-toolbar" aria-label="Editor toolbar"><div class="editor-toolbar-leading"><a class="editor-icon-button editor-back" href="/posts" aria-label="Back to articles" title="Back to articles">←</a> <button class="editor-icon-button" type="button" aria-label="Insert paragraph" title="Insert paragraph"${attr("disabled", true, true)}>＋</button> <button class="editor-icon-button" type="button" aria-label="Undo" title="Undo (Ctrl/Cmd+Z)"${attr("disabled", true, true)}>↩</button> <button class="editor-icon-button" type="button" aria-label="Redo" title="Redo (Ctrl/Cmd+Shift+Z)"${attr("disabled", true, true)}>↪</button> <button class="editor-icon-button overview-toggle" type="button" aria-label="Document Overview"${attr("aria-expanded", false)}>☷</button></div> <div class="editor-toolbar-title"><strong>${escape_html(data.post.title)}</strong><span>${escape_html("Preparing editor…")} · ${escape_html(data.post.status)}</span></div> <div class="editor-toolbar-actions"><button class="editor-copy" type="button">Copy Markdown</button> <button class="editor-copy editor-copy-primary" type="button">Copy rendered</button> <button class="editor-copy" type="button"${attr("aria-expanded", false)}>Settings</button> <div class="editor-options-anchor"><button class="editor-icon-button" type="button" aria-label="Options"${attr("aria-expanded", editorOptionsOpen)}>⋮</button> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div> <p class="sr-only" role="status" aria-live="polite">${escape_html(clipboardStatus)}</p></header> <div class="editor-mobile-panels"><button class="editor-copy" type="button"${attr("aria-expanded", false)}>Document Overview</button> <button class="editor-copy" type="button"${attr("aria-expanded", false)}>Inspector</button></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="grid min-h-0 flex-1 gap-4 min-[1360px]:grid-cols-[16rem_minmax(32rem,1fr)_20rem]"><aside${attr_class(clsx(["z-40 flex flex-col gap-4 rounded-xl border border-border bg-background p-4", "hidden min-[1360px]:flex min-[1360px]:sticky min-[1360px]:top-[5.125rem] min-[1360px]:max-h-[calc(100dvh-6.375rem)] min-[1360px]:overflow-y-auto"]))} aria-label="Document Overview"><h2 class="font-semibold">Document Overview</h2> <div class="grid grid-cols-3 gap-1" role="tablist" aria-label="Document overview"><!--[-->`);
		const each_array_1 = ensure_array_like([
			{
				id: "insert",
				label: "Insert"
			},
			{
				id: "list",
				label: "List view"
			},
			{
				id: "outline",
				label: "Outline"
			}
		]);
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let tab = each_array_1[$$index_1];
			$$renderer.push(`<button role="tab"${attr("aria-selected", overviewTab === tab.id)} class="rounded-md px-2 py-2 text-xs aria-selected:bg-surface aria-selected:font-semibold">${escape_html(tab.label)}</button>`);
		}
		$$renderer.push(`<!--]--></div> `);
		{
			$$renderer.push(`<!--[0--><p class="text-sm text-text-muted">Insert a plain-text block.</p> <!--[-->`);
			const each_array_2 = ensure_array_like([
				"paragraph",
				"heading",
				"quote",
				"list",
				"ordered-list",
				"task-list",
				"code",
				"divider"
			]);
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let insertType = each_array_2[$$index_2];
				$$renderer.push(`<button class="rounded-lg border border-border px-3 py-2 text-left text-sm hover:bg-surface"${attr("disabled", true, true)}>＋ ${escape_html(insertType)}</button>`);
			}
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></aside> <main class="editor-paper min-w-0"><div class="editor-document-heading"><p class="editor-kicker">${escape_html(data.post.status)} article</p> <h1>${escape_html(data.post.title)}</h1> <p class="editor-meta">${escape_html(data.post.status)} · Post #${escape_html(data.post.id)} · ${escape_html(blocks.length)} blocks</p></div> <div class="editor-document-divider"></div> `);
		if (selectedBlockIds.length > 0) $$renderer.push(`<!--[0--><div role="toolbar" aria-label="Selected block actions" class="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-background p-2"><span class="px-2 text-xs text-text-muted">${escape_html(selectedBlockIds.length)} selected</span> <button type="button" class="min-h-9 rounded-md border border-border px-3 text-sm text-text hover:bg-surface"${attr("aria-pressed", selectedBlockIds.every((id) => flaggedBlockIds.includes(id)))}>${escape_html(selectedBlockIds.every((id) => flaggedBlockIds.includes(id)) ? "Clear flags" : "Flag")}</button> <button type="button" class="min-h-9 rounded-md border border-border px-3 text-sm text-text hover:bg-surface disabled:opacity-50"${attr("disabled", !canGenerateProposal(), true)}>Ask AI on selection</button></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="editor-document-body"><div class="flex items-center justify-between gap-4"><p class="text-sm font-medium text-text">Body</p> <p class="text-sm text-text-muted" aria-live="polite">${escape_html("Preparing editor…")}</p></div> <fieldset class="m-0 min-w-0 border-0 p-0"${attr("disabled", true, true)}${attr("aria-busy", true)}>`);
		DndProvider($$renderer, {
			controller: dndController,
			ghost: dragGhost,
			children: ($$renderer) => {
				DndDroppable($$renderer, {
					id: "blocks",
					strategy: sortable(),
					class: "blocks-droppable",
					children: ($$renderer) => {
						$$renderer.push(`<div class="mt-8 flex flex-col gap-6"><!--[-->`);
						const each_array_6 = ensure_array_like(blocks);
						for (let index = 0, $$length = each_array_6.length; index < $$length; index++) {
							let block = each_array_6[index];
							$$renderer.push(`<div class="block-shell relative svelte-zzysph"><button type="button" class="absolute -left-12 top-1 z-10 inline-flex min-h-8 min-w-8 items-center justify-center rounded-full border border-border bg-background text-sm text-text-muted transition-colors hover:border-border-hover hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"${attr("aria-label", notesByBlock[block.id] ? `Edit note on block ${index + 1}` : `Add note to block ${index + 1}`)} aria-haspopup="dialog"><svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-5.5A7.5 7.5 0 1 1 20 11.5Z"></path></svg> `);
							if (notesByBlock[block.id]) $$renderer.push(`<!--[0--><span class="absolute right-0 top-0 h-2 w-2 rounded-full bg-accent"></span> <span class="sr-only">Note attached</span>`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></button> <button type="button" class="absolute -left-12 top-12 z-10 inline-flex min-h-8 min-w-8 items-center justify-center rounded-full border border-border bg-background text-base text-text-muted transition-colors hover:border-border-hover hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"${attr("aria-label", `Add paragraph below block ${index + 1}`)}>+</button> `);
							DndDraggable($$renderer, {
								id: block.id,
								position: index,
								data: {
									block,
									index
								},
								class: "block-drag-overlay",
								children: ($$renderer) => {
									$$renderer.push(`<span class="sr-only">${escape_html(`Drag block ${index + 1} to reorder`)}</span> <span class="drag-handle svelte-zzysph" data-dnd-handle="" aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" focusable="false"><circle cx="5" cy="3" r="1.25"></circle><circle cx="11" cy="3" r="1.25"></circle><circle cx="5" cy="8" r="1.25"></circle><circle cx="11" cy="8" r="1.25"></circle><circle cx="5" cy="13" r="1.25"></circle><circle cx="11" cy="13" r="1.25"></circle></svg></span>`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----> <div${attr_class(clsx([
								"block-content flex flex-col gap-3",
								{ "block-content--heading": block.type === "heading" },
								{ "text-2xl font-semibold tracking-tight": block.type === "heading" && block.level <= 2 },
								{ "block-content--drag-source": dndController.draggedItem === block.id },
								{ "border border-accent bg-surface/70 p-2": flaggedBlockIds.includes(block.id) }
							]), "svelte-zzysph")}><div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div class="flex flex-col gap-2 sm:flex-row sm:items-center"><label class="inline-flex items-center gap-2 text-sm text-text"><input type="checkbox"${attr("aria-label", `Select block ${index + 1} for AI rewrite`)}${attr("checked", selectedBlockIds.includes(block.id), true)}${attr("disabled", true, true)}/> <span class="sr-only">Select block ${escape_html(index + 1)} for AI rewrite</span></label> <button type="button" class="rounded-md border border-border px-2 py-1 text-xs text-text-muted hover:border-border-hover disabled:opacity-50"${attr("aria-pressed", flaggedBlockIds.includes(block.id))}${attr("disabled", !selectedBlockIds.includes(block.id) || acceptingProposal, true)}>${escape_html(flaggedBlockIds.includes(block.id) ? "Unflag block" : "Flag block")}</button> <label${attr("for", `block-${block.id}-type`)} class="sr-only">${escape_html(`Block ${index + 1} type`)}</label> `);
							$$renderer.select({
								id: `block-${block.id}-type`,
								name: `block-${block.id}-type`,
								class: "editor-block-type rounded-lg border border-border bg-background px-2 py-1 text-xs text-text outline-none transition-colors focus:border-border-hover sm:w-auto",
								value: block.type,
								onchange: (event) => handleBlockTypeChange(index, event)
							}, ($$renderer) => {
								$$renderer.option({ value: "paragraph" }, ($$renderer) => {
									$$renderer.push(`Paragraph`);
								});
								$$renderer.option({ value: "heading" }, ($$renderer) => {
									$$renderer.push(`Heading`);
								});
								$$renderer.option({ value: "quote" }, ($$renderer) => {
									$$renderer.push(`Quote`);
								});
								$$renderer.option({ value: "list" }, ($$renderer) => {
									$$renderer.push(`Unordered list`);
								});
								$$renderer.option({ value: "ordered-list" }, ($$renderer) => {
									$$renderer.push(`Ordered list`);
								});
								$$renderer.option({ value: "task-list" }, ($$renderer) => {
									$$renderer.push(`Task list`);
								});
								$$renderer.option({ value: "code" }, ($$renderer) => {
									$$renderer.push(`Code`);
								});
								$$renderer.option({ value: "divider" }, ($$renderer) => {
									$$renderer.push(`Divider`);
								});
							});
							$$renderer.push(`</div> <div class="relative self-start"><button type="button" class="editor-block-actions inline-flex items-center rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface" aria-haspopup="menu"${attr("aria-expanded", openActionsBlockId === block.id)}${attr("aria-controls", openActionsBlockId === block.id ? `block-${block.id}-actions-menu` : void 0)}>${escape_html(`Block ${index + 1} actions`)}</button> `);
							if (openActionsBlockId === block.id) $$renderer.push(`<!--[0--><div${attr("id", `block-${block.id}-actions-menu`)} role="menu"${attr("aria-label", `Block ${index + 1} actions`)} class="absolute right-0 z-10 mt-2 min-w-40 rounded-lg border border-border bg-background p-1 shadow-sm"><button type="button" role="menuitem" class="flex w-full items-center rounded-md px-3 py-2 text-left text-sm text-text transition-colors hover:bg-surface">Insert below</button> <button type="button" role="menuitem" class="flex w-full items-center rounded-md px-3 py-2 text-left text-sm text-text transition-colors hover:bg-surface"${attr("disabled", index === 0, true)}>Move up</button> <button type="button" role="menuitem" class="flex w-full items-center rounded-md px-3 py-2 text-left text-sm text-text transition-colors hover:bg-surface"${attr("disabled", index === blocks.length - 1, true)}>Move down</button> <button type="button" role="menuitem" class="flex w-full items-center rounded-md px-3 py-2 text-left text-sm text-error transition-colors hover:bg-surface">Delete block</button></div>`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></div></div> `);
							if (notesByBlock[block.id]) $$renderer.push(`<!--[0--><button type="button" class="w-fit max-w-full rounded-lg border-l-4 border-accent bg-surface px-3 py-1.5 text-left text-sm text-text transition-colors hover:bg-surface/70 focus-visible:outline-2 focus-visible:outline-accent"${attr("aria-label", `Edit note on block ${index + 1}`)} aria-haspopup="dialog"><span class="font-medium">Note:</span> <span class="text-text-muted">${escape_html(notesByBlock[block.id].text)}</span></button>`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> `);
							if (block.type === "heading") {
								$$renderer.push(`<!--[0--><label class="text-sm">Heading level `);
								$$renderer.select({
									value: block.level,
									onchange: (event) => {
										const target = event.currentTarget;
										const level = Number(target.value);
										if (level >= 1 && level <= 6) {
											recordHistory(`heading-level:${block.id}`);
											blocks = blocks.map((entry) => entry.id === block.id && entry.type === "heading" ? {
												...entry,
												level
											} : entry);
										}
										scheduleSave();
									}
								}, ($$renderer) => {
									$$renderer.push(`<!--[-->`);
									const each_array_7 = ensure_array_like([
										1,
										2,
										3,
										4,
										5,
										6
									]);
									for (let $$index_6 = 0, $$length = each_array_7.length; $$index_6 < $$length; $$index_6++) {
										let level = each_array_7[$$index_6];
										$$renderer.option({ value: level }, ($$renderer) => {
											$$renderer.push(`H${escape_html(level)}`);
										});
									}
									$$renderer.push(`<!--]-->`);
								});
								$$renderer.push(`</label>`);
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> `);
							if (block.type === "task-list" && editingBlockId !== block.id) {
								$$renderer.push(`<!--[0--><div role="button" tabindex="0"${attr("aria-label", `Edit block ${index + 1} content`)} class="paper-block cursor-text rounded-md px-2 py-1 outline-none focus-visible:outline-2 focus-visible:outline-accent"><ul class="flex flex-col gap-1 leading-7"><!--[-->`);
								const each_array_8 = ensure_array_like(block.items);
								for (let taskIndex = 0, $$length = each_array_8.length; taskIndex < $$length; taskIndex++) {
									let item = each_array_8[taskIndex];
									$$renderer.push(`<li class="flex items-center gap-2"><input type="checkbox"${attr("checked", item.checked, true)}${attr("aria-label", `Task ${taskIndex + 1} complete`)}/><span${attr_class(clsx(item.checked ? "text-text-muted line-through" : ""))}>`);
									renderedSegments($$renderer, item.text);
									$$renderer.push(`<!----></span></li>`);
								}
								$$renderer.push(`<!--]--></ul></div>`);
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> `);
							if (block.type === "table") {
								$$renderer.push(`<!--[0--><div class="overflow-x-auto rounded-lg border border-border"><table class="w-full border-collapse text-sm"><thead><tr><!--[-->`);
								const each_array_9 = ensure_array_like(block.header);
								for (let cellIndex = 0, $$length = each_array_9.length; cellIndex < $$length; cellIndex++) {
									let cell = each_array_9[cellIndex];
									$$renderer.push(`<th class="border-b border-border bg-surface p-2 text-left font-semibold"><input type="text" class="w-full bg-transparent outline-none"${attr("aria-label", `Table header cell ${cellIndex + 1}`)}${attr("value", serializeSegments(cell))}/></th>`);
								}
								$$renderer.push(`<!--]--></tr></thead><tbody><!--[-->`);
								const each_array_10 = ensure_array_like(block.rows);
								for (let rowIndex = 0, $$length = each_array_10.length; rowIndex < $$length; rowIndex++) {
									let row = each_array_10[rowIndex];
									$$renderer.push(`<tr><!--[-->`);
									const each_array_11 = ensure_array_like(row);
									for (let cellIndex = 0, $$length = each_array_11.length; cellIndex < $$length; cellIndex++) {
										let cell = each_array_11[cellIndex];
										$$renderer.push(`<td class="border-b border-border p-2"><input type="text" class="w-full bg-transparent outline-none"${attr("aria-label", `Table row ${rowIndex + 1} cell ${cellIndex + 1}`)}${attr("value", serializeSegments(cell))}/></td>`);
									}
									$$renderer.push(`<!--]--><td class="border-b border-border p-2"><button type="button" class="text-xs text-error"${attr("disabled", block.rows.length <= 1, true)}>Remove row</button></td></tr>`);
								}
								$$renderer.push(`<!--]--></tbody></table></div> <button type="button" class="mt-2 inline-flex min-h-10 items-center rounded-lg border border-border px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface">Add row</button>`);
							} else if (block.type === "image" && editingBlockId !== block.id) $$renderer.push(`<!--[1--><div role="button" tabindex="0"${attr("aria-label", `Edit block ${index + 1} content`)} class="paper-block cursor-text rounded-lg border border-dashed border-border bg-surface/50 p-4 text-sm outline-none focus-visible:outline-2 focus-visible:outline-accent"><p class="font-medium">${escape_html(block.alt || "Image")}</p> <p class="text-text-muted">${escape_html(block.url || "No URL set")}</p></div>`);
							else if (block.type === "image") $$renderer.push(`<!--[2--><div class="flex flex-col gap-2"><label class="grid gap-1 text-xs text-text-muted">Alt text<input type="text" class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"${attr("value", block.alt)}/></label> <label class="grid gap-1 text-xs text-text-muted">Image URL<input type="url" class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"${attr("value", block.url)}/></label> <button type="button" class="inline-flex min-h-10 items-center justify-center rounded-lg border border-border px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface">Done</button></div>`);
							else if (block.type === "divider") $$renderer.push(`<!--[3--><hr class="border-border"/>`);
							else if (editingBlockId !== block.id) {
								$$renderer.push(`<!--[4--><div role="button" tabindex="0"${attr("aria-label", `Edit block ${index + 1} content`)} class="paper-block cursor-text rounded-md px-2 py-1 outline-none focus-visible:outline-2 focus-visible:outline-accent">`);
								if (block.type === "heading") {
									$$renderer.push("<!--[0-->");
									element($$renderer, `h${block.level}`, () => {
										$$renderer.push(`${attr_class(clsx(headingClass(block.level)), "svelte-zzysph")}`);
									}, () => {
										if (blockPlainText(block).trim() === "") $$renderer.push(`<!--[0--><span class="text-text-muted italic">Click to write…</span>`);
										else {
											$$renderer.push("<!--[-1-->");
											renderedSegments($$renderer, block.segments);
										}
										$$renderer.push(`<!--]-->`);
									});
								} else if (block.type === "quote") {
									$$renderer.push(`<!--[1--><blockquote class="border-l-4 border-border pl-4 italic leading-7">`);
									if (blockPlainText(block).trim() === "") $$renderer.push(`<!--[0--><span class="text-text-muted">Click to write…</span>`);
									else {
										$$renderer.push("<!--[-1-->");
										renderedSegments($$renderer, block.segments);
									}
									$$renderer.push(`<!--]--></blockquote>`);
								} else if (block.type === "list") {
									$$renderer.push(`<!--[2--><ul class="list-disc pl-6 leading-7"><!--[-->`);
									const each_array_12 = ensure_array_like(block.items);
									for (let itemIndex = 0, $$length = each_array_12.length; itemIndex < $$length; itemIndex++) {
										let item = each_array_12[itemIndex];
										$$renderer.push(`<li>`);
										renderedSegments($$renderer, item);
										$$renderer.push(`<!----></li>`);
									}
									$$renderer.push(`<!--]--></ul>`);
								} else if (block.type === "ordered-list") {
									$$renderer.push(`<!--[3--><ol class="list-decimal pl-6 leading-7"><!--[-->`);
									const each_array_13 = ensure_array_like(block.items);
									for (let itemIndex = 0, $$length = each_array_13.length; itemIndex < $$length; itemIndex++) {
										let item = each_array_13[itemIndex];
										$$renderer.push(`<li>`);
										renderedSegments($$renderer, item);
										$$renderer.push(`<!----></li>`);
									}
									$$renderer.push(`<!--]--></ol>`);
								} else if (block.type === "code") $$renderer.push(`<!--[4--><pre class="overflow-x-auto rounded-lg bg-surface p-3 font-mono text-sm"><code>${escape_html(block.text || "Code block — click to edit")}</code></pre>`);
								else if (blockPlainText(block).trim() === "") $$renderer.push(`<!--[5--><span class="text-text-muted italic">Click to write…</span>`);
								else {
									$$renderer.push(`<!--[-1--><p class="leading-7">`);
									renderedSegments($$renderer, block.segments);
									$$renderer.push(`<!----></p>`);
								}
								$$renderer.push(`<!--]--></div>`);
							} else {
								$$renderer.push(`<!--[-1--><label${attr("for", `block-${block.id}-content`)} class="sr-only">${escape_html(`Block ${index + 1} content`)}</label> <div class="flex flex-wrap items-center gap-1" role="toolbar"${attr("aria-label", `Inline formatting for block ${index + 1}`)}><button type="button" aria-label="Bold" class="min-h-8 rounded-md border border-border px-2 text-sm font-bold text-text hover:bg-surface">B</button> <button type="button" aria-label="Italic" class="min-h-8 rounded-md border border-border px-2 text-sm italic text-text hover:bg-surface">I</button> <button type="button" aria-label="Strikethrough" class="min-h-8 rounded-md border border-border px-2 text-sm text-text hover:bg-surface"><s>S</s></button> <button type="button" aria-label="Inline code" class="min-h-8 rounded-md border border-border px-2 font-mono text-sm text-text hover:bg-surface">code</button> <input type="url" aria-label="Link URL"${attr("value", linkUrlDraft)} placeholder="https://…" class="min-h-8 rounded-md border border-border bg-background px-2 text-sm text-text"/> <button type="button" class="min-h-8 rounded-md border border-border px-2 text-sm text-text hover:bg-surface">Link</button> <select aria-label="Text colour" class="min-h-8 rounded-md border border-border bg-background px-2 text-sm text-text">`);
								$$renderer.option({ value: "" }, ($$renderer) => {
									$$renderer.push(`Colour`);
								});
								$$renderer.option({ value: "#b91c1c" }, ($$renderer) => {
									$$renderer.push(`Red`);
								});
								$$renderer.option({ value: "#15803d" }, ($$renderer) => {
									$$renderer.push(`Green`);
								});
								$$renderer.option({ value: "#1d4ed8" }, ($$renderer) => {
									$$renderer.push(`Blue`);
								});
								$$renderer.option({ value: "#b45309" }, ($$renderer) => {
									$$renderer.push(`Amber`);
								});
								$$renderer.push(`</select> <select aria-label="Background colour" class="min-h-8 rounded-md border border-border bg-background px-2 text-sm text-text">`);
								$$renderer.option({ value: "" }, ($$renderer) => {
									$$renderer.push(`Background`);
								});
								$$renderer.option({ value: "#fef08a" }, ($$renderer) => {
									$$renderer.push(`Yellow`);
								});
								$$renderer.option({ value: "#bbf7d0" }, ($$renderer) => {
									$$renderer.push(`Green tint`);
								});
								$$renderer.option({ value: "#dbeafe" }, ($$renderer) => {
									$$renderer.push(`Blue tint`);
								});
								$$renderer.option({ value: "#fecaca" }, ($$renderer) => {
									$$renderer.push(`Red tint`);
								});
								$$renderer.push(`</select> <button type="button" class="min-h-8 rounded-md border border-border px-2 text-sm text-text hover:bg-surface">Done</button></div> <div class="relative"><textarea${attr("id", `block-${block.id}-content`)}${attr("name", `block-${block.id}-content`)}${attr("rows", 3)} class="editor-block-input w-full resize-none overflow-hidden rounded-lg border border-border bg-background px-3 py-2 text-text outline-none transition-colors focus:border-border-hover"${attr("role", slashMenuBlockId === block.id ? "combobox" : void 0)}${attr("aria-haspopup", slashMenuBlockId === block.id ? "listbox" : void 0)}${attr("aria-expanded", slashMenuBlockId === block.id ? "true" : void 0)}${attr("aria-controls", slashMenuBlockId === block.id ? `slash-menu-${block.id}` : void 0)}${attr("aria-activedescendant", slashMenuBlockId === block.id ? `slash-command-${slashActiveIndex}` : void 0)}>`);
								const $$body = escape_html(blockSourceText(block));
								if ($$body) $$renderer.push(`${$$body}`);
								$$renderer.push(`</textarea> `);
								if (slashMenuBlockId === block.id) {
									$$renderer.push(`<!--[0--><div${attr("id", `slash-menu-${block.id}`)} role="listbox" aria-label="Insert block type" class="absolute left-2 top-full z-20 grid min-w-48 gap-1 rounded-lg border border-border bg-background p-2 shadow-lg"><!--[-->`);
									const each_array_14 = ensure_array_like(insertCommands);
									for (let commandIndex = 0, $$length = each_array_14.length; commandIndex < $$length; commandIndex++) {
										let command = each_array_14[commandIndex];
										$$renderer.push(`<button${attr("id", `slash-command-${commandIndex}`)} type="button" role="option"${attr("aria-selected", slashActiveIndex === commandIndex)} class="rounded-md px-3 py-2 text-left text-sm text-text aria-selected:bg-surface hover:bg-surface">${escape_html(command.label)}</button>`);
									}
									$$renderer.push(`<!--]--></div>`);
								} else $$renderer.push("<!--[-1-->");
								$$renderer.push(`<!--]--></div>`);
							}
							$$renderer.push(`<!--]--> `);
							if (pendingDeleteBlockId === block.id) $$renderer.push(`<!--[0--><div class="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background px-3 py-2"><p class="text-sm text-text">Delete block?</p> <button type="button" class="inline-flex items-center rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text transition-colors hover:border-border-hover">Cancel</button> <button type="button" class="inline-flex items-center rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium text-error transition-colors hover:border-border-hover hover:bg-surface">Delete</button></div>`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></div></div>`);
						}
						$$renderer.push(`<!--]--></div>`);
					},
					$$slots: { default: true }
				});
			},
			$$slots: { default: true }
		});
		$$renderer.push(`<!----> <div class="relative mt-6 flex gap-2"><button type="button" class="inline-flex min-h-10 items-center rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" aria-haspopup="listbox"${attr("aria-expanded", insertMenuOpen)}${attr("aria-controls", void 0)}>Insert block</button> <button type="button" class="inline-flex min-h-10 items-center rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface">Add block at end</button> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></fieldset></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></main> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <aside${attr_class(clsx(["z-40 flex flex-col gap-4 rounded-xl border border-border bg-background p-4", "hidden min-[1360px]:flex min-[1360px]:sticky min-[1360px]:top-[5.125rem] min-[1360px]:max-h-[calc(100dvh-6.375rem)] min-[1360px]:overflow-y-auto"]))} aria-label="Inspector"><h2 class="font-semibold">Inspector</h2> <div class="grid grid-cols-2 gap-1" role="tablist" aria-label="Inspector"><button role="tab"${attr("aria-selected", true)} class="rounded-md px-3 py-2 text-sm aria-selected:bg-surface">Page</button> <button role="tab"${attr("aria-selected", false)} class="rounded-md px-3 py-2 text-sm aria-selected:bg-surface">Block</button></div> `);
		$$renderer.push(`<!--[0--><div class="flex flex-col gap-3 text-sm"><form class="flex flex-col gap-3" aria-label="Article details"><label class="grid gap-1 text-xs text-text-muted">Title<input class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"${attr("value", pageTitle)} required=""/></label> <label class="grid gap-1 text-xs text-text-muted">Status`);
		$$renderer.select({
			class: "min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text",
			value: pageStatus
		}, ($$renderer) => {
			$$renderer.option({}, ($$renderer) => {
				$$renderer.push(`Draft`);
			});
			$$renderer.option({}, ($$renderer) => {
				$$renderer.push(`In review`);
			});
			$$renderer.option({}, ($$renderer) => {
				$$renderer.push(`Ready`);
			});
		});
		$$renderer.push(`</label> <label class="grid gap-1 text-xs text-text-muted">Date<input class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text" type="date"${attr("value", pageDate)} required=""/></label> <button type="submit"${attr("disabled", metadataBusy, true)} class="min-h-10 rounded-md bg-accent px-3 font-semibold text-background disabled:opacity-50">Save page details</button></form> <p role="status" aria-live="polite" class="text-xs text-text-muted">${escape_html(metadataMessage)}</p> <div><p class="text-xs text-text-muted">Post</p> <p>#${escape_html(data.post.id)}</p></div> `);
		$$renderer.push(`<!--[-1--><button type="button" class="text-left text-error">Delete article</button>`);
		$$renderer.push(`<!--]--> <div><p class="text-xs text-text-muted">Save status</p> <p aria-live="polite">${escape_html("Preparing editor…")}</p></div> <section class="border-t border-border pt-4" aria-labelledby="article-tone-title"><h3 id="article-tone-title" class="font-semibold">Tone &amp; guidelines</h3> <p class="mt-1 text-xs text-text-muted">${escape_html(toneOverride ? "Article-specific writing preferences" : "Using global writing preferences")}</p> <p class="mt-2 line-clamp-2 text-sm text-text-muted">${escape_html(tone || "No tone set")}</p> <button type="button" class="mt-2 min-h-10 rounded-md border border-border px-3 text-sm text-text hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">Edit tone &amp; guidelines</button></section> `);
		if (orphanNotes().length > 0) {
			$$renderer.push(`<!--[0--><section class="border-t border-border pt-4" aria-labelledby="orphan-notes-title"><h3 id="orphan-notes-title" class="font-semibold">Orphan notes</h3> <p class="mt-1 text-xs text-text-muted">These notes lost their block anchor and are kept until you remove them.</p> <ul class="mt-2 flex flex-col gap-2"><!--[-->`);
			const each_array_19 = ensure_array_like(orphanNotes());
			for (let $$index_19 = 0, $$length = each_array_19.length; $$index_19 < $$length; $$index_19++) {
				let note = each_array_19[$$index_19];
				$$renderer.push(`<li class="flex items-start justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"><span class="text-text-muted">${escape_html(note.text)}</span> <button type="button" class="shrink-0 rounded-md border border-border px-2 py-1 text-xs text-error hover:bg-surface">Delete note</button></li>`);
			}
			$$renderer.push(`<!--]--></ul></section>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <form class="flex flex-col gap-3 border-t border-border pt-4" aria-label="Article AI settings"><h3 class="font-semibold">AI settings</h3> <p class="text-xs text-text-muted">Global defaults are inherited until article override is enabled.</p> <label class="flex min-h-11 items-center gap-2"><input type="checkbox"${attr("checked", aiOverride, true)}/>Use article-specific settings</label> <label class="grid gap-1 text-xs text-text-muted">Route `);
		$$renderer.select({
			class: "min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text",
			value: aiRouteId,
			onchange: () => {
				inspectorVerification = void 0;
			}
		}, ($$renderer) => {
			$$renderer.option({ value: "" }, ($$renderer) => {
				$$renderer.push(`Use no route`);
			});
			$$renderer.push(`<!--[-->`);
			const each_array_20 = ensure_array_like(data.aiRoutes);
			for (let $$index_20 = 0, $$length = each_array_20.length; $$index_20 < $$length; $$index_20++) {
				let route = each_array_20[$$index_20];
				$$renderer.option({ value: route.id }, ($$renderer) => {
					$$renderer.push(`${escape_html(route.name)}${escape_html(route.active ? "" : " (inactive)")}`);
				});
			}
			$$renderer.push(`<!--]-->`);
		});
		$$renderer.push(`</label> <div class="flex items-center gap-2"><button type="button" class="min-h-10 rounded-md border border-border px-3 text-sm text-text hover:bg-surface"${attr("disabled", !aiRouteId || inspectorVerification?.status === "pending", true)}>${escape_html(inspectorVerification?.status === "pending" ? "Verifying…" : "Verify route")}</button> `);
		if (inspectorVerification?.status === "verified") $$renderer.push(`<!--[0--><span class="text-xs text-text-muted">Live ACP discovery complete.</span>`);
		else if (inspectorVerification?.status === "unverified") $$renderer.push(`<!--[1--><span class="text-xs text-text-muted">Unverified: ${escape_html(inspectorVerification.message)}</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <label class="grid gap-1 text-xs text-text-muted">Model `);
		if (inspectorVerification?.status === "verified" && inspectorVerification.models.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.select({
				class: "min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text",
				value: aiModel
			}, ($$renderer) => {
				$$renderer.push(`<!--[-->`);
				const each_array_21 = ensure_array_like(inspectorVerification.models);
				for (let $$index_21 = 0, $$length = each_array_21.length; $$index_21 < $$length; $$index_21++) {
					let model = each_array_21[$$index_21];
					$$renderer.option({ value: model }, ($$renderer) => {
						$$renderer.push(`${escape_html(model)}`);
					});
				}
				$$renderer.push(`<!--]-->`);
			});
		} else $$renderer.push(`<!--[-1--><input class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"${attr("value", aiModel)}/> <span class="text-xs text-text-muted">Unverified model value</span>`);
		$$renderer.push(`<!--]--></label> <label class="grid gap-1 text-xs text-text-muted">Thinking `);
		if (inspectorVerification?.status === "verified" && inspectorVerification.thinking.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.select({
				class: "min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text",
				value: aiThinking
			}, ($$renderer) => {
				$$renderer.push(`<!--[-->`);
				const each_array_22 = ensure_array_like(inspectorVerification.thinking);
				for (let $$index_22 = 0, $$length = each_array_22.length; $$index_22 < $$length; $$index_22++) {
					let level = each_array_22[$$index_22];
					$$renderer.option({ value: level }, ($$renderer) => {
						$$renderer.push(`${escape_html(level)}`);
					});
				}
				$$renderer.push(`<!--]-->`);
			});
		} else $$renderer.push(`<!--[-1--><input class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"${attr("value", aiThinking)}/> <span class="text-xs text-text-muted">Unverified thinking value</span>`);
		$$renderer.push(`<!--]--></label> <label class="grid gap-1 text-xs text-text-muted">Mode<input class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"${attr("value", aiMode)}/></label> <button type="submit"${attr("disabled", savingAiSettings, true)} class="min-h-10 rounded-md bg-accent px-3 font-semibold text-background disabled:opacity-50">Save article settings</button> <p class="text-xs text-text-muted" role="status" aria-live="polite">${escape_html(aiSettingsStatus)}</p> <p class="text-xs text-text-muted">The selected model is sent to the ACP peer; thinking and mode are sent as steering
              guidance. ACP route capability discovery remains live in Settings.</p></form> <a href="/posts" class="text-accent underline-offset-4 hover:underline">Back to posts</a></div>`);
		$$renderer.push(`<!--]--></aside></div> <div class="mt-4 min-[1360px]:hidden"><a href="/posts" class="text-sm text-accent underline-offset-4 hover:underline">Back to posts</a></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></section>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map