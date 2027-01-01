<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { assert } from "assertcheck";
  import {
    DndController,
    DndDraggable,
    DndDroppable,
    DndProvider,
    PointerSensor,
    sortable,
  } from "@horuse/svelte-dnd";
  import type {
    NavigationDirection,
    SensorActivation,
    SensorCallbacks,
    SensorDescriptor,
  } from "@horuse/svelte-dnd";
  import type { PageProps } from "./$types";
  import {
    drawerFocusTarget,
    toggleEditorDrawer,
    type EditorDrawer,
  } from "#lib/components/editor/editor-panels";
  import { rememberLastArticleId } from "#lib/last-article";
  import { moveCommandMenu } from "#lib/components/editor/command-menu";
  import { createHistory } from "#lib/components/editor/history";
  import {
    clearedReviewState,
    hasNonEmptyReviewText,
    isReviewProposalStale,
    selectedReviewBlocks,
  } from "#lib/components/editor/review-scope";

  import type { PostBlock, PostDocument, Segment } from "#lib/blocks";
  import { segmentText } from "#lib/blocks";
  import {
    blockPlainText,
    parseInline,
    segmentStyleParts,
    serializeMarkdown,
    serializeSegments,
  } from "#lib/markdown";
  import { isSafeCssColor, isSafeLinkUrl } from "#lib/segments";
  import {
    applyInlineMark,
    blockSourceText,
    type InlineMarkApplication,
  } from "#lib/components/editor/inline-marks";
  import {
    isScopeStale,
    isValidPassageRange,
    markdownSelectionToPlain,
    passageText,
    scopeFingerprint,
    type PassageRange,
  } from "#lib/components/editor/passage-scope";

  const insertCommands = [
    { type: "paragraph", label: "Paragraph" },
    { type: "heading", label: "Heading" },
    { type: "quote", label: "Quote" },
    { type: "list", label: "Unordered list" },
    { type: "ordered-list", label: "Ordered list" },
    { type: "task-list", label: "Task list" },
    { type: "code", label: "Code" },
    { type: "table", label: "Table" },
    { type: "image", label: "Image" },
    { type: "divider", label: "Divider" },
  ] as const;

  type PostNote = {
    id: string;
    postId: number;
    blockId: string;
    text: string;
    createdAt: string;
    updatedAt: string;
  };

  type ProposalChange = {
    blockId: string;
    type: PostBlock["type"];
    beforeText: string;
    afterText: string;
  };

  type ProposalResponse = {
    proposalId?: string;
    postId: number;
    basedOnVersion: number;
    instruction: string;
    selectedBlockIds: string[];
    changes: ProposalChange[];
    scope?: PassageRange[];
  };

  let { data }: PageProps = $props();
  const initialNotes = untrack(() =>
    Object.fromEntries(data.notes.map((note) => [note.blockId, note])),
  );
  let notesByBlock = $state<Record<string, PostNote>>(initialNotes);
  let orphanNotes = $derived(
    Object.values(notesByBlock).filter(
      (note) => !blocks.some((block) => block.id === note.blockId),
    ),
  );
  let noteModalBlockId = $state<string | null>(null);
  let noteDraft = $state("");
  let noteSavedDraft = $state("");
  let noteStatus = $state("");
  let noteBusy = $state(false);
  let noteOpener: HTMLElement | null = null;
  let noteTextarea: HTMLTextAreaElement | undefined = $state();
  let noteBlock = $derived(blocks.find((block) => block.id === noteModalBlockId) ?? null);
  let noteDirty = $derived(noteDraft !== noteSavedDraft);
  const initialMetadata = untrack(() => ({
    title: data.post.title,
    status: data.post.status,
    date: data.post.created_at.slice(0, 10),
  }));
  let pageTitle = $state(initialMetadata.title);
  let pageStatus = $state(initialMetadata.status);
  let pageDate = $state(initialMetadata.date);
  let metadataMessage = $state("");
  let metadataBusy = $state(false);
  let confirmPostDelete = $state(false);
  async function saveMetadata() {
    if (!pageTitle.trim() || !pageDate || metadataBusy) return;
    metadataBusy = true;
    metadataMessage = "Saving…";
    try {
      const response = await fetch(`/posts/${data.post.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: pageTitle, status: pageStatus, date: pageDate }),
      });
      if (!response.ok) throw new Error("Article details could not be saved.");
      metadataMessage = "Saved.";
      location.reload();
    } catch (cause) {
      metadataMessage = cause instanceof Error ? cause.message : "Save failed.";
    } finally {
      metadataBusy = false;
    }
  }
  async function deletePost() {
    const response = await fetch(`/posts/${data.post.id}`, { method: "DELETE" });
    if (response.ok) location.href = "/posts";
    else metadataMessage = "Article could not be deleted.";
  }
  const initialAiSettings = untrack(() => ({
    override: data.aiSettings.override,
    routeId: data.aiSettings.routeId ?? data.globalAiSettings.routeId ?? "",
    model: data.aiSettings.override ? data.aiSettings.model : data.globalAiSettings.model,
    thinking: data.aiSettings.override ? data.aiSettings.thinking : data.globalAiSettings.thinking,
    mode: data.aiSettings.override ? data.aiSettings.mode : data.globalAiSettings.mode,
    toneOverride: data.aiSettings.toneOverride,
    tone: data.aiSettings.toneOverride ? data.aiSettings.tone : data.globalAiSettings.tone,
    guidelines: data.aiSettings.toneOverride
      ? data.aiSettings.guidelines
      : data.globalAiSettings.guidelines,
  }));
  let aiOverride = $state(initialAiSettings.override);
  let aiRouteId = $state(initialAiSettings.routeId);
  let aiModel = $state(initialAiSettings.model);
  let aiThinking = $state(initialAiSettings.thinking);
  let aiMode = $state(initialAiSettings.mode);
  let toneOverride = $state(initialAiSettings.toneOverride);
  let tone = $state(initialAiSettings.tone);
  let guidelines = $state(initialAiSettings.guidelines);
  let toneModalOpen = $state(false);
  let savedToneOverride = $state(initialAiSettings.toneOverride);
  let savedTone = $state(initialAiSettings.tone);
  let savedGuidelines = $state(initialAiSettings.guidelines);
  let toneModalOpener: HTMLButtonElement | null = null;
  let toneModalInput: HTMLTextAreaElement | undefined = $state();
  let aiSettingsStatus = $state("");
  let savingAiSettings = $state(false);

  const TONE_PRESETS = [
    {
      label: "Warm",
      tone: "Warm and encouraging",
      guidelines: "Use plain language and concrete examples.",
    },
    {
      label: "Direct",
      tone: "Direct and concise",
      guidelines: "Prefer short sentences; cut filler and hedging.",
    },
    {
      label: "Formal",
      tone: "Formal and precise",
      guidelines: "Use complete sentences; avoid contractions and slang.",
    },
    {
      label: "Playful",
      tone: "Playful and light",
      guidelines: "Light humour where it fits; keep claims accurate.",
    },
  ] as const;

  type InspectorVerification =
    | { status: "pending" }
    | { status: "verified"; models: string[]; thinking: string[] }
    | { status: "unverified"; message: string };
  let inspectorVerification = $state<InspectorVerification | undefined>(undefined);
  let inspectorVerificationRouteId = $state<string | null>(null);

  async function verifyInspectorRoute() {
    if (!aiRouteId) return;
    inspectorVerificationRouteId = aiRouteId;
    inspectorVerification = { status: "pending" };
    try {
      const response = await fetch(`/api/routes/${encodeURIComponent(aiRouteId)}/verify`, {
        method: "POST",
      });
      const result: unknown = await response.json();
      if (inspectorVerificationRouteId !== aiRouteId) return;
      if (!response.ok || typeof result !== "object" || result === null || !("status" in result)) {
        throw new Error("ACP discovery could not be completed.");
      }
      if (result.status === "verified") {
        inspectorVerification = {
          status: "verified",
          models: Array.isArray(result.models)
            ? result.models.filter((model): model is string => typeof model === "string")
            : [],
          thinking: Array.isArray(result.thinking)
            ? result.thinking.filter((level): level is string => typeof level === "string")
            : [],
        };
      } else {
        inspectorVerification = {
          status: "unverified",
          message:
            typeof result.message === "string" ? result.message : "Peer did not answer discovery.",
        };
      }
    } catch (cause) {
      if (inspectorVerificationRouteId === aiRouteId) {
        inspectorVerification = {
          status: "unverified",
          message: cause instanceof Error ? cause.message : "ACP discovery failed.",
        };
      }
    }
  }

  function handleToneModalKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeToneModal();
      return;
    }
    if (event.key !== "Tab") return;
    const dialog = event.currentTarget;
    assert.instanceOf(
      dialog,
      HTMLElement,
      "Tone modal keyboard events must originate in the modal",
    );
    const focusable = [
      ...dialog.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), textarea:not([disabled])",
      ),
    ];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    assert.notNil(first, "Tone modal must have a focusable control");
    assert.notNil(last, "Tone modal must have a final focusable control");
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function closeToneModal() {
    toneOverride = savedToneOverride;
    tone = savedTone;
    guidelines = savedGuidelines;
    toneModalOpen = false;
    requestAnimationFrame(() => toneModalOpener?.focus());
  }

  function openToneModal(opener: HTMLButtonElement) {
    toneModalOpener = opener;
    toneOverride = savedToneOverride;
    tone = savedTone;
    guidelines = savedGuidelines;
    toneModalOpen = true;
    requestAnimationFrame(() => toneModalInput?.focus());
  }

  async function saveToneSettings() {
    savingAiSettings = true;
    aiSettingsStatus = "Saving…";
    try {
      const response = await fetch(`/posts/${data.post.id}/ai-settings`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          override: data.aiSettings.override,
          routeId: data.aiSettings.routeId,
          model: data.aiSettings.model,
          thinking: data.aiSettings.thinking,
          mode: data.aiSettings.mode,
          toneOverride,
          tone,
          guidelines,
        }),
      });
      if (!response.ok) throw new Error("Article tone and guidelines were not saved.");
      savedToneOverride = toneOverride;
      savedTone = tone;
      savedGuidelines = guidelines;
      aiSettingsStatus = "Saved.";
      toneModalOpen = false;
      requestAnimationFrame(() => toneModalOpener?.focus());
    } catch (cause) {
      aiSettingsStatus =
        cause instanceof Error ? cause.message : "Article tone and guidelines were not saved.";
    } finally {
      savingAiSettings = false;
    }
  }

  async function saveAiSettings(event?: SubmitEvent) {
    event?.preventDefault();
    savingAiSettings = true;
    aiSettingsStatus = "Saving…";
    try {
      const response = await fetch(`/posts/${data.post.id}/ai-settings`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          override: aiOverride,
          routeId: aiRouteId || null,
          model: aiModel,
          thinking: aiThinking,
          mode: aiMode,
          toneOverride,
          tone,
          guidelines,
        }),
      });
      if (!response.ok) {
        const result: unknown = await response.json();
        const message =
          typeof result === "object" && result !== null && "message" in result
            ? String(result.message)
            : "Article AI settings were not saved.";
        throw new Error(message);
      }
      aiSettingsStatus = "Saved.";
      savedToneOverride = toneOverride;
      savedTone = tone;
      savedGuidelines = guidelines;
      if (toneModalOpen) {
        toneModalOpen = false;
        requestAnimationFrame(() => toneModalOpener?.focus());
      }
    } catch (cause) {
      aiSettingsStatus =
        cause instanceof Error ? cause.message : "Article AI settings were not saved.";
    } finally {
      savingAiSettings = false;
    }
  }

  const initial = untrack(() => ({
    postId: data.post.id,
    version: data.postDocument.version,
    blocks: data.postDocument.document.blocks.map((block) => ({ ...block })),
  }));

  // The block overlay is pointer-events:none except the drag handle, so the
  // stock PointerSensor only sees pointermove while the cursor stays inside
  // the handle. Without capture, a drag whose first move already leaves the
  // handle (fast flicks, single-step synthetic drags) never reaches the 5px
  // start distance and the drag never begins. Capturing the pointer at
  // activation retargets subsequent moves/up to the draggable so the distance
  // condition evaluates and the drag proceeds. Only mouse drags capture;
  // touch/pen keep the stock press-and-hold and scroll-abort behavior.
  class CapturingPointerSensor extends PointerSensor {
    override activate(
      event: Event,
      element: HTMLElement,
      callbacks: SensorCallbacks,
    ): SensorActivation | null {
      const activation = super.activate(event, element, callbacks);
      if (activation && event instanceof PointerEvent && event.pointerType === "mouse") {
        element.setPointerCapture(event.pointerId);
      }
      return activation;
    }
  }

  // The stock KeyboardSensor attaches its window keydown listener via
  // setTimeout(0) so the activating Enter/Space keydown cannot immediately end
  // the drag. Discrete input tasks can preempt that timer: with rapid
  // Space/Arrow/Enter keypresses the following keys dispatch before the
  // listener exists, losing the navigation and drop keys and leaving the drag
  // session stuck (observed: no drop preview, dnd-draggable--dragging
  // lingering, no reorder persist). Attaching synchronously removes the race;
  // the activating event is skipped by identity (stopPropagation already
  // keeps it from reaching window, this is belt-and-braces).
  const keyNavigationDirections: Record<string, NavigationDirection> = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    Home: "home",
    End: "end",
  };

  class ImmediateKeyboardSensor implements SensorDescriptor {
    // Set while a keyboard-driven drag is active. Injected after construction.
    controller: KeyboardAwareDndController | null = null;

    activate(
      event: Event,
      element: HTMLElement,
      callbacks: SensorCallbacks,
    ): SensorActivation | null {
      if (!(event instanceof KeyboardEvent)) return null;
      if (event.key !== "Enter" && event.key !== " ") return null;
      // Skip bubbled events from nested draggables.
      if (event.target && event.target !== element) return null;
      event.preventDefault();
      event.stopPropagation();
      const rect = element.getBoundingClientRect();
      const offset = { x: rect.width / 2, y: rect.height / 2 };
      const initialTransform = { x: rect.left, y: rect.top };
      const activatingEvent = event;
      const onWindowKeyDown = (keyboardEvent: KeyboardEvent) => {
        // The activating keydown may still be propagating; never drop or
        // cancel on it.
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
      return { initialTransform, offset, destroy: cleanup };
    }
  }

  // While a keyboard drag is active the pointer never moves, so the
  // controller's cached lastPointer is stale for the whole session. Any
  // scroll on the page (observed: scroll-anchoring compensation landing right
  // after the activating Space keydown) makes the active droppable recompute
  // the drop preview from that stale point, silently reverting keyboard
  // navigation to the dragged item's own slot so the drop lands at the
  // original position and no reorder happens. Skipping the recompute during
  // pointer-less drags removes the race; pointer drags keep it because their
  // lastPointer tracks the live cursor.
  class KeyboardAwareDndController extends DndController {
    pointerlessDrag = false;

    override recomputeDropPreview() {
      if (this.pointerlessDrag) return;
      super.recomputeDropPreview();
    }
  }

  const keyboardSensor = new ImmediateKeyboardSensor();
  const dndController = new KeyboardAwareDndController({
    sensors: [new CapturingPointerSensor(), keyboardSensor],
  });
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

  let blocks = $state<PostBlock[]>(initial.blocks.map((block) => ({ ...block })));
  let savedBlocks = $state<PostBlock[]>(initial.blocks.map((block) => ({ ...block })));
  let version = $state(initial.version);
  let status = $state<"Saving…" | "Saved" | "Unsaved changes" | "Save failed">("Saved");
  let editorReady = $state(false);
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let saveInFlight = $state(false);
  let saveQueued = $state(false);
  let openActionsBlockId = $state<string | null>(null);
  let blockActionsOpener: HTMLButtonElement | null = null;
  let editingBlockId = $state<string | null>(null);
  const history = createHistory();
  let historyVersion = $state(0);
  const canUndo = $derived.by(() => {
    void historyVersion;
    return history.canUndo();
  });
  const canRedo = $derived.by(() => {
    void historyVersion;
    return history.canRedo();
  });

  function recordHistory(label: string): void {
    history.record(blocks, label);
    historyVersion += 1;
  }

  function undoEdit(): void {
    if (!editorReady) return;
    const previous = history.undo(blocks);
    if (!previous) return;
    historyVersion += 1;
    blocks = previous;
    editingBlockId = null;
    passageScope = null;
    passageScopeFingerprint = null;
    scheduleSave();
  }

  function redoEdit(): void {
    if (!editorReady) return;
    const next = history.redo(blocks);
    if (!next) return;
    historyVersion += 1;
    blocks = next;
    editingBlockId = null;
    passageScope = null;
    passageScopeFingerprint = null;
    scheduleSave();
  }

  function handleHistoryKeydown(event: KeyboardEvent): void {
    if (!(event.ctrlKey || event.metaKey) || !editorReady) return;
    if (noteModalBlockId || assistantModalOpen || toneModalOpen) return;
    const target = event.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLTextAreaElement && !target.id.startsWith("block-"))
    ) {
      return;
    }
    const key = event.key.toLowerCase();
    if (key === "z" && !event.shiftKey) {
      event.preventDefault();
      undoEdit();
    } else if ((key === "z" && event.shiftKey) || key === "y") {
      event.preventDefault();
      redoEdit();
    }
  }
  let linkUrlDraft = $state("");
  let passageScope = $state<PassageRange[] | null>(null);
  let passageScopeFingerprint = $state<string | null>(null);
  let selectionBar = $state<{ blockIndex: number; top: number; left: number } | null>(null);
  let emojiPickerOpen = $state(false);
  let assistantModalOpen = $state(false);
  let assistantTextarea: HTMLTextAreaElement | undefined = $state();

  const EMOJIS = ["😀", "😊", "👍", "💡", "✅", "⚠️", "❤️", "🔥", "📝", "🚀"] as const;

  const scopeIsStale = $derived(
    passageScope !== null &&
      passageScopeFingerprint !== null &&
      isScopeStale(passageScopeFingerprint, blocks, passageScope, version),
  );
  const canGenerateFromScope = $derived(
    editorReady &&
      !generatingProposal &&
      !acceptingProposal &&
      proposal === null &&
      passageScope !== null &&
      !scopeIsStale &&
      instruction.trim().length > 0 &&
      !hasUnsavedChanges &&
      !saveInFlight &&
      !saveQueued &&
      status === "Saved",
  );
  let insertMenuOpen = $state(false);
  let insertMenuIndex = $state(0);
  let insertMenuOpener: HTMLButtonElement | null = null;
  let insertMenuList: HTMLDivElement | undefined = $state();
  let slashMenuBlockId = $state<string | null>(null);
  let slashActiveIndex = $state(0);
  let pendingDeleteBlockId = $state<string | null>(null);
  let overviewTab = $state<"insert" | "list" | "outline">("insert");
  let inspectorTab = $state<"page" | "block">("page");
  let openDrawer = $state<EditorDrawer | null>(null);
  let editorOptionsOpen = $state(false);
  let clipboardStatus = $state("");
  let drawerOpener: HTMLButtonElement | null = null;
  let overviewAside: HTMLElement | undefined = $state();
  let inspectorAside: HTMLElement | undefined = $state();

  function toggleDrawer(drawer: EditorDrawer, opener?: HTMLButtonElement) {
    if (opener) drawerOpener = opener;
    openDrawer = toggleEditorDrawer(openDrawer, drawer);
  }

  // Below 1360px the panels are fixed drawers: lock scroll, trap Tab inside
  // the open panel, close on Escape and return focus to the opener.
  $effect(() => {
    const drawer = openDrawer;
    if (!drawer || typeof window === "undefined") return;
    const media = window.matchMedia("(max-width: 1359px)");
    if (!media.matches) return;
    const panel = drawer === "overview" ? overviewAside : inspectorAside;
    if (!panel) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () =>
      [
        ...panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((element) => element.offsetParent !== null || element === document.activeElement);
    const first = focusables()[0];
    first?.focus();
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        openDrawer = null;
        return;
      }
      if (event.key !== "Tab") return;
      const list = focusables();
      if (list.length === 0) return;
      const activeIndex = list.indexOf(document.activeElement as HTMLElement);
      if (activeIndex === -1) {
        event.preventDefault();
        list[event.shiftKey ? list.length - 1 : 0]?.focus();
        return;
      }
      const target = drawerFocusTarget(list.length, activeIndex, event.shiftKey);
      if (target === null) return;
      event.preventDefault();
      list[target]?.focus();
    };
    const onMediaChange = () => {
      if (!media.matches) openDrawer = null;
    };
    document.addEventListener("keydown", onKeydown);
    media.addEventListener("change", onMediaChange);
    return () => {
      document.removeEventListener("keydown", onKeydown);
      media.removeEventListener("change", onMediaChange);
      document.body.style.overflow = previousOverflow;
      drawerOpener?.focus();
    };
  });

  function noteUrl(blockId: string): string {
    return `/posts/${initial.postId}/blocks/${encodeURIComponent(blockId)}/note`;
  }

  function openNote(blockId: string, opener: HTMLElement) {
    const block = blocks.find((entry) => entry.id === blockId);
    assert.notNil(block, "Note opener must refer to an existing block");
    noteOpener = opener;
    noteModalBlockId = blockId;
    noteDraft = notesByBlock[blockId]?.text ?? "";
    noteSavedDraft = noteDraft;
    noteStatus = "";
    requestAnimationFrame(() => noteTextarea?.focus());
  }

  function handleNoteKeydown(event: KeyboardEvent) {
    if (!noteModalBlockId) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeNote();
      return;
    }
    if (event.key === "Tab") {
      const dialog = document.getElementById("note-modal");
      const focusable = dialog?.querySelectorAll<HTMLElement>(
        "button:not([disabled]), textarea:not([disabled])",
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      assert.notNil(first, "Note dialog must have a focusable control");
      assert.notNil(last, "Note dialog must have a final focusable control");
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  function closeNote(discard = false) {
    if (noteDirty && !discard && !window.confirm("Discard your unsaved note changes?")) return;
    noteModalBlockId = null;
    noteDraft = "";
    noteSavedDraft = "";
    noteStatus = "";
    requestAnimationFrame(() => {
      if (noteOpener?.isConnected) noteOpener.focus();
    });
  }

  async function saveNote() {
    const blockId = noteModalBlockId;
    assert.notNil(blockId, "A note must be open before it can be saved");
    if (!noteDraft.trim() || noteBusy) return;
    noteBusy = true;
    noteStatus = "Saving…";
    try {
      const response = await fetch(noteUrl(blockId), {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: noteDraft }),
      });
      if (!response.ok) throw new Error(await readErrorMessage(response));
      const result: unknown = await response.json();
      assert.object(result, "Saved note response must be an object");
      assert.hasKey(result, "note", "Saved note response must include a note");
      const noteValue = result.note;
      assert.object(noteValue, "Saved note must be an object");
      assert.string(noteValue.id, "Saved note id must be a string");
      assert.number(noteValue.postId, "Saved note post id must be a number");
      assert.string(noteValue.blockId, "Saved note block id must be a string");
      assert.string(noteValue.text, "Saved note text must be a string");
      assert.string(noteValue.createdAt, "Saved note creation time must be a string");
      assert.string(noteValue.updatedAt, "Saved note update time must be a string");
      assert.equal(noteValue.postId, initial.postId, "Saved note must belong to this article");
      assert.equal(noteValue.blockId, blockId, "Saved note must belong to the current block");
      const note: PostNote = {
        id: noteValue.id,
        postId: noteValue.postId,
        blockId: noteValue.blockId,
        text: noteValue.text,
        createdAt: noteValue.createdAt,
        updatedAt: noteValue.updatedAt,
      };
      notesByBlock = { ...notesByBlock, [blockId]: note };
      noteDraft = note.text;
      noteSavedDraft = note.text;
      noteStatus = "Saved.";
      closeNote(true);
    } catch (cause) {
      noteStatus = cause instanceof Error ? cause.message : "Note could not be saved.";
    } finally {
      noteBusy = false;
    }
  }

  async function deleteNote(blockId: string) {
    const response = await fetch(noteUrl(blockId), { method: "DELETE" });
    if (!response.ok) {
      noteStatus = await readErrorMessage(response);
      return;
    }
    const updated = { ...notesByBlock };
    delete updated[blockId];
    notesByBlock = updated;
    closeNote(true);
  }

  function blockText(block: PostBlock): string {
    return blockPlainText(block);
  }

  function markdownDocument(): string {
    return serializeMarkdown(blocks);
  }

  function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/gu, (character) => {
      const escaped: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      assert.hasKey(escaped, character, "HTML escape character must have an encoding.");
      return escaped[character];
    });
  }

  async function copyDocument(rendered: boolean) {
    assert.notNil(navigator.clipboard, "Clipboard API must be available in the editor.");
    const plainText = rendered
      ? `${data.post.title}\n\n${blocks.map(blockText).join("\n\n")}`
      : `# ${data.post.title}\n\n${markdownDocument()}`;
    try {
      if (rendered) {
        const html = `<article><h1>${escapeHtml(data.post.title)}</h1>${blocks
          .map((block) => {
            const text = escapeHtml(blockText(block));
            if (block.type === "divider") return "<hr>";
            if (block.type === "heading") return `<h${block.level}>${text}</h${block.level}>`;
            if (block.type === "quote") return `<blockquote>${text}</blockquote>`;
            if (block.type === "code") return `<pre><code>${text}</code></pre>`;
            if (
              block.type === "list" ||
              block.type === "ordered-list" ||
              block.type === "task-list"
            ) {
              const tag = block.type === "ordered-list" ? "ol" : "ul";
              const items =
                block.type === "task-list"
                  ? block.items.map((item) => segmentText(item.text))
                  : block.items.map(segmentText);
              return `<${tag}>${items
                .map((line) => `<li>${escapeHtml(line)}</li>`)
                .join("")}</${tag}>`;
            }
            return `<p>${text}</p>`;
          })
          .join("")}</article>`;
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([plainText], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(plainText);
      }
      clipboardStatus = rendered ? "Copied rendered article." : "Copied Markdown.";
    } catch (cause) {
      clipboardStatus = cause instanceof Error ? `Copy failed: ${cause.message}` : "Copy failed.";
    }
  }

  let selectedBlockIds = $state<string[]>([]);
  let flaggedBlockIds = $state<string[]>([]);
  let instruction = $state("");
  let proposal = $state<ProposalResponse | null>(null);
  let proposalBaselineFingerprint = $state<string | null>(null);
  let proposalError = $state<string | null>(null);
  let proposalAcceptConflict = $state(false);
  let generatingProposal = $state(false);
  let acceptingProposal = $state(false);

  onMount(() => {
    editorReady = true;
    rememberLastArticleId(initial.postId);
  });

  function createBlockId(): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `block-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function cloneBlocks(source: PostBlock[]): PostBlock[] {
    return source.map((block) => ({ ...block }));
  }

  function blocksEqual(a: PostBlock[], b: PostBlock[]): boolean {
    if (a.length !== b.length) return false;
    for (let index = 0; index < a.length; index += 1) {
      const left = a[index];
      const right = b[index];
      if (!right || JSON.stringify(left) !== JSON.stringify(right)) {
        return false;
      }
    }
    return true;
  }

  function blocksFingerprint(source: PostBlock[]): string {
    return JSON.stringify(source.map((block) => block));
  }

  function currentDocument(): PostDocument {
    return {
      version: 5,
      blocks: cloneBlocks(blocks),
    };
  }

  const hasUnsavedChanges = $derived(!blocksEqual(blocks, savedBlocks));
  const selectedBlocksHaveText = $derived(hasNonEmptyReviewText(blocks, selectedBlockIds));
  const canGenerateProposal = $derived(
    editorReady &&
      !generatingProposal &&
      !acceptingProposal &&
      proposal === null &&
      selectedBlocksHaveText &&
      instruction.trim().length > 0 &&
      !hasUnsavedChanges &&
      !saveInFlight &&
      !saveQueued &&
      status === "Saved",
  );
  const proposalIsStale = $derived(
    proposal !== null &&
      isReviewProposalStale({
        conflict: proposalAcceptConflict,
        currentDocumentFingerprint: blocksFingerprint(blocks),
        proposalVersion: proposal.basedOnVersion,
        currentVersion: version,
        baselineFingerprint: proposalBaselineFingerprint,
      }),
  );
  const canAcceptProposal = $derived(
    editorReady &&
      proposal !== null &&
      !proposalIsStale &&
      !acceptingProposal &&
      !generatingProposal &&
      !hasUnsavedChanges &&
      !saveInFlight &&
      !saveQueued &&
      status === "Saved",
  );

  $effect(() => {
    const existing = new Set(blocks.map((block) => block.id));
    const pruned = selectedBlockIds.filter((id) => existing.has(id));
    if (pruned.length !== selectedBlockIds.length) {
      selectedBlockIds = pruned;
    }
    const prunedFlags = flaggedBlockIds.filter(
      (id) => existing.has(id) && selectedBlockIds.includes(id),
    );
    if (prunedFlags.length !== flaggedBlockIds.length) {
      flaggedBlockIds = prunedFlags;
    }
  });

  async function readErrorMessage(response: Response): Promise<string> {
    try {
      const data = (await response.json()) as { message?: unknown };
      if (typeof data.message === "string" && data.message.trim().length > 0) {
        return data.message;
      }
    } catch {
      // Ignore parse errors and fall back to status.
    }
    return `Request failed (${response.status})`;
  }

  function normalizeProposalResponse(
    value: Partial<ProposalResponse> & { version?: number; basedOnVersion?: number },
    fallbackInstruction: string,
  ): ProposalResponse {
    const basedOnVersion =
      typeof value.basedOnVersion === "number" ? value.basedOnVersion : value.version;
    if (typeof basedOnVersion !== "number") {
      throw new Error("Invalid proposal response");
    }
    if (!Array.isArray(value.selectedBlockIds) || !Array.isArray(value.changes)) {
      throw new Error("Invalid proposal response");
    }

    return {
      ...(typeof value.proposalId === "string" && value.proposalId.length > 0
        ? { proposalId: value.proposalId }
        : {}),
      postId: typeof value.postId === "number" ? value.postId : initial.postId,
      basedOnVersion,
      instruction:
        typeof value.instruction === "string" && value.instruction.length > 0
          ? value.instruction
          : fallbackInstruction,
      selectedBlockIds: value.selectedBlockIds.filter(
        (id): id is string => typeof id === "string" && id.length > 0,
      ),
      changes: value.changes
        .filter(
          (change): change is ProposalChange =>
            typeof change === "object" &&
            change !== null &&
            typeof (change as ProposalChange).blockId === "string" &&
            [
              "paragraph",
              "heading",
              "quote",
              "list",
              "ordered-list",
              "task-list",
              "code",
              "table",
              "image",
              "divider",
            ].includes((change as ProposalChange).type) &&
            typeof (change as ProposalChange).beforeText === "string" &&
            typeof (change as ProposalChange).afterText === "string",
        )
        .map((change) => ({
          blockId: change.blockId,
          type: change.type,
          beforeText: change.beforeText,
          afterText: change.afterText,
        })),
      ...(Array.isArray(value.scope) ? { scope: value.scope as PassageRange[] } : {}),
    };
  }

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
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          version,
          document: documentToSave,
        }),
      });

      if (!response.ok) {
        saveQueued = false;
        status = "Save failed";
        return;
      }

      const result = (await response.json()) as { version: number; document: PostDocument };
      version = result.version;
      savedBlocks = cloneBlocks(result.document.blocks);

      if (blocksEqual(blocks, savedBlocks)) {
        status = "Saved";
      } else {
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
        void saveNow();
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
      void saveNow();
    }, 400);
  }

  function startEditing(blockId: string) {
    if (!editorReady) return;
    editingBlockId = blockId;
    requestAnimationFrame(() => document.getElementById(`block-${blockId}-content`)?.focus());
  }

  function stopEditing() {
    editingBlockId = null;
  }

  function applyMarkToBlock(index: number, mark: InlineMarkApplication) {
    if (!editorReady) return;
    const block = blocks[index];
    assert.notNil(block, "Mark editing must refer to an existing block");
    const textarea = document.getElementById(`block-${block.id}-content`);
    if (!(textarea instanceof HTMLTextAreaElement)) return;
    const result = applyInlineMark(
      textarea.value,
      textarea.selectionStart,
      textarea.selectionEnd,
      mark,
    );
    updateBlockText(index, result.value);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(result.selectionStart, result.selectionEnd);
    });
  }

  function handleBlockKeydown(event: KeyboardEvent, index: number, block: PostBlock) {
    handleSlashKeydown(event, index, block);
    if (event.key === "Escape" && slashMenuBlockId !== block.id) {
      event.preventDefault();
      stopEditing();
    }
  }

  function segmentStyle(segment: Segment): string {
    return segmentStyleParts(segment).join("; ");
  }

  function headingClass(level: number): string {
    switch (level) {
      case 1:
        return "text-4xl font-semibold tracking-tight";
      case 2:
        return "text-3xl font-semibold tracking-tight";
      case 3:
        return "text-2xl font-semibold tracking-tight";
      case 4:
        return "text-xl font-semibold";
      case 5:
        return "text-lg font-semibold";
      case 6:
        return "text-base font-semibold";
      default:
        throw new Error(`Heading level must be between 1 and 6, got ${level}`);
    }
  }

  function updateBlockText(index: number, value: string) {
    if (!editorReady) return;
    recordHistory(`text:${blocks[index]?.id ?? index}`);
    blocks = blocks.map((block, blockIndex) =>
      blockIndex !== index
        ? block
        : block.type === "list" || block.type === "ordered-list"
          ? { ...block, items: value.split("\n").map((line) => parseInline(line)) }
          : block.type === "task-list"
            ? {
                ...block,
                items: value.split("\n").map((text, itemIndex) => ({
                  text: parseInline(text),
                  checked: block.items[itemIndex]?.checked ?? false,
                })),
              }
            : block.type === "divider" || block.type === "table" || block.type === "image"
              ? block
              : block.type === "code"
                ? { ...block, text: value }
                : { ...block, segments: parseInline(value) },
    );
    scheduleSave();
  }

  function updateBlockType(index: number, value: string) {
    if (!editorReady) return;
    if (
      ![
        "paragraph",
        "heading",
        "quote",
        "list",
        "ordered-list",
        "task-list",
        "code",
        "table",
        "image",
        "divider",
      ].includes(value)
    )
      return;
    recordHistory(`type:${blocks[index]?.id ?? index}`);
    blocks = blocks.map((block, blockIndex) => {
      if (blockIndex !== index) return block;
      const text = blockText(block);
      const source = blockSourceText(block);
      const id = block.id;
      if (value === "heading") return { type: value, id, level: 2, segments: parseInline(source) };
      if (value === "list" || value === "ordered-list")
        return {
          type: value,
          id,
          items: source ? source.split("\n").map((line) => parseInline(line)) : [[]],
        };
      if (value === "task-list")
        return { type: value, id, items: [{ text: parseInline(source), checked: false }] };
      if (value === "table")
        return {
          type: "table",
          id,
          header: [parseInline(source)],
          rows: [[[parseInline("")]]],
        };
      if (value === "image") return { type: "image", id, alt: text, url: "" };
      if (value === "divider") return { type: value, id };
      if (value === "code") return { type: "code", id, text: source };
      return { type: value, id, segments: parseInline(source) };
    });
    scheduleSave();
  }

  function addBlock() {
    if (!editorReady) return;
    recordHistory("insert");
    const id = createBlockId();
    blocks = [...blocks, { type: "paragraph", id, segments: [] }];
    editingBlockId = id;
    scheduleSave();
    requestAnimationFrame(() => document.getElementById(`block-${id}-content`)?.focus());
  }

  function insertBlock(type: string, afterIndex = blocks.length - 1) {
    if (!editorReady) return;
    recordHistory("insert");
    const id = createBlockId();
    const block: PostBlock =
      type === "heading"
        ? { type, id, level: 2, segments: [] }
        : type === "list" || type === "ordered-list"
          ? { type, id, items: [[]] }
          : type === "task-list"
            ? { type, id, items: [{ text: [], checked: false }] }
            : type === "divider"
              ? { type, id }
              : type === "table"
                ? { type, id, header: [[]], rows: [[[]]] }
                : type === "image"
                  ? { type, id, alt: "", url: "" }
                  : type === "paragraph" || type === "quote"
                    ? { type, id, segments: [] }
                    : type === "code"
                      ? { type, id, text: "" }
                      : (() => {
                          throw new Error("Unsupported block type");
                        })();
    const updated = [...blocks];
    updated.splice(afterIndex + 1, 0, block);
    blocks = updated;
    scheduleSave();
    insertMenuOpen = false;
    slashMenuBlockId = null;
    if (type !== "divider" && type !== "table") {
      editingBlockId = id;
      requestAnimationFrame(() => document.getElementById(`block-${id}-content`)?.focus());
    }
  }

  function openBlockActions(blockId: string, opener: HTMLButtonElement) {
    openActionsBlockId = blockId;
    blockActionsOpener = opener;
    pendingDeleteBlockId = null;
    requestAnimationFrame(() => {
      document
        .getElementById(`block-${blockId}-actions-menu`)
        ?.querySelector<HTMLElement>("[role=menuitem]:not([disabled])")
        ?.focus();
    });
  }

  function handleBlockMenuKeydown(event: KeyboardEvent) {
    const menu = event.currentTarget;
    assert.instanceOf(menu, HTMLElement, "Block menu key events must originate in the menu");
    const items = [...menu.querySelectorAll<HTMLElement>("[role=menuitem]:not([disabled])")];
    if (event.key === "Escape") {
      event.preventDefault();
      openActionsBlockId = null;
      requestAnimationFrame(() => blockActionsOpener?.focus());
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    const delta = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = (currentIndex + delta + items.length) % items.length;
    const next = items[nextIndex];
    assert.notNil(next, "Block menu navigation must resolve an item");
    next.focus();
  }

  function handleSlashKeydown(event: KeyboardEvent, blockIndex: number, block: PostBlock) {
    if (event.key === "/" && blockText(block).length === 0) {
      event.preventDefault();
      slashMenuBlockId = block.id;
      slashActiveIndex = 0;
      return;
    }
    if (slashMenuBlockId !== block.id) return;
    const result = moveCommandMenu(
      { open: true, activeIndex: slashActiveIndex },
      event.key,
      insertCommands.length,
    );
    if (result.action === "none") return;
    event.preventDefault();
    slashActiveIndex = result.state.activeIndex;
    if (result.action === "close") {
      slashMenuBlockId = null;
      return;
    }
    if (result.action === "select") {
      const command = insertCommands[slashActiveIndex];
      assert.notNil(command, "Active slash command must exist");
      const type = command.type;
      if (type === "divider") {
        updateBlockType(blockIndex, type);
        slashMenuBlockId = null;
      } else {
        updateBlockType(blockIndex, type);
        slashMenuBlockId = null;
        requestAnimationFrame(() => document.getElementById(`block-${block.id}-content`)?.focus());
      }
    }
  }

  function moveBlock(blockId: string, delta: -1 | 1) {
    const opener = blockActionsOpener;
    assert.notNil(opener, "Block moves must retain their actions trigger for focus return");
    const index = blocks.findIndex((block) => block.id === blockId);
    assert.greaterOrEqual(index, 0, "Moved block must exist in the document");
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    recordHistory(`move:${blockId}`);
    const updated = [...blocks];
    const moved = updated[index];
    assert.notNil(moved, "Moved block must exist at its document index");
    updated.splice(index, 1);
    updated.splice(target, 0, moved);
    blocks = updated;
    openActionsBlockId = null;
    persistBlocksNow();
    requestAnimationFrame(() => opener.focus());
  }

  function openInsertMenu(opener: HTMLButtonElement, afterIndex: number) {
    if (insertMenuOpen) {
      insertMenuOpen = false;
      requestAnimationFrame(() => insertMenuOpener?.focus());
      return;
    }
    insertMenuOpener = opener;
    insertMenuIndex = afterIndex;
    slashActiveIndex = 0;
    insertMenuOpen = true;
    requestAnimationFrame(() => insertMenuList?.focus());
  }

  function handleInsertMenuKeydown(event: KeyboardEvent) {
    const count = insertCommands.length;
    const result = moveCommandMenu(
      { open: insertMenuOpen, activeIndex: slashActiveIndex },
      event.key,
      count,
    );
    if (result.action === "none") return;
    event.preventDefault();
    slashActiveIndex = result.state.activeIndex;
    if (result.action === "close") {
      insertMenuOpen = false;
      requestAnimationFrame(() => insertMenuOpener?.focus());
      return;
    }
    if (result.action === "select") {
      const command = insertCommands[slashActiveIndex];
      assert.notNil(command, "Active insert command must exist");
      insertBlock(command.type, insertMenuIndex);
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

    void saveNow();
  }

  function deleteBlockById(blockId: string) {
    if (!editorReady) return;
    recordHistory(`delete:${blockId}`);
    blocks = blocks.filter((block) => block.id !== blockId);
    if (openActionsBlockId === blockId) openActionsBlockId = null;
    if (pendingDeleteBlockId === blockId) pendingDeleteBlockId = null;
    persistBlocksNow();
  }

  function requestDeleteBlock(blockId: string) {
    const block = blocks.find((entry) => entry.id === blockId);
    if (!block) return;

    if (blockText(block).trim().length === 0) {
      deleteBlockById(blockId);
      return;
    }

    openActionsBlockId = null;
    pendingDeleteBlockId = blockId;
  }

  function updateTableCell(
    blockId: string,
    rowIndex: number,
    cellIndex: number,
    value: string,
    isHeader: boolean,
  ) {
    if (!editorReady) return;
    recordHistory(`table-cell:${blockId}:${rowIndex}:${cellIndex}:${isHeader}`);
    blocks = blocks.map((block) =>
      block.id === blockId && block.type === "table"
        ? {
            ...block,
            header: isHeader
              ? block.header.map((cell, index) => (index === cellIndex ? parseInline(value) : cell))
              : block.header,
            rows: isHeader
              ? block.rows
              : block.rows.map((row, index) =>
                  index === rowIndex
                    ? row.map((cell, cellIdx) =>
                        cellIdx === cellIndex ? parseInline(value) : cell,
                      )
                    : row,
                ),
          }
        : block,
    );
    scheduleSave();
  }

  function addTableRow(blockId: string) {
    if (!editorReady) return;
    recordHistory(`table-row:${blockId}`);
    blocks = blocks.map((block) =>
      block.id === blockId && block.type === "table"
        ? { ...block, rows: [...block.rows, block.header.map(() => [])] }
        : block,
    );
    scheduleSave();
  }

  function removeTableRow(blockId: string, rowIndex: number) {
    if (!editorReady) return;
    recordHistory(`table-row:${blockId}`);
    blocks = blocks.map((block) =>
      block.id === blockId && block.type === "table" && block.rows.length > 1
        ? { ...block, rows: block.rows.filter((_, index) => index !== rowIndex) }
        : block,
    );
    scheduleSave();
  }

  function updateImageField(blockId: string, field: "alt" | "url", value: string) {
    if (!editorReady) return;
    recordHistory(`image:${blockId}:${field}`);
    blocks = blocks.map((block) =>
      block.id === blockId && block.type === "image" ? { ...block, [field]: value } : block,
    );
    scheduleSave();
  }

  function cancelDeleteBlock() {
    pendingDeleteBlockId = null;
  }

  function confirmDeleteBlock(blockId: string) {
    deleteBlockById(blockId);
  }

  function blockPreviewText(block: PostBlock): string {
    const text = blockText(block).trim();
    if (text.length > 0) return text;
    return block.type === "heading" ? "Heading" : `Empty ${block.type}`;
  }

  function toggleBlockSelection(blockId: string) {
    inspectorTab = "block";
    if (selectedBlockIds.includes(blockId)) {
      selectedBlockIds = selectedBlockIds.filter((id) => id !== blockId);
      flaggedBlockIds = flaggedBlockIds.filter((id) => id !== blockId);
    } else {
      selectedBlockIds = [...selectedBlockIds, blockId];
    }
  }

  function toggleBlockFlag(blockId: string) {
    assert.includes(selectedBlockIds, blockId, "only a selected block can be flagged");
    flaggedBlockIds = flaggedBlockIds.includes(blockId)
      ? flaggedBlockIds.filter((id) => id !== blockId)
      : [...flaggedBlockIds, blockId];
  }

  function selectAllBlocks() {
    selectedBlockIds = blocks.map((block) => block.id);
  }

  function selectNoBlocks() {
    selectedBlockIds = [];
    flaggedBlockIds = [];
  }

  async function generateProposal() {
    if (!canGenerateProposal && !canGenerateFromScope) return;

    generatingProposal = true;
    proposalError = null;
    proposalAcceptConflict = false;

    const requestInstruction = instruction.trim();
    const requestBody =
      passageScope !== null && !scopeIsStale
        ? { version, instruction: requestInstruction, scope: passageScope }
        : {
            version,
            instruction: requestInstruction,
            selectedBlockIds: [...selectedBlockIds],
          };

    try {
      const response = await fetch(`/posts/${initial.postId}/proposal`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        proposalError = await readErrorMessage(response);
        return;
      }

      const result = (await response.json()) as Partial<ProposalResponse> & {
        version?: number;
        basedOnVersion?: number;
      };
      proposal = normalizeProposalResponse(result, requestInstruction);
      proposalBaselineFingerprint = blocksFingerprint(blocks);
    } catch (error) {
      proposalError = error instanceof Error ? error.message : "Proposal generation failed";
    } finally {
      generatingProposal = false;
    }
  }

  function clearProposalReview() {
    const cleared = clearedReviewState();
    proposal = cleared.proposal;
    proposalBaselineFingerprint = cleared.baselineFingerprint;
    proposalError = cleared.error;
    proposalAcceptConflict = cleared.conflict;
  }

  function rejectProposal() {
    clearProposalReview();
    acceptingProposal = false;
  }

  async function acceptProposal() {
    if (!proposal || !canAcceptProposal) return;

    acceptingProposal = true;
    proposalError = null;

    try {
      if (!proposal.proposalId) {
        proposalError = "Proposal is no longer available. Generate a new proposal.";
        return;
      }
      const response = await fetch(`/posts/${initial.postId}/proposal/accept`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ proposalId: proposal.proposalId }),
      });

      if (!response.ok) {
        proposalError = await readErrorMessage(response);
        if (response.status === 409) {
          proposalAcceptConflict = true;
        }
        return;
      }

      const result = (await response.json()) as { version: number; document: PostDocument };
      clearTimeout(saveTimer);
      saveQueued = false;
      saveInFlight = false;
      version = result.version;
      recordHistory("accept");
      blocks = result.document.blocks.map((block) => ({ ...block }));
      savedBlocks = cloneBlocks(result.document.blocks);
      status = "Saved";
      clearProposalReview();
    } catch {
      proposalError = "Failed to accept proposal";
    } finally {
      acceptingProposal = false;
    }
  }

  function dragLabel(label: string) {
    return (node: HTMLElement) => {
      const button = node.closest<HTMLElement>('[role="button"]');
      if (button) button.setAttribute("aria-label", label);
    };
  }

  function sourceSelectionToPlain(
    block: PostBlock,
    sourceStart: number,
    sourceEnd: number,
  ): { start: number; end: number } | null {
    if (block.type === "code") return { start: sourceStart, end: sourceEnd };
    if (block.type === "paragraph" || block.type === "heading" || block.type === "quote") {
      return markdownSelectionToPlain(block.segments, sourceStart, sourceEnd);
    }
    if (block.type === "list" || block.type === "ordered-list") {
      const combined: Segment[] = [];
      block.items.forEach((item, itemIndex) => {
        if (itemIndex > 0) combined.push({ text: "\n" });
        combined.push(...item);
      });
      return markdownSelectionToPlain(combined, sourceStart, sourceEnd);
    }
    if (block.type === "task-list") {
      const combined: Segment[] = [];
      block.items.forEach((item, itemIndex) => {
        if (itemIndex > 0) combined.push({ text: "\n" });
        combined.push(...item.text);
      });
      return markdownSelectionToPlain(combined, sourceStart, sourceEnd);
    }
    return null;
  }

  function handleBlockSelection(index: number, event: Event) {
    if (!editorReady) return;
    const target = event.currentTarget;
    if (!(target instanceof HTMLTextAreaElement)) return;
    const block = blocks[index];
    assert.notNil(block, "selection block must exist");
    const mapped = sourceSelectionToPlain(block, target.selectionStart, target.selectionEnd);
    if (!mapped) {
      selectionBar = null;
      emojiPickerOpen = false;
      return;
    }
    const range: PassageRange = {
      blockId: block.id,
      start: mapped.start,
      end: mapped.end,
    };
    if (range.start === range.end || !isValidPassageRange(block, range)) {
      selectionBar = null;
      emojiPickerOpen = false;
      return;
    }
    passageScope = [range];
    passageScopeFingerprint = scopeFingerprint(blocks, [range], version);
    const rect = target.getBoundingClientRect();
    selectionBar = {
      blockIndex: index,
      top: Math.max(8, rect.top - 48),
      left: Math.min(rect.left, window.innerWidth - 320),
    };
  }

  function insertEmojiAtSelection(index: number, emoji: string) {
    if (!editorReady) return;
    const block = blocks[index];
    assert.notNil(block, "emoji block must exist");
    const textarea = document.getElementById(`block-${block.id}-content`);
    if (!(textarea instanceof HTMLTextAreaElement)) return;
    const start = textarea.selectionStart;
    const value =
      textarea.value.slice(0, start) + emoji + textarea.value.slice(textarea.selectionEnd);
    updateBlockText(index, value);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + emoji.length, start + emoji.length);
    });
    emojiPickerOpen = false;
  }

  function clearPassageScope() {
    passageScope = null;
    passageScopeFingerprint = null;
    selectionBar = null;
    emojiPickerOpen = false;
  }

  function handleBlockInput(index: number, event: Event) {
    const target = event.currentTarget;
    if (target instanceof HTMLTextAreaElement) {
      const block = blocks[index];
      assert.notNil(block, "edited block must exist");
      flaggedBlockIds = flaggedBlockIds.filter((id) => id !== block.id);
      updateBlockText(index, target.value);
    }
  }

  function handleBlockTypeChange(index: number, event: Event) {
    const target = event.currentTarget;
    if (target instanceof HTMLSelectElement) {
      const block = blocks[index];
      assert.notNil(block, "edited block must exist");
      flaggedBlockIds = flaggedBlockIds.filter((id) => id !== block.id);
      updateBlockType(index, target.value);
    }
  }

  // Size the block textareas to their content: they start at the rows
  // attribute minimum and grow or shrink as the text changes. Value updates
  // without an input event (accepting a proposal replaces the blocks) reach
  // the action's update hook and are resized on the next frame, after Svelte
  // has flushed the new value to the DOM.
  function autogrow(node: HTMLTextAreaElement) {
    let frame = 0;
    const resize = () => {
      node.style.height = "0px";
      node.style.height = `${node.scrollHeight}px`;
    };
    const scheduleResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(resize);
    };
    resize();
    node.addEventListener("input", resize);
    return {
      update: scheduleResize,
      destroy() {
        cancelAnimationFrame(frame);
        node.removeEventListener("input", resize);
      },
    };
  }

  $effect(() => {
    return () => {
      clearTimeout(saveTimer);
    };
  });
</script>

{#snippet renderedSegments(segments: Segment[])}
  {#each segments as segment, segmentIndex (segmentIndex)}
    {#if (segment.color && isSafeCssColor(segment.color)) || (segment.background && isSafeCssColor(segment.background))}
      <span style={segmentStyle(segment)}>{@render renderedInline(segment)}</span>
    {:else}
      {@render renderedInline(segment)}
    {/if}
  {/each}
{/snippet}

{#snippet renderedInline(segment: Segment)}
  {#if segment.link && isSafeLinkUrl(segment.link)}
    <a href={segment.link} class="text-accent underline">{@render renderedMark(segment)}</a>
  {:else}
    {@render renderedMark(segment)}
  {/if}
{/snippet}

{#snippet renderedMark(segment: Segment)}
  {#if segment.code}
    <code class="rounded bg-surface px-1 font-mono text-[0.9em]">{segment.text}</code>
  {:else if segment.bold}
    <strong>{@render renderedItalic(segment)}</strong>
  {:else}
    {@render renderedItalic(segment)}
  {/if}
{/snippet}

{#snippet renderedItalic(segment: Segment)}
  {#if segment.italic}
    <em>{@render renderedStrike(segment)}</em>
  {:else}
    {@render renderedStrike(segment)}
  {/if}
{/snippet}

{#snippet renderedStrike(segment: Segment)}
  {#if segment.strike}<s>{segment.text}</s>{:else}{segment.text}{/if}
{/snippet}

{#snippet dragGhost({ data }: { data?: Record<string, unknown> })}
  {@const block = data?.block as PostBlock | undefined}
  {@const index = typeof data?.index === "number" ? data.index : 0}
  <div class="drag-ghost" aria-hidden="true">
    <div class="drag-ghost-header">
      <span class="drag-ghost-badge">{block?.type === "heading" ? "Heading" : "Paragraph"}</span>
      <span class="drag-ghost-label">Block {index + 1}</span>
    </div>
    <p class="drag-ghost-text">{block ? blockPreviewText(block) : ""}</p>
  </div>
{/snippet}

<svelte:head>
  <title>{data.post.title}</title>
</svelte:head>
<svelte:window
  onkeydown={(event) => {
    handleNoteKeydown(event);
    handleHistoryKeydown(event);
  }}
/>

<section class="editor-workspace mx-auto flex w-full flex-1 flex-col px-4 py-4 text-text sm:px-6">
  <header class="editor-toolbar" aria-label="Editor toolbar">
    <div class="editor-toolbar-leading">
      <a
        class="editor-icon-button editor-back"
        href="/posts"
        aria-label="Back to articles"
        title="Back to articles">←</a
      >
      <button
        class="editor-icon-button"
        type="button"
        aria-label="Insert paragraph"
        title="Insert paragraph"
        onclick={addBlock}
        disabled={!editorReady}>＋</button
      >
      <button
        class="editor-icon-button"
        type="button"
        aria-label="Undo"
        title="Undo (Ctrl/Cmd+Z)"
        onclick={undoEdit}
        disabled={!editorReady || !canUndo}>↩</button
      >
      <button
        class="editor-icon-button"
        type="button"
        aria-label="Redo"
        title="Redo (Ctrl/Cmd+Shift+Z)"
        onclick={redoEdit}
        disabled={!editorReady || !canRedo}>↪</button
      >
      <button
        class="editor-icon-button overview-toggle"
        type="button"
        aria-label="Document Overview"
        aria-expanded={openDrawer === "overview"}
        onclick={(event) => toggleDrawer("overview", event.currentTarget)}>☷</button
      >
    </div>
    <div class="editor-toolbar-title">
      <strong>{data.post.title}</strong><span
        >{editorReady ? status : "Preparing editor…"} · {data.post.status}</span
      >
    </div>
    <div class="editor-toolbar-actions">
      <button class="editor-copy" type="button" onclick={() => copyDocument(false)}
        >Copy Markdown</button
      >
      <button
        class="editor-copy editor-copy-primary"
        type="button"
        onclick={() => copyDocument(true)}>Copy rendered</button
      >
      <button
        class="editor-copy"
        type="button"
        aria-expanded={openDrawer === "inspector"}
        onclick={(event) => toggleDrawer("inspector", event.currentTarget)}>Settings</button
      >
      <div class="editor-options-anchor">
        <button
          class="editor-icon-button"
          type="button"
          aria-label="Options"
          aria-expanded={editorOptionsOpen}
          onclick={() => (editorOptionsOpen = !editorOptionsOpen)}>⋮</button
        >
        {#if editorOptionsOpen}<div class="editor-options-menu" role="menu">
            <a role="menuitem" href="/posts">Back to articles</a><button
              role="menuitem"
              type="button"
              onclick={() => copyDocument(false)}>Copy Markdown</button
            >
          </div>{/if}
      </div>
    </div>
    <p class="sr-only" role="status" aria-live="polite">{clipboardStatus}</p>
  </header>
  <div class="editor-mobile-panels">
    <button
      class="editor-copy"
      type="button"
      aria-expanded={openDrawer === "overview"}
      onclick={(event) => toggleDrawer("overview", event.currentTarget)}>Document Overview</button
    >
    <button
      class="editor-copy"
      type="button"
      aria-expanded={openDrawer === "inspector"}
      onclick={(event) => toggleDrawer("inspector", event.currentTarget)}>Inspector</button
    >
  </div>
  {#if openDrawer}
    <button
      class="fixed inset-0 z-30 bg-text/30 min-[1360px]:hidden"
      aria-label="Close panel"
      onclick={() => (openDrawer = null)}
    ></button>
  {/if}
  <div class="grid min-h-0 flex-1 gap-4 min-[1360px]:grid-cols-[16rem_minmax(32rem,1fr)_20rem]">
    <aside
      bind:this={overviewAside}
      class={[
        "z-40 flex flex-col gap-4 rounded-xl border border-border bg-background p-4",
        openDrawer === "overview"
          ? "fixed inset-y-0 left-0 w-80 overflow-y-auto rounded-none shadow-xl min-[1360px]:static min-[1360px]:sticky min-[1360px]:top-[5.125rem] min-[1360px]:max-h-[calc(100dvh-6.375rem)] min-[1360px]:overflow-y-auto min-[1360px]:w-auto min-[1360px]:rounded-xl min-[1360px]:shadow-none"
          : "hidden min-[1360px]:flex min-[1360px]:sticky min-[1360px]:top-[5.125rem] min-[1360px]:max-h-[calc(100dvh-6.375rem)] min-[1360px]:overflow-y-auto",
      ]}
      aria-label="Document Overview"
    >
      <h2 class="font-semibold">Document Overview</h2>
      <div class="grid grid-cols-3 gap-1" role="tablist" aria-label="Document overview">
        {#each [{ id: "insert", label: "Insert" }, { id: "list", label: "List view" }, { id: "outline", label: "Outline" }] as tab (tab.id)}
          <button
            role="tab"
            aria-selected={overviewTab === tab.id}
            class="rounded-md px-2 py-2 text-xs aria-selected:bg-surface aria-selected:font-semibold"
            onclick={() => (overviewTab = tab.id as typeof overviewTab)}>{tab.label}</button
          >
        {/each}
      </div>
      {#if overviewTab === "insert"}
        <p class="text-sm text-text-muted">Insert a plain-text block.</p>
        {#each ["paragraph", "heading", "quote", "list", "ordered-list", "task-list", "code", "divider"] as insertType}
          <button
            class="rounded-lg border border-border px-3 py-2 text-left text-sm hover:bg-surface"
            onclick={() => {
              insertBlock(insertType);
            }}
            disabled={!editorReady}>＋ {insertType}</button
          >
        {/each}
      {:else if overviewTab === "list"}
        <ol class="flex flex-col gap-1">
          {#each blocks as block, index (block.id)}<li>
              <button
                class="w-full truncate rounded-md px-2 py-2 text-left text-sm hover:bg-surface"
                onclick={() => document.getElementById(`block-${block.id}-content`)?.focus()}
                >{index + 1}. {blockPreviewText(block)}</button
              >
            </li>{/each}
        </ol>
      {:else}
        <ol class="flex flex-col gap-1">
          {#each blocks.filter((block) => block.type === "heading") as block, index (block.id)}<li>
              <button
                class="w-full truncate rounded-md px-2 py-2 text-left text-sm hover:bg-surface"
                style={`padding-left: ${block.level * 0.5}rem`}
                onclick={() => document.getElementById(`block-${block.id}-content`)?.focus()}
                >{blockPreviewText(block) || `Heading ${index + 1}`}</button
              >
            </li>{/each}
        </ol>
      {/if}
    </aside>
    <main class="editor-paper min-w-0">
      <div class="editor-document-heading">
        <p class="editor-kicker">{data.post.status} article</p>
        <h1>{data.post.title}</h1>
        <p class="editor-meta">
          {data.post.status} · Post #{data.post.id} · {blocks.length} blocks
        </p>
      </div>
      <div class="editor-document-divider"></div>
      {#if selectedBlockIds.length > 0}
        <div
          role="toolbar"
          aria-label="Selected block actions"
          class="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-background p-2"
        >
          <span class="px-2 text-xs text-text-muted">{selectedBlockIds.length} selected</span>
          <button
            type="button"
            class="min-h-9 rounded-md border border-border px-3 text-sm text-text hover:bg-surface"
            aria-pressed={selectedBlockIds.every((id) => flaggedBlockIds.includes(id))}
            onclick={() => {
              const allFlagged = selectedBlockIds.every((id) => flaggedBlockIds.includes(id));
              flaggedBlockIds = allFlagged
                ? flaggedBlockIds.filter((id) => !selectedBlockIds.includes(id))
                : [
                    ...flaggedBlockIds,
                    ...selectedBlockIds.filter((id) => !flaggedBlockIds.includes(id)),
                  ];
            }}
            >{selectedBlockIds.every((id) => flaggedBlockIds.includes(id))
              ? "Clear flags"
              : "Flag"}</button
          >
          <button
            type="button"
            class="min-h-9 rounded-md border border-border px-3 text-sm text-text hover:bg-surface disabled:opacity-50"
            disabled={!canGenerateProposal}
            onclick={() => {
              inspectorTab = "block";
              void generateProposal();
            }}>Ask AI on selection</button
          >
        </div>
      {/if}

      {#if passageScope !== null}
        <div
          class="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          aria-live="polite"
        >
          <span class="font-medium">Passage scope:</span>
          {#each passageScope as range (range.blockId)}
            {@const block = blocks.find((candidate) => candidate.id === range.blockId)}
            <span class="text-text-muted">“{block ? passageText(block, range) : ""}”</span>{/each}
          {#if scopeIsStale}<span class="text-error">Scope is stale — re-select the passage.</span
            >{/if}
          <button
            type="button"
            class="rounded-md border border-border px-2 py-1 text-xs text-text hover:bg-background"
            onclick={clearPassageScope}>Clear scope</button
          >
          <button
            type="button"
            class="rounded-md border border-border px-2 py-1 text-xs text-text hover:bg-background"
            onclick={() => {
              assistantModalOpen = true;
              requestAnimationFrame(() => assistantTextarea?.focus());
            }}>Ask AI</button
          >
        </div>
      {/if}

      <div class="editor-document-body">
        <div class="flex items-center justify-between gap-4">
          <p class="text-sm font-medium text-text">Body</p>
          <p class="text-sm text-text-muted" aria-live="polite">
            {editorReady ? status : "Preparing editor…"}
          </p>
        </div>

        <fieldset class="m-0 min-w-0 border-0 p-0" disabled={!editorReady} aria-busy={!editorReady}>
          <DndProvider controller={dndController} ghost={dragGhost}>
            <DndDroppable id="blocks" strategy={sortable()} class="blocks-droppable">
              <div class="mt-8 flex flex-col gap-6">
                {#each blocks as block, index (block.id)}
                  <div
                    class="block-shell relative"
                    oncontextmenu={(event) => {
                      event.preventDefault();
                      const opener =
                        event.currentTarget.querySelector<HTMLButtonElement>(
                          ".editor-block-actions",
                        );
                      assert.notNil(opener, "Block context menu must have an actions trigger");
                      openBlockActions(block.id, opener);
                    }}
                  >
                    <button
                      type="button"
                      class="absolute -left-12 top-1 z-10 inline-flex min-h-8 min-w-8 items-center justify-center rounded-full border border-border bg-background text-sm text-text-muted transition-colors hover:border-border-hover hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      aria-label={notesByBlock[block.id]
                        ? `Edit note on block ${index + 1}`
                        : `Add note to block ${index + 1}`}
                      aria-haspopup="dialog"
                      onclick={(event) => openNote(block.id, event.currentTarget)}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        class="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.7"
                        aria-hidden="true"
                      >
                        <path
                          d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-5.5A7.5 7.5 0 1 1 20 11.5Z"
                        />
                      </svg>
                      {#if notesByBlock[block.id]}
                        <span class="absolute right-0 top-0 h-2 w-2 rounded-full bg-accent"></span>
                        <span class="sr-only">Note attached</span>
                      {/if}
                    </button>
                    <button
                      type="button"
                      class="absolute -left-12 top-12 z-10 inline-flex min-h-8 min-w-8 items-center justify-center rounded-full border border-border bg-background text-base text-text-muted transition-colors hover:border-border-hover hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      aria-label={`Add paragraph below block ${index + 1}`}
                      onclick={() => insertBlock("paragraph", index)}
                    >
                      +
                    </button>
                    <DndDraggable
                      id={block.id}
                      position={index}
                      data={{ block, index }}
                      class="block-drag-overlay"
                    >
                      <span
                        class="sr-only"
                        {@attach dragLabel(`Drag block ${index + 1} to reorder`)}
                      >
                        {`Drag block ${index + 1} to reorder`}
                      </span>
                      <span class="drag-handle" data-dnd-handle aria-hidden="true">
                        <svg
                          viewBox="0 0 16 16"
                          width="16"
                          height="16"
                          fill="currentColor"
                          focusable="false"
                        >
                          <circle cx="5" cy="3" r="1.25"></circle>
                          <circle cx="11" cy="3" r="1.25"></circle>
                          <circle cx="5" cy="8" r="1.25"></circle>
                          <circle cx="11" cy="8" r="1.25"></circle>
                          <circle cx="5" cy="13" r="1.25"></circle>
                          <circle cx="11" cy="13" r="1.25"></circle>
                        </svg>
                      </span>
                    </DndDraggable>

                    <div
                      class={[
                        "block-content flex flex-col gap-3",
                        { "block-content--heading": block.type === "heading" },
                        {
                          "text-2xl font-semibold tracking-tight":
                            block.type === "heading" && block.level <= 2,
                        },
                        { "block-content--drag-source": dndController.draggedItem === block.id },
                        {
                          "border border-accent bg-surface/70 p-2": flaggedBlockIds.includes(
                            block.id,
                          ),
                        },
                      ]}
                    >
                      <div
                        class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <label class="inline-flex items-center gap-2 text-sm text-text">
                            <input
                              type="checkbox"
                              aria-label={`Select block ${index + 1} for AI rewrite`}
                              checked={selectedBlockIds.includes(block.id)}
                              onchange={() => toggleBlockSelection(block.id)}
                              disabled={!editorReady || generatingProposal || acceptingProposal}
                            />
                            <span class="sr-only">Select block {index + 1} for AI rewrite</span>
                          </label>
                          <button
                            type="button"
                            class="rounded-md border border-border px-2 py-1 text-xs text-text-muted hover:border-border-hover disabled:opacity-50"
                            aria-pressed={flaggedBlockIds.includes(block.id)}
                            onclick={() => toggleBlockFlag(block.id)}
                            disabled={!selectedBlockIds.includes(block.id) ||
                              generatingProposal ||
                              acceptingProposal}
                            >{flaggedBlockIds.includes(block.id)
                              ? "Unflag block"
                              : "Flag block"}</button
                          >

                          <label for={`block-${block.id}-type`} class="sr-only">
                            {`Block ${index + 1} type`}
                          </label>
                          <select
                            id={`block-${block.id}-type`}
                            name={`block-${block.id}-type`}
                            class="editor-block-type rounded-lg border border-border bg-background px-2 py-1 text-xs text-text outline-none transition-colors focus:border-border-hover sm:w-auto"
                            value={block.type}
                            onchange={(event) => handleBlockTypeChange(index, event)}
                          >
                            <option value="paragraph">Paragraph</option>
                            <option value="heading">Heading</option>
                            <option value="quote">Quote</option>
                            <option value="list">Unordered list</option>
                            <option value="ordered-list">Ordered list</option>
                            <option value="task-list">Task list</option>
                            <option value="code">Code</option>
                            <option value="divider">Divider</option>
                          </select>
                        </div>

                        <div class="relative self-start">
                          <button
                            type="button"
                            class="editor-block-actions inline-flex items-center rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface"
                            aria-haspopup="menu"
                            aria-expanded={openActionsBlockId === block.id}
                            aria-controls={openActionsBlockId === block.id
                              ? `block-${block.id}-actions-menu`
                              : undefined}
                            onclick={(event) => openBlockActions(block.id, event.currentTarget)}
                          >
                            {`Block ${index + 1} actions`}
                          </button>

                          {#if openActionsBlockId === block.id}
                            <div
                              id={`block-${block.id}-actions-menu`}
                              role="menu"
                              aria-label={`Block ${index + 1} actions`}
                              onkeydown={handleBlockMenuKeydown}
                              class="absolute right-0 z-10 mt-2 min-w-40 rounded-lg border border-border bg-background p-1 shadow-sm"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                class="flex w-full items-center rounded-md px-3 py-2 text-left text-sm text-text transition-colors hover:bg-surface"
                                onclick={() => {
                                  const opener = blockActionsOpener;
                                  assert.notNil(
                                    opener,
                                    "Block actions must retain their focus-return trigger",
                                  );
                                  openActionsBlockId = null;
                                  openInsertMenu(opener, index);
                                }}>Insert below</button
                              >
                              <button
                                type="button"
                                role="menuitem"
                                class="flex w-full items-center rounded-md px-3 py-2 text-left text-sm text-text transition-colors hover:bg-surface"
                                onclick={() => moveBlock(block.id, -1)}
                                disabled={index === 0}>Move up</button
                              >
                              <button
                                type="button"
                                role="menuitem"
                                class="flex w-full items-center rounded-md px-3 py-2 text-left text-sm text-text transition-colors hover:bg-surface"
                                onclick={() => moveBlock(block.id, 1)}
                                disabled={index === blocks.length - 1}>Move down</button
                              >
                              <button
                                type="button"
                                role="menuitem"
                                class="flex w-full items-center rounded-md px-3 py-2 text-left text-sm text-error transition-colors hover:bg-surface"
                                onclick={() => requestDeleteBlock(block.id)}>Delete block</button
                              >
                            </div>
                          {/if}
                        </div>
                      </div>

                      {#if notesByBlock[block.id]}
                        <button
                          type="button"
                          class="w-fit max-w-full rounded-lg border-l-4 border-accent bg-surface px-3 py-1.5 text-left text-sm text-text transition-colors hover:bg-surface/70 focus-visible:outline-2 focus-visible:outline-accent"
                          aria-label={`Edit note on block ${index + 1}`}
                          aria-haspopup="dialog"
                          onclick={(event) => openNote(block.id, event.currentTarget)}
                        >
                          <span class="font-medium">Note:</span>
                          <span class="text-text-muted">{notesByBlock[block.id].text}</span>
                        </button>
                      {/if}

                      {#if block.type === "heading"}
                        <label class="text-sm"
                          >Heading level
                          <select
                            value={block.level}
                            onchange={(event) => {
                              const target = event.currentTarget;
                              const level = Number(target.value);
                              if (level >= 1 && level <= 6) {
                                recordHistory(`heading-level:${block.id}`);
                                blocks = blocks.map((entry) =>
                                  entry.id === block.id && entry.type === "heading"
                                    ? { ...entry, level: level as 1 | 2 | 3 | 4 | 5 | 6 }
                                    : entry,
                                );
                              }
                              scheduleSave();
                            }}
                            >{#each [1, 2, 3, 4, 5, 6] as level}<option value={level}
                                >H{level}</option
                              >{/each}</select
                          >
                        </label>
                      {/if}
                      {#if block.type === "task-list" && editingBlockId !== block.id}
                        <div
                          role="button"
                          tabindex="0"
                          aria-label={`Edit block ${index + 1} content`}
                          class="paper-block cursor-text rounded-md px-2 py-1 outline-none focus-visible:outline-2 focus-visible:outline-accent"
                          onclick={() => startEditing(block.id)}
                          onkeydown={(event) => {
                            if (event.target !== event.currentTarget) return;
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              startEditing(block.id);
                            }
                          }}
                        >
                          <ul class="flex flex-col gap-1 leading-7">
                            {#each block.items as item, taskIndex}<li
                                class="flex items-center gap-2"
                              >
                                <input
                                  type="checkbox"
                                  checked={item.checked}
                                  aria-label={`Task ${taskIndex + 1} complete`}
                                  onclick={(event) => event.stopPropagation()}
                                  onchange={(event) => {
                                    const checked = event.currentTarget.checked;
                                    flaggedBlockIds = flaggedBlockIds.filter(
                                      (id) => id !== block.id,
                                    );
                                    recordHistory(`task:${block.id}:${taskIndex}`);
                                    blocks = blocks.map((entry) =>
                                      entry.id === block.id && entry.type === "task-list"
                                        ? {
                                            ...entry,
                                            items: entry.items.map((row, rowIndex) =>
                                              rowIndex === taskIndex ? { ...row, checked } : row,
                                            ),
                                          }
                                        : entry,
                                    );
                                    scheduleSave();
                                  }}
                                /><span class={item.checked ? "text-text-muted line-through" : ""}
                                  >{@render renderedSegments(item.text)}</span
                                >
                              </li>{/each}
                          </ul>
                        </div>
                      {/if}
                      {#if block.type === "table"}
                        <div class="overflow-x-auto rounded-lg border border-border">
                          <table class="w-full border-collapse text-sm">
                            <thead>
                              <tr>
                                {#each block.header as cell, cellIndex (cellIndex)}<th
                                    class="border-b border-border bg-surface p-2 text-left font-semibold"
                                    ><input
                                      type="text"
                                      class="w-full bg-transparent outline-none"
                                      aria-label={`Table header cell ${cellIndex + 1}`}
                                      value={serializeSegments(cell)}
                                      oninput={(event) =>
                                        updateTableCell(
                                          block.id,
                                          0,
                                          cellIndex,
                                          event.currentTarget.value,
                                          true,
                                        )}
                                    /></th
                                  >{/each}
                              </tr>
                            </thead>
                            <tbody>
                              {#each block.rows as row, rowIndex (rowIndex)}<tr>
                                  {#each row as cell, cellIndex (cellIndex)}<td
                                      class="border-b border-border p-2"
                                      ><input
                                        type="text"
                                        class="w-full bg-transparent outline-none"
                                        aria-label={`Table row ${rowIndex + 1} cell ${cellIndex + 1}`}
                                        value={serializeSegments(cell)}
                                        oninput={(event) =>
                                          updateTableCell(
                                            block.id,
                                            rowIndex,
                                            cellIndex,
                                            event.currentTarget.value,
                                            false,
                                          )}
                                      /></td
                                    >{/each}
                                  <td class="border-b border-border p-2"
                                    ><button
                                      type="button"
                                      class="text-xs text-error"
                                      disabled={block.rows.length <= 1}
                                      onclick={() => removeTableRow(block.id, rowIndex)}
                                      >Remove row</button
                                    ></td
                                  >
                                </tr>{/each}
                            </tbody>
                          </table>
                        </div>
                        <button
                          type="button"
                          class="mt-2 inline-flex min-h-10 items-center rounded-lg border border-border px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface"
                          onclick={() => addTableRow(block.id)}>Add row</button
                        >
                      {:else if block.type === "image" && editingBlockId !== block.id}
                        <div
                          role="button"
                          tabindex="0"
                          aria-label={`Edit block ${index + 1} content`}
                          class="paper-block cursor-text rounded-lg border border-dashed border-border bg-surface/50 p-4 text-sm outline-none focus-visible:outline-2 focus-visible:outline-accent"
                          onclick={() => startEditing(block.id)}
                          onkeydown={(event) => {
                            if (event.target !== event.currentTarget) return;
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              startEditing(block.id);
                            }
                          }}
                        >
                          <p class="font-medium">{block.alt || "Image"}</p>
                          <p class="text-text-muted">{block.url || "No URL set"}</p>
                        </div>
                      {:else if block.type === "image"}
                        <div class="flex flex-col gap-2">
                          <label class="grid gap-1 text-xs text-text-muted"
                            >Alt text<input
                              type="text"
                              class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
                              value={block.alt}
                              oninput={(event) =>
                                updateImageField(block.id, "alt", event.currentTarget.value)}
                            /></label
                          >
                          <label class="grid gap-1 text-xs text-text-muted"
                            >Image URL<input
                              type="url"
                              class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
                              value={block.url}
                              oninput={(event) =>
                                updateImageField(block.id, "url", event.currentTarget.value)}
                            /></label
                          >
                          <button
                            type="button"
                            class="inline-flex min-h-10 items-center justify-center rounded-lg border border-border px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface"
                            onclick={stopEditing}>Done</button
                          >
                        </div>
                      {:else if block.type === "divider"}<hr
                          class="border-border"
                        />{:else if editingBlockId !== block.id}
                        <div
                          role="button"
                          tabindex="0"
                          aria-label={`Edit block ${index + 1} content`}
                          class="paper-block cursor-text rounded-md px-2 py-1 outline-none focus-visible:outline-2 focus-visible:outline-accent"
                          onclick={() => startEditing(block.id)}
                          onkeydown={(event) => {
                            if (event.target !== event.currentTarget) return;
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              startEditing(block.id);
                            }
                          }}
                        >
                          {#if block.type === "heading"}
                            <svelte:element
                              this={`h${block.level}`}
                              class={headingClass(block.level)}
                              >{#if blockPlainText(block).trim() === ""}<span
                                  class="text-text-muted italic">Click to write…</span
                                >{:else}{@render renderedSegments(
                                  block.segments,
                                )}{/if}</svelte:element
                            >
                          {:else if block.type === "quote"}
                            <blockquote class="border-l-4 border-border pl-4 italic leading-7">
                              {#if blockPlainText(block).trim() === ""}<span class="text-text-muted"
                                  >Click to write…</span
                                >{:else}{@render renderedSegments(block.segments)}{/if}
                            </blockquote>
                          {:else if block.type === "list"}
                            <ul class="list-disc pl-6 leading-7">
                              {#each block.items as item, itemIndex (itemIndex)}<li>
                                  {@render renderedSegments(item)}
                                </li>{/each}
                            </ul>
                          {:else if block.type === "ordered-list"}
                            <ol class="list-decimal pl-6 leading-7">
                              {#each block.items as item, itemIndex (itemIndex)}<li>
                                  {@render renderedSegments(item)}
                                </li>{/each}
                            </ol>
                          {:else if block.type === "code"}
                            <pre
                              class="overflow-x-auto rounded-lg bg-surface p-3 font-mono text-sm"><code
                                >{block.text || "Code block — click to edit"}</code
                              ></pre>
                          {:else if blockPlainText(block).trim() === ""}
                            <span class="text-text-muted italic">Click to write…</span>
                          {:else}
                            <p class="leading-7">{@render renderedSegments(block.segments)}</p>
                          {/if}
                        </div>
                      {:else}
                        <label for={`block-${block.id}-content`} class="sr-only">
                          {`Block ${index + 1} content`}
                        </label>
                        <div
                          class="flex flex-wrap items-center gap-1"
                          role="toolbar"
                          aria-label={`Inline formatting for block ${index + 1}`}
                        >
                          <button
                            type="button"
                            aria-label="Bold"
                            class="min-h-8 rounded-md border border-border px-2 text-sm font-bold text-text hover:bg-surface"
                            onclick={() => applyMarkToBlock(index, { kind: "bold" })}>B</button
                          >
                          <button
                            type="button"
                            aria-label="Italic"
                            class="min-h-8 rounded-md border border-border px-2 text-sm italic text-text hover:bg-surface"
                            onclick={() => applyMarkToBlock(index, { kind: "italic" })}>I</button
                          >
                          <button
                            type="button"
                            aria-label="Strikethrough"
                            class="min-h-8 rounded-md border border-border px-2 text-sm text-text hover:bg-surface"
                            onclick={() => applyMarkToBlock(index, { kind: "strike" })}
                            ><s>S</s></button
                          >
                          <button
                            type="button"
                            aria-label="Inline code"
                            class="min-h-8 rounded-md border border-border px-2 font-mono text-sm text-text hover:bg-surface"
                            onclick={() => applyMarkToBlock(index, { kind: "code" })}>code</button
                          >
                          <input
                            type="url"
                            aria-label="Link URL"
                            bind:value={linkUrlDraft}
                            placeholder="https://…"
                            class="min-h-8 rounded-md border border-border bg-background px-2 text-sm text-text"
                          />
                          <button
                            type="button"
                            class="min-h-8 rounded-md border border-border px-2 text-sm text-text hover:bg-surface"
                            onclick={() => {
                              if (linkUrlDraft.trim())
                                applyMarkToBlock(index, {
                                  kind: "link",
                                  value: linkUrlDraft.trim(),
                                });
                            }}>Link</button
                          >
                          <select
                            aria-label="Text colour"
                            class="min-h-8 rounded-md border border-border bg-background px-2 text-sm text-text"
                            onchange={(event) => {
                              const value = event.currentTarget.value;
                              event.currentTarget.value = "";
                              if (value) applyMarkToBlock(index, { kind: "color", value });
                            }}
                            ><option value="">Colour</option><option value="#b91c1c">Red</option
                            ><option value="#15803d">Green</option><option value="#1d4ed8"
                              >Blue</option
                            ><option value="#b45309">Amber</option></select
                          >
                          <select
                            aria-label="Background colour"
                            class="min-h-8 rounded-md border border-border bg-background px-2 text-sm text-text"
                            onchange={(event) => {
                              const value = event.currentTarget.value;
                              event.currentTarget.value = "";
                              if (value) applyMarkToBlock(index, { kind: "background", value });
                            }}
                            ><option value="">Background</option><option value="#fef08a"
                              >Yellow</option
                            ><option value="#bbf7d0">Green tint</option><option value="#dbeafe"
                              >Blue tint</option
                            ><option value="#fecaca">Red tint</option></select
                          >
                          <button
                            type="button"
                            class="min-h-8 rounded-md border border-border px-2 text-sm text-text hover:bg-surface"
                            onclick={stopEditing}>Done</button
                          >
                        </div>
                        <div class="relative">
                          <textarea
                            id={`block-${block.id}-content`}
                            name={`block-${block.id}-content`}
                            rows={3}
                            class="editor-block-input w-full resize-none overflow-hidden rounded-lg border border-border bg-background px-3 py-2 text-text outline-none transition-colors focus:border-border-hover"
                            value={blockSourceText(block)}
                            use:autogrow={blockSourceText(block)}
                            role={slashMenuBlockId === block.id ? "combobox" : undefined}
                            aria-haspopup={slashMenuBlockId === block.id ? "listbox" : undefined}
                            aria-expanded={slashMenuBlockId === block.id ? "true" : undefined}
                            aria-controls={slashMenuBlockId === block.id
                              ? `slash-menu-${block.id}`
                              : undefined}
                            aria-activedescendant={slashMenuBlockId === block.id
                              ? `slash-command-${slashActiveIndex}`
                              : undefined}
                            onkeydown={(event) => handleBlockKeydown(event, index, block)}
                            oninput={(event) => handleBlockInput(index, event)}
                            onselect={(event) => handleBlockSelection(index, event)}
                            onkeyup={(event) => handleBlockSelection(index, event)}
                            onmouseup={(event) => handleBlockSelection(index, event)}></textarea>
                          {#if slashMenuBlockId === block.id}
                            <div
                              id={`slash-menu-${block.id}`}
                              role="listbox"
                              aria-label="Insert block type"
                              class="absolute left-2 top-full z-20 grid min-w-48 gap-1 rounded-lg border border-border bg-background p-2 shadow-lg"
                            >
                              {#each insertCommands as command, commandIndex (command.type)}
                                <button
                                  id={`slash-command-${commandIndex}`}
                                  type="button"
                                  role="option"
                                  aria-selected={slashActiveIndex === commandIndex}
                                  class="rounded-md px-3 py-2 text-left text-sm text-text aria-selected:bg-surface hover:bg-surface"
                                  onclick={() => {
                                    updateBlockType(index, command.type);
                                    slashMenuBlockId = null;
                                  }}>{command.label}</button
                                >
                              {/each}
                            </div>
                          {/if}
                        </div>
                      {/if}

                      {#if pendingDeleteBlockId === block.id}
                        <div
                          class="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background px-3 py-2"
                        >
                          <p class="text-sm text-text">Delete block?</p>
                          <button
                            type="button"
                            class="inline-flex items-center rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text transition-colors hover:border-border-hover"
                            onclick={cancelDeleteBlock}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            class="inline-flex items-center rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium text-error transition-colors hover:border-border-hover hover:bg-surface"
                            onclick={() => confirmDeleteBlock(block.id)}
                          >
                            Delete
                          </button>
                        </div>
                      {/if}
                    </div>
                  </div>
                {/each}
              </div>
            </DndDroppable>
          </DndProvider>

          <div class="relative mt-6 flex gap-2">
            <button
              type="button"
              class="inline-flex min-h-10 items-center rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              aria-haspopup="listbox"
              aria-expanded={insertMenuOpen}
              aria-controls={insertMenuOpen ? "insert-block-menu" : undefined}
              onclick={(event) => openInsertMenu(event.currentTarget, blocks.length - 1)}
              >Insert block</button
            >
            <button
              type="button"
              class="inline-flex min-h-10 items-center rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface"
              onclick={addBlock}>Add block at end</button
            >
            {#if insertMenuOpen}
              <div
                id="insert-block-menu"
                bind:this={insertMenuList}
                role="listbox"
                tabindex="0"
                aria-label={insertMenuIndex === blocks.length - 1
                  ? "Insert block at end of article"
                  : "Insert block below selected block"}
                aria-activedescendant={`insert-command-${slashActiveIndex}`}
                onkeydown={handleInsertMenuKeydown}
                class="absolute left-0 top-full z-20 mt-2 grid min-w-48 gap-1 rounded-lg border border-border bg-background p-2 shadow-lg focus-visible:outline-2 focus-visible:outline-accent"
              >
                {#each insertCommands as command, commandIndex (command.type)}
                  <button
                    id={`insert-command-${commandIndex}`}
                    type="button"
                    role="option"
                    aria-selected={slashActiveIndex === commandIndex}
                    class="rounded-md px-3 py-2 text-left text-sm text-text aria-selected:bg-surface hover:bg-surface"
                    onclick={() => insertBlock(command.type, insertMenuIndex)}
                    >{command.label}</button
                  >
                {/each}
              </div>
            {/if}
          </div>
        </fieldset>
      </div>
      {#if selectionBar !== null}
        <div
          class="fixed z-50 flex flex-wrap items-center gap-1 rounded-lg border border-border bg-background p-1 shadow-lg"
          style="top: {selectionBar.top}px; left: {selectionBar.left}px"
          role="toolbar"
          aria-label="Selection actions"
        >
          <button
            type="button"
            aria-label="Bold"
            class="min-h-8 rounded-md border border-border px-2 text-sm font-bold text-text hover:bg-surface"
            onclick={() => applyMarkToBlock(selectionBar.blockIndex, { kind: "bold" })}>B</button
          >
          <button
            type="button"
            aria-label="Italic"
            class="min-h-8 rounded-md border border-border px-2 text-sm italic text-text hover:bg-surface"
            onclick={() => applyMarkToBlock(selectionBar.blockIndex, { kind: "italic" })}>I</button
          >
          <button
            type="button"
            aria-label="Strikethrough"
            class="min-h-8 rounded-md border border-border px-2 text-sm text-text hover:bg-surface"
            onclick={() => applyMarkToBlock(selectionBar.blockIndex, { kind: "strike" })}
            ><s>S</s></button
          >
          <button
            type="button"
            aria-label="Inline code"
            class="min-h-8 rounded-md border border-border px-2 font-mono text-sm text-text hover:bg-surface"
            onclick={() => applyMarkToBlock(selectionBar.blockIndex, { kind: "code" })}>code</button
          >
          <input
            type="url"
            aria-label="Link URL"
            bind:value={linkUrlDraft}
            placeholder="https://…"
            class="min-h-8 rounded-md border border-border bg-background px-2 text-sm text-text"
          />
          <button
            type="button"
            class="min-h-8 rounded-md border border-border px-2 text-sm text-text hover:bg-surface"
            onclick={() => {
              if (linkUrlDraft.trim())
                applyMarkToBlock(selectionBar.blockIndex, {
                  kind: "link",
                  value: linkUrlDraft.trim(),
                });
            }}>Link</button
          >
          <select
            aria-label="Text colour"
            class="min-h-8 rounded-md border border-border bg-background px-2 text-sm text-text"
            onchange={(event) => {
              const value = event.currentTarget.value;
              event.currentTarget.value = "";
              if (value) applyMarkToBlock(selectionBar.blockIndex, { kind: "color", value });
            }}
            ><option value="">Colour</option><option value="#b91c1c">Red</option><option
              value="#15803d">Green</option
            ><option value="#1d4ed8">Blue</option><option value="#b45309">Amber</option></select
          >
          <select
            aria-label="Background colour"
            class="min-h-8 rounded-md border border-border bg-background px-2 text-sm text-text"
            onchange={(event) => {
              const value = event.currentTarget.value;
              event.currentTarget.value = "";
              if (value) applyMarkToBlock(selectionBar.blockIndex, { kind: "background", value });
            }}
            ><option value="">Background</option><option value="#fef08a">Yellow</option><option
              value="#bbf7d0">Green tint</option
            ><option value="#dbeafe">Blue tint</option><option value="#fecaca">Red tint</option
            ></select
          >
          <button
            type="button"
            class="min-h-8 rounded-md border border-border px-2 text-sm text-text hover:bg-surface"
            aria-expanded={emojiPickerOpen}
            onclick={() => (emojiPickerOpen = !emojiPickerOpen)}>😀 Emoji</button
          >
          {#if emojiPickerOpen}
            <div class="flex flex-wrap gap-1" aria-label="Emoji picker">
              {#each EMOJIS as emoji (emoji)}
                <button
                  type="button"
                  aria-label={`Insert emoji ${emoji}`}
                  class="min-h-8 rounded-md border border-border px-2 text-base hover:bg-surface"
                  onclick={() => insertEmojiAtSelection(selectionBar.blockIndex, emoji)}
                  >{emoji}</button
                >{/each}
            </div>
          {/if}
          <button
            type="button"
            class="min-h-8 rounded-md border border-border px-2 text-sm text-text hover:bg-surface"
            aria-pressed={flaggedBlockIds.includes(blocks[selectionBar.blockIndex]?.id ?? "")}
            onclick={() => {
              const blockId = blocks[selectionBar.blockIndex]?.id;
              if (!blockId) return;
              flaggedBlockIds = flaggedBlockIds.includes(blockId)
                ? flaggedBlockIds.filter((id) => id !== blockId)
                : [...flaggedBlockIds, blockId];
            }}>Flag</button
          >
          <button
            type="button"
            class="min-h-8 rounded-md border border-border px-2 text-sm text-text hover:bg-surface"
            onclick={() => {
              assistantModalOpen = true;
              requestAnimationFrame(() => assistantTextarea?.focus());
            }}>Ask AI</button
          >
        </div>
      {/if}
    </main>
    {#if assistantModalOpen}
      <div
        class="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4"
        onclick={() => (assistantModalOpen = false)}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AI assistant"
          class="mt-16 flex w-full max-w-lg flex-col gap-3 rounded-xl border border-border bg-background p-4"
          onclick={(event) => event.stopPropagation()}
        >
          <div class="flex items-center justify-between">
            <h2 class="font-semibold">AI assistant</h2>
            <button
              type="button"
              class="rounded-md border border-border px-2 py-1 text-sm text-text hover:bg-surface"
              onclick={() => (assistantModalOpen = false)}>Close</button
            >
          </div>
          {#if passageScope !== null}
            <p class="text-sm text-text-muted">
              Scope: {#each passageScope as range (range.blockId)}
                {@const block = blocks.find((candidate) => candidate.id === range.blockId)}
                “{block ? passageText(block, range) : ""}”{/each}
            </p>
          {/if}
          <label class="grid gap-1 text-xs text-text-muted"
            >Instruction
            <textarea
              bind:this={assistantTextarea}
              bind:value={instruction}
              rows={3}
              class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
              placeholder="What should change?"></textarea></label
          >
          {#if proposalError}<p class="text-sm text-error" role="alert">{proposalError}</p>{/if}
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="inline-flex min-h-10 items-center rounded-lg border border-border px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface"
              disabled={!canGenerateFromScope}
              onclick={() => void generateProposal()}>Generate proposal</button
            >
            {#if proposal !== null}
              <button
                type="button"
                class="inline-flex min-h-10 items-center rounded-lg border border-border px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface"
                disabled={!canAcceptProposal}
                onclick={() => void acceptProposal()}>Accept</button
              >
              <button
                type="button"
                class="inline-flex min-h-10 items-center rounded-lg border border-border px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface"
                onclick={rejectProposal}>Reject</button
              >
            {/if}
          </div>
          {#if proposal !== null}
            <div class="flex flex-col gap-2 text-sm">
              {#each proposal.changes as change (change.blockId)}
                <div class="rounded-lg border border-border p-3">
                  <p class="text-text-muted">Before: {change.beforeText}</p>
                  <p>After: {change.afterText}</p>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      </div>
    {/if}
    <aside
      bind:this={inspectorAside}
      class={[
        "z-40 flex flex-col gap-4 rounded-xl border border-border bg-background p-4",
        openDrawer === "inspector"
          ? "fixed inset-y-0 right-0 w-80 overflow-y-auto rounded-none shadow-xl min-[1360px]:static min-[1360px]:sticky min-[1360px]:top-[5.125rem] min-[1360px]:max-h-[calc(100dvh-6.375rem)] min-[1360px]:overflow-y-auto min-[1360px]:w-auto min-[1360px]:rounded-xl min-[1360px]:shadow-none"
          : "hidden min-[1360px]:flex min-[1360px]:sticky min-[1360px]:top-[5.125rem] min-[1360px]:max-h-[calc(100dvh-6.375rem)] min-[1360px]:overflow-y-auto",
      ]}
      aria-label="Inspector"
    >
      <h2 class="font-semibold">Inspector</h2>
      <div class="grid grid-cols-2 gap-1" role="tablist" aria-label="Inspector">
        <button
          role="tab"
          aria-selected={inspectorTab === "page"}
          class="rounded-md px-3 py-2 text-sm aria-selected:bg-surface"
          onclick={() => (inspectorTab = "page")}>Page</button
        >
        <button
          role="tab"
          aria-selected={inspectorTab === "block"}
          class="rounded-md px-3 py-2 text-sm aria-selected:bg-surface"
          onclick={() => (inspectorTab = "block")}>Block</button
        >
      </div>
      {#if inspectorTab === "page"}
        <div class="flex flex-col gap-3 text-sm">
          <form
            class="flex flex-col gap-3"
            onsubmit={(event) => {
              event.preventDefault();
              void saveMetadata();
            }}
            aria-label="Article details"
          >
            <label class="grid gap-1 text-xs text-text-muted"
              >Title<input
                class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
                bind:value={pageTitle}
                required
              /></label
            >
            <label class="grid gap-1 text-xs text-text-muted"
              >Status<select
                class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
                bind:value={pageStatus}
                ><option>Draft</option><option>In review</option><option>Ready</option></select
              ></label
            >
            <label class="grid gap-1 text-xs text-text-muted"
              >Date<input
                class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
                type="date"
                bind:value={pageDate}
                required
              /></label
            >
            <button
              type="submit"
              disabled={metadataBusy}
              class="min-h-10 rounded-md bg-accent px-3 font-semibold text-background disabled:opacity-50"
              >Save page details</button
            >
          </form>
          <p role="status" aria-live="polite" class="text-xs text-text-muted">{metadataMessage}</p>
          <div>
            <p class="text-xs text-text-muted">Post</p>
            <p>#{data.post.id}</p>
          </div>
          {#if confirmPostDelete}<div class="rounded-lg border border-border p-3">
              <p>Delete this article?</p>
              <button type="button" onclick={() => (confirmPostDelete = false)}>Cancel</button
              ><button type="button" onclick={() => void deletePost()}>Confirm delete</button>
            </div>{:else}<button
              type="button"
              class="text-left text-error"
              onclick={() => (confirmPostDelete = true)}>Delete article</button
            >{/if}
          <div>
            <p class="text-xs text-text-muted">Save status</p>
            <p aria-live="polite">{editorReady ? status : "Preparing editor…"}</p>
          </div>
          <section class="border-t border-border pt-4" aria-labelledby="article-tone-title">
            <h3 id="article-tone-title" class="font-semibold">Tone &amp; guidelines</h3>
            <p class="mt-1 text-xs text-text-muted">
              {toneOverride
                ? "Article-specific writing preferences"
                : "Using global writing preferences"}
            </p>
            <p class="mt-2 line-clamp-2 text-sm text-text-muted">{tone || "No tone set"}</p>
            <button
              type="button"
              bind:this={toneModalOpener}
              class="mt-2 min-h-10 rounded-md border border-border px-3 text-sm text-text hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              onclick={(event) => openToneModal(event.currentTarget)}
              >Edit tone &amp; guidelines</button
            >
          </section>
          {#if orphanNotes.length > 0}
            <section class="border-t border-border pt-4" aria-labelledby="orphan-notes-title">
              <h3 id="orphan-notes-title" class="font-semibold">Orphan notes</h3>
              <p class="mt-1 text-xs text-text-muted">
                These notes lost their block anchor and are kept until you remove them.
              </p>
              <ul class="mt-2 flex flex-col gap-2">
                {#each orphanNotes as note (note.id)}
                  <li
                    class="flex items-start justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <span class="text-text-muted">{note.text}</span>
                    <button
                      type="button"
                      class="shrink-0 rounded-md border border-border px-2 py-1 text-xs text-error hover:bg-surface"
                      onclick={() => void deleteNote(note.blockId)}>Delete note</button
                    >
                  </li>
                {/each}
              </ul>
            </section>
          {/if}
          <form
            class="flex flex-col gap-3 border-t border-border pt-4"
            onsubmit={saveAiSettings}
            aria-label="Article AI settings"
          >
            <h3 class="font-semibold">AI settings</h3>
            <p class="text-xs text-text-muted">
              Global defaults are inherited until article override is enabled.
            </p>
            <label class="flex min-h-11 items-center gap-2"
              ><input type="checkbox" bind:checked={aiOverride} />Use article-specific settings</label
            >
            <label class="grid gap-1 text-xs text-text-muted"
              >Route
              <select
                class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
                bind:value={aiRouteId}
                onchange={() => {
                  inspectorVerification = undefined;
                  inspectorVerificationRouteId = null;
                }}
              >
                <option value="">Use no route</option>
                {#each data.aiRoutes as route (route.id)}<option value={route.id}
                    >{route.name}{route.active ? "" : " (inactive)"}</option
                  >{/each}
              </select>
            </label>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="min-h-10 rounded-md border border-border px-3 text-sm text-text hover:bg-surface"
                disabled={!aiRouteId || inspectorVerification?.status === "pending"}
                onclick={() => void verifyInspectorRoute()}
                >{inspectorVerification?.status === "pending"
                  ? "Verifying…"
                  : "Verify route"}</button
              >
              {#if inspectorVerification?.status === "verified"}
                <span class="text-xs text-text-muted">Live ACP discovery complete.</span>
              {:else if inspectorVerification?.status === "unverified"}
                <span class="text-xs text-text-muted"
                  >Unverified: {inspectorVerification.message}</span
                >
              {/if}
            </div>
            <label class="grid gap-1 text-xs text-text-muted"
              >Model
              {#if inspectorVerification?.status === "verified" && inspectorVerification.models.length > 0}
                <select
                  class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
                  bind:value={aiModel}
                >
                  {#each inspectorVerification.models as model (model)}<option value={model}
                      >{model}</option
                    >{/each}
                </select>
              {:else}
                <input
                  class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
                  bind:value={aiModel}
                />
                <span class="text-xs text-text-muted">Unverified model value</span>
              {/if}
            </label>
            <label class="grid gap-1 text-xs text-text-muted"
              >Thinking
              {#if inspectorVerification?.status === "verified" && inspectorVerification.thinking.length > 0}
                <select
                  class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
                  bind:value={aiThinking}
                >
                  {#each inspectorVerification.thinking as level (level)}<option value={level}
                      >{level}</option
                    >{/each}
                </select>
              {:else}
                <input
                  class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
                  bind:value={aiThinking}
                />
                <span class="text-xs text-text-muted">Unverified thinking value</span>
              {/if}
            </label>
            <label class="grid gap-1 text-xs text-text-muted"
              >Mode<input
                class="min-h-10 rounded-md border border-border bg-background px-2 text-sm text-text"
                bind:value={aiMode}
              /></label
            >
            <button
              type="submit"
              disabled={savingAiSettings}
              class="min-h-10 rounded-md bg-accent px-3 font-semibold text-background disabled:opacity-50"
              >Save article settings</button
            >
            <p class="text-xs text-text-muted" role="status" aria-live="polite">
              {aiSettingsStatus}
            </p>
            <p class="text-xs text-text-muted">
              The selected model is sent to the ACP peer; thinking and mode are sent as steering
              guidance. ACP route capability discovery remains live in Settings.
            </p>
          </form>
          <a href="/posts" class="text-accent underline-offset-4 hover:underline">Back to posts</a>
        </div>
      {:else}
        <div class="rounded-xl border border-border bg-background p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="text-sm font-medium text-text">AI rewrite proposal</p>
              <p class="text-sm text-text-muted">
                Select blocks, request a proposal, then review before applying.
              </p>
            </div>
            <p class="text-sm text-text-muted" aria-live="polite">
              Selected: {selectedBlockIds.length} block{selectedBlockIds.length === 1 ? "" : "s"}
            </p>
          </div>

          {#if selectedBlockIds.length > 0}
            <ul
              class="mt-3 flex flex-col gap-1 text-xs text-text-muted"
              aria-label="Selected review blocks"
            >
              {#each selectedReviewBlocks(blocks, selectedBlockIds) as block (block.id)}
                <li
                  class="flex items-start justify-between gap-2 rounded-md border border-border px-2 py-1.5"
                >
                  <span class="min-w-0"
                    >Block {blocks.findIndex((entry) => entry.id === block.id) + 1}: {blockPreviewText(
                      block,
                    )}</span
                  >
                  {#if flaggedBlockIds.includes(block.id)}<span
                      class="shrink-0 font-medium text-accent">Flagged</span
                    >{/if}
                </li>
              {/each}
            </ul>
          {:else}
            <p class="mt-3 text-xs text-text-muted">
              No blocks selected. Select blocks in the editor to define review scope.
            </p>
          {/if}

          <div class="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              class="inline-flex items-center rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface disabled:opacity-50"
              onclick={selectAllBlocks}
              disabled={!editorReady ||
                blocks.length === 0 ||
                generatingProposal ||
                acceptingProposal}
            >
              Select all
            </button>
            <button
              type="button"
              class="inline-flex items-center rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface disabled:opacity-50"
              onclick={selectNoBlocks}
              disabled={!editorReady ||
                selectedBlockIds.length === 0 ||
                generatingProposal ||
                acceptingProposal}
            >
              Select none
            </button>
          </div>

          <div class="mt-4 flex flex-col gap-2">
            <label for="proposal-instruction" class="text-sm font-medium text-text"
              >Instruction</label
            >
            <textarea
              id="proposal-instruction"
              name="proposal-instruction"
              aria-label="Instruction"
              class="min-h-24 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-text outline-none transition-colors focus:border-border-hover"
              placeholder="Describe how the selected blocks should be rewritten"
              value={instruction}
              oninput={(event) => {
                const target = event.currentTarget;
                if (target instanceof HTMLTextAreaElement) instruction = target.value;
              }}
              disabled={!editorReady || generatingProposal || acceptingProposal}></textarea>
          </div>

          <div class="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              class="inline-flex items-center rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-text transition-colors hover:border-border-hover disabled:opacity-50"
              onclick={generateProposal}
              disabled={!canGenerateProposal}
            >
              {generatingProposal ? "Rewriting…" : "Rewrite selected blocks"}
            </button>
            {#if !editorReady}
              <p class="text-sm text-text-muted">Preparing editor…</p>
            {:else if proposal}
              <p class="text-sm text-text-muted">
                Review the active proposal before generating another.
              </p>
            {:else if selectedBlockIds.length > 0 && !selectedBlocksHaveText}
              <p class="text-sm text-text-muted" role="status">
                Select at least one block with text to generate a proposal.
              </p>
            {:else if hasUnsavedChanges || saveInFlight || saveQueued || status !== "Saved"}
              <p class="text-sm text-text-muted">Save changes before generating a proposal.</p>
            {/if}
          </div>

          {#if proposalError}
            <p class="mt-3 text-sm text-error" role="status" aria-live="polite">
              {proposalError}
            </p>
          {/if}
        </div>

        {#if proposal}
          <section class="flex flex-col gap-4" aria-label="AI proposal">
            <div>
              <h3 class="font-semibold">Proposal — not applied</h3>
              <p class="text-sm text-text-muted">
                Review proposed text before applying it. Nothing is saved until you accept.
              </p>
            </div>
            <p class="text-xs text-text-muted">
              Scope: {proposal.selectedBlockIds.length} block{proposal.selectedBlockIds.length === 1
                ? ""
                : "s"}
            </p>
            {#if proposalIsStale}<p class="text-sm text-error" role="status">
                Proposal is stale because the document changed. Reject it and generate a new
                proposal.
              </p>{/if}
            <div class="flex gap-2">
              <button
                type="button"
                class="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-background disabled:opacity-50"
                onclick={acceptProposal}
                disabled={!canAcceptProposal}>{acceptingProposal ? "Accepting…" : "Accept"}</button
              >
              <button
                type="button"
                class="rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-50"
                onclick={rejectProposal}
                disabled={acceptingProposal}>Reject</button
              >
            </div>
            {#each proposal.changes as change, changeIndex (change.blockId)}
              <article class="rounded-lg border border-border bg-surface/50 p-3">
                <p class="text-sm font-medium">
                  Block {blocks.findIndex((block) => block.id === change.blockId) >= 0
                    ? blocks.findIndex((block) => block.id === change.blockId) + 1
                    : changeIndex + 1} ({change.type})
                </p>
                <div class="mt-3 grid gap-3">
                  <div>
                    <p class="text-xs font-medium uppercase text-text-muted">Current</p>
                    <pre
                      class="mt-1 whitespace-pre-wrap rounded-md border border-border bg-background p-3 text-sm">{change.beforeText}</pre>
                  </div>
                  <div>
                    <p class="text-xs font-medium uppercase text-text-muted">Proposed</p>
                    <pre
                      class="mt-1 whitespace-pre-wrap rounded-md border border-border bg-background p-3 text-sm">{change.afterText}</pre>
                  </div>
                </div>
              </article>
            {/each}
          </section>
        {/if}
      {/if}
    </aside>
  </div>
  <div class="mt-4 min-[1360px]:hidden">
    <a href="/posts" class="text-sm text-accent underline-offset-4 hover:underline">Back to posts</a
    >
  </div>
  {#if toneModalOpen}
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4"
      role="presentation"
      onclick={(event) => {
        if (event.target === event.currentTarget) closeToneModal();
      }}
      onkeydown={handleToneModalKeydown}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="tone-modal-title"
        class="w-full max-w-xl rounded-xl border border-border bg-background p-6 shadow-xl"
      >
        <header class="flex items-start justify-between gap-4">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-text-muted">
              Article settings
            </p>
            <h2 id="tone-modal-title" class="mt-1 text-xl font-semibold text-text">
              Tone &amp; guidelines
            </h2>
          </div>
          <button
            type="button"
            class="rounded-md px-2 py-1 text-text-muted hover:bg-surface hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
            aria-label="Close tone settings"
            onclick={closeToneModal}>×</button
          >
        </header>
        <label class="mt-5 flex min-h-11 items-center gap-2 text-sm text-text">
          <input type="checkbox" bind:checked={toneOverride} />Use article-specific tone and
          guidelines
        </label>
        <p class="mt-1 text-xs text-text-muted">When off, the saved global preferences are used.</p>
        <div class="mt-4 flex flex-wrap items-center gap-2">
          <span class="text-sm text-text">Presets:</span>
          {#each TONE_PRESETS as preset (preset.label)}
            <button
              type="button"
              class="min-h-9 rounded-md border border-border px-3 text-sm text-text hover:bg-surface"
              onclick={() => {
                tone = preset.tone;
                guidelines = preset.guidelines;
              }}>{preset.label}</button
            >{/each}
        </div>
        <label class="mt-4 grid gap-1 text-sm font-medium text-text" for="article-tone-field">
          Tone
          <textarea
            id="article-tone-field"
            bind:this={toneModalInput}
            bind:value={tone}
            rows="3"
            class="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          ></textarea>
        </label>
        <label class="mt-4 grid gap-1 text-sm font-medium text-text" for="article-guidelines-field">
          Guidelines
          <textarea
            id="article-guidelines-field"
            bind:value={guidelines}
            rows="5"
            class="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          ></textarea>
        </label>
        <p class="mt-2 text-sm text-text-muted" role="status" aria-live="polite">
          {aiSettingsStatus}
        </p>
        <footer class="mt-5 flex flex-wrap justify-between gap-2">
          <button
            type="button"
            class="rounded-lg border border-border px-3 py-2 text-sm text-text hover:bg-surface"
            onclick={() => {
              toneOverride = false;
              tone = data.globalAiSettings.tone;
              guidelines = data.globalAiSettings.guidelines;
            }}>Reset to global defaults</button
          >
          <div class="flex gap-2">
            <button
              type="button"
              class="rounded-lg border border-border px-3 py-2 text-sm text-text hover:bg-surface"
              onclick={closeToneModal}>Cancel</button
            >
            <button
              type="button"
              class="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-background disabled:opacity-50"
              disabled={savingAiSettings}
              onclick={() => void saveToneSettings()}>Save tone &amp; guidelines</button
            >
          </div>
        </footer>
      </section>
    </div>
  {/if}
  {#if noteModalBlockId && noteBlock}
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4">
      <div
        id="note-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="note-modal-title"
        class="w-full max-w-xl rounded-xl border border-border bg-background p-6 shadow-xl"
      >
        <header class="flex items-start justify-between gap-4">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-text-muted">User note</p>
            <h2 id="note-modal-title" class="mt-1 text-xl font-semibold text-text">Block note</h2>
          </div>
          <button
            type="button"
            class="rounded-md px-2 py-1 text-text-muted hover:bg-surface hover:text-text"
            aria-label="Close note"
            onclick={() => closeNote()}>×</button
          >
        </header>
        <blockquote class="mt-5 border-l-2 border-border pl-3 text-sm text-text-muted">
          {blockPreviewText(noteBlock)}
        </blockquote>
        <label for="note-modal-text" class="mt-5 block text-sm font-medium text-text"
          >Your note</label
        >
        <textarea
          id="note-modal-text"
          bind:this={noteTextarea}
          bind:value={noteDraft}
          rows="5"
          maxlength="10000"
          aria-describedby="note-modal-status"
          class="mt-2 w-full resize-y rounded-lg border border-border bg-background p-3 text-text outline-none focus:border-border-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        ></textarea>
        <p id="note-modal-status" class="mt-2 min-h-5 text-sm text-text-muted" aria-live="polite">
          {noteStatus || (noteDirty ? "Unsaved changes" : "Notes stay attached to this block.")}
        </p>
        <footer class="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            {#if notesByBlock[noteModalBlockId]}
              <button
                type="button"
                class="rounded-lg px-3 py-2 text-sm text-error hover:bg-surface"
                disabled={noteBusy}
                onclick={() => deleteNote(noteModalBlockId)}>Delete note</button
              >
            {/if}
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              class="rounded-lg border border-border px-3 py-2 text-sm text-text hover:bg-surface"
              disabled={noteBusy}
              onclick={() => closeNote()}>Cancel</button
            >
            <button
              type="button"
              class="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-background disabled:opacity-50"
              disabled={noteBusy || !noteDraft.trim() || !noteDirty}
              onclick={saveNote}>Save note</button
            >
          </div>
        </footer>
      </div>
    </div>
  {/if}
</section>

<style>
  :global(.blocks-droppable) {
    min-height: 0;
  }

  .block-shell {
    position: relative;
  }

  /*
    Library adapter: the DndDraggable outer slot is registered/measured by the
    library, so it must cover the full normal-flow block shell. The inner
    .dnd-draggable is the role=button + keyboard sensor target and the ghost
    source element, so it must also cover the same full block. Both are
    pointer-events:none overlays; only the named handle is interactive for
    pointer/touch. Textareas/actions remain normal-flow siblings outside the
    draggable, preventing nested interactive controls and preserving touch
    selection/scroll.
  */
  :global(.block-shell > .dnd-slot) {
    position: absolute !important;
    inset: 0 !important;
    margin: 0 !important;
    pointer-events: none;
    z-index: 1;
  }

  :global(.block-shell .block-drag-overlay) {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: -2.5rem;
    width: calc(100% + 2.5rem);
    height: 100%;
    display: block;
    pointer-events: none;
    touch-action: none;
  }

  :global(.block-shell .block-drag-overlay:focus-visible) {
    outline: 2px solid currentColor;
    outline-offset: 2px;
    border-radius: 0.75rem;
  }

  .drag-handle {
    position: absolute;
    top: 0.5rem;
    left: 0.25rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    border: 1px solid var(--color-border, #d4d4d8);
    border-radius: 0.5rem;
    background: var(--color-background, #fff);
    color: var(--color-text-muted, #71717a);
    pointer-events: auto;
    touch-action: none;
  }

  @media (max-width: 640px) {
    :global(.block-shell .block-drag-overlay) {
      top: -2.25rem;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      height: calc(100% + 2.25rem);
    }

    /* Keep the floating grip fully inside the clear strip above the block so
       it never touches the Body header or save-status line. */
    .drag-handle {
      left: auto;
      right: 0.5rem;
      top: 0.5rem;
    }
  }

  .block-content {
    position: relative;
    z-index: 2;
  }

  .block-content--drag-source {
    opacity: 0.35;
  }

  .drag-ghost {
    height: 100%;
    width: calc(100% - 2.5rem);
    margin-left: 2.5rem;
    overflow: hidden;
    border: 1px solid var(--color-border, #d4d4d8);
    border-radius: 0.75rem;
    background: var(--color-background, #fff);
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.12);
    padding: 0.75rem 1rem;
  }

  @media (max-width: 640px) {
    .drag-ghost {
      width: 100%;
      margin-left: 0;
      margin-top: 2.25rem;
      height: calc(100% - 2.25rem);
    }
  }

  .drag-ghost-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
    font-size: 0.75rem;
    color: var(--color-text-muted, #71717a);
  }

  .drag-ghost-badge {
    border: 1px solid var(--color-border, #d4d4d8);
    border-radius: 999px;
    padding: 0.125rem 0.5rem;
    color: var(--color-text, #18181b);
    background: var(--color-surface, #fafafa);
  }

  .drag-ghost-text {
    margin: 0;
    font-size: 0.875rem;
    line-height: 1.4;
    color: var(--color-text, #18181b);
    white-space: pre-wrap;
  }
</style>
