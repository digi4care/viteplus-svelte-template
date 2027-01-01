import { t as K } from "./dist.js";
import { c as segmentText, n as parseInline, t as blockPlainText } from "./markdown.js";
// src/lib/components/editor/passage-scope.ts
var PASSAGE_BLOCK_TYPES = [
	"paragraph",
	"heading",
	"quote",
	"code",
	"list",
	"ordered-list",
	"task-list"
];
function isPassageBlockType(type) {
	return PASSAGE_BLOCK_TYPES.includes(type);
}
function normalizePassageText(text) {
	K.string(text, "Passage text must be a string");
	return text.trim().replace(/\s+/gu, " ");
}
function isValidPassageRange(block, range) {
	K.notNil(block, "Block must be provided");
	K.notNil(range, "Passage range must be provided");
	if (range.blockId !== block.id) return false;
	if (!isPassageBlockType(block.type)) return false;
	if (!Number.isInteger(range.start) || !Number.isInteger(range.end)) return false;
	if (range.start < 0 || range.end > blockPlainText(block).length) return false;
	if (range.start >= range.end) return false;
	return normalizePassageText(passageText(block, range)).length >= 3;
}
function passageText(block, range) {
	K.notNil(block, "Block must be provided");
	K.notNil(range, "Passage range must be provided");
	K.string(range.blockId, "Passage range blockId must be a string");
	K.integer(range.start, "Passage range start must be an integer");
	K.integer(range.end, "Passage range end must be an integer");
	K.equal(range.blockId, block.id, "Passage range must target the given block");
	const text = blockPlainText(block);
	K.greaterOrEqual(range.start, 0, "Passage range start must not be negative");
	K.lessOrEqual(range.end, text.length, "Passage range end must not exceed the block text");
	K.less(range.start, range.end, "Passage range start must precede its end");
	return text.slice(range.start, range.end);
}
function splitSegmentsAt(segments, offset) {
	K.array(segments, "Segments must be an array");
	K.integer(offset, "Split offset must be an integer");
	K.greaterOrEqual(offset, 0, "Split offset must not be negative");
	K.lessOrEqual(offset, segments.reduce((total, segment) => total + segment.text.length, 0), "Split offset must not exceed the segment text");
	const before = [];
	const after = [];
	let position = 0;
	for (const segment of segments) {
		if (position + segment.text.length <= offset) before.push(segment);
		else if (position >= offset) after.push(segment);
		else {
			const cut = offset - position;
			before.push({
				...segment,
				text: segment.text.slice(0, cut)
			});
			after.push({
				...segment,
				text: segment.text.slice(cut)
			});
		}
		position += segment.text.length;
	}
	return [before, after];
}
function applyPassageReplacement(block, range, replacementMarkdown) {
	K.notNil(block, "Block must be provided");
	K.notNil(range, "Passage range must be provided");
	K.string(replacementMarkdown, "Replacement must be a string");
	K.equal(isPassageBlockType(block.type), true, "Passage replacement requires a passage block type");
	K.equal(isValidPassageRange(block, range), true, "Passage replacement requires a valid range");
	if (block.type === "code") {
		const text = block.text.slice(0, range.start) + replacementMarkdown + block.text.slice(range.end);
		return {
			...block,
			text
		};
	}
	if (block.type === "list" || block.type === "ordered-list") return {
		...block,
		items: applyRangeToItems(block.items, range, replacementMarkdown)
	};
	if (block.type === "task-list") return {
		...block,
		items: applyRangeToTaskItems(block.items, range, replacementMarkdown)
	};
	if (!(block.type === "paragraph" || block.type === "heading" || block.type === "quote")) throw new Error("Passage replacement requires a segment-based block");
	const [prefix, rest] = splitSegmentsAt(block.segments, range.start);
	const [, suffix] = splitSegmentsAt(rest, range.end - range.start);
	return {
		...block,
		segments: [
			...prefix,
			...parseInline(replacementMarkdown),
			...suffix
		]
	};
}
function itemStarts(items) {
	const starts = [];
	let position = 0;
	for (const item of items) {
		starts.push(position);
		position += segmentText(item).length + 1;
	}
	return starts;
}
function locateItem(starts, offset) {
	let located = 0;
	for (let index = 0; index < starts.length; index += 1) {
		const start = starts[index];
		K.notNil(start, "Item start offset must exist");
		if (start <= offset) located = index;
		else break;
	}
	return located;
}
function applyRangeToItems(items, range, replacementMarkdown) {
	const starts = itemStarts(items);
	const startItem = locateItem(starts, range.start);
	const endItem = locateItem(starts, range.end);
	const startOffset = range.start - (starts[startItem] ?? 0);
	const endOffset = range.end - (starts[endItem] ?? 0);
	const [prefix] = splitSegmentsAt(items[startItem] ?? [], startOffset);
	const [, suffix] = splitSegmentsAt(items[endItem] ?? [], endOffset);
	const replacement = replacementMarkdown.split("\n").map((line) => parseInline(line));
	const result = items.slice(0, startItem);
	if (startItem === endItem) {
		if (replacement.length === 1) result.push([
			...prefix,
			...replacement[0] ?? [],
			...suffix
		]);
		else {
			result.push([...prefix, ...replacement[0] ?? []]);
			result.push(...replacement.slice(1, -1));
			result.push([...replacement.at(-1) ?? [], ...suffix]);
		}
	} else {
		result.push(prefix);
		replacement.forEach((line, index) => {
			result.push(index === replacement.length - 1 ? [...line, ...suffix] : line);
		});
	}
	result.push(...items.slice(endItem + 1));
	return result.length > 0 ? result : [[]];
}
function applyRangeToTaskItems(items, range, replacementMarkdown) {
	const segmentItems = items.map((item) => item.text);
	const replaced = applyRangeToItems(segmentItems, range, replacementMarkdown);
	const starts = itemStarts(segmentItems);
	const startItem = locateItem(starts, range.start);
	const endItem = locateItem(starts, range.end);
	const replacementLineCount = replacementMarkdown.split("\n").length;
	const checkedFor = (outputIndex) => {
		if (outputIndex < startItem) return items[outputIndex]?.checked ?? false;
		if (startItem === endItem) return items[startItem]?.checked ?? false;
		if (outputIndex === startItem) return items[startItem]?.checked ?? false;
		const lastReplacementIndex = startItem + replacementLineCount - 1;
		if (outputIndex < lastReplacementIndex) return false;
		if (outputIndex === lastReplacementIndex) return items[endItem]?.checked ?? false;
		return items[endItem + (outputIndex - lastReplacementIndex)]?.checked ?? false;
	};
	return replaced.map((segments, index) => ({
		text: segments,
		checked: checkedFor(index)
	}));
}
export { isValidPassageRange as n, passageText as r, applyPassageReplacement as t };

//# sourceMappingURL=passage-scope.js.map