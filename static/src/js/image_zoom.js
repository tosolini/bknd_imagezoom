/** @odoo-module */

import { onMounted } from "@odoo/owl";
import { router } from "@web/core/browser/router";
import { _t } from "@web/core/l10n/translation";
import { rpc } from "@web/core/network/rpc";
import { patch } from "@web/core/utils/patch";
import { FormController } from "@web/views/form/form_controller";
import { KanbanController } from "@web/views/kanban/kanban_controller";

const CONFIG_ROUTE = "/bknd_imagezoom/config";
const IMAGE_SELECTOR = [
    ".o_form_view .o_field_widget.o_field_image img",
    ".o_form_view .o_field_image img",
    ".o_kanban_view .o_kanban_record img",
].join(", ");

const state = {
    enabled: true,
    defaultZoom: 2.0,
    maxZoom: 5.0,
    zoomStep: 0.25,
    enablePan: true,
    enableForm: true,
    enableKanban: true,
    allowedModels: [],
    scale: 2.0,
    x: 0,
    y: 0,
    drag: {
        active: false,
        startX: 0,
        startY: 0,
        initialX: 0,
        initialY: 0,
    },
};

let overlay;
let stage;
let imageEl;
let btnZoomIn;
let btnZoomOut;
let btnReset;
let btnClose;

const TEXT = {
    dialogLabel: _t("Backend image zoom"),
    zoomInLabel: _t("Zoom in"),
    zoomOutLabel: _t("Zoom out"),
    resetLabel: _t("Reset zoom"),
    closeLabel: _t("Close"),
    enlargedImageLabel: _t("Enlarged image"),
};

async function loadConfig() {
    try {
        const config = (await rpc(CONFIG_ROUTE, {})) || {};

        state.enabled = config.enabled !== false;
        state.defaultZoom = Math.max(1, Number(config.default_zoom || 2));
        state.maxZoom = Math.max(state.defaultZoom, Number(config.max_zoom || 5));
        state.zoomStep = Math.max(0.05, Number(config.zoom_step || 0.25));
        state.enablePan = config.enable_pan !== false;
        state.enableForm = config.enable_form !== false;
        state.enableKanban = config.enable_kanban !== false;
        state.allowedModels = parseAllowedModels(config.allowed_models || "");
    } catch {
        state.enabled = true;
        state.defaultZoom = 2.0;
        state.maxZoom = 5.0;
        state.zoomStep = 0.25;
        state.enablePan = true;
        state.enableForm = true;
        state.enableKanban = true;
        state.allowedModels = [];
    }
}

function getHashParam(paramName) {
    const hash = window.location.hash || "";
    const raw = hash.startsWith("#") ? hash.slice(1) : hash;
    const parts = raw.split("&");
    for (const part of parts) {
        const [key, value = ""] = part.split("=");
        if (decodeURIComponent(key || "") === paramName) {
            return decodeURIComponent(value || "");
        }
    }
    return "";
}

function parseAllowedModels(value) {
    if (Array.isArray(value)) {
        return value
            .map((item) => String(item).trim())
            .filter((item) => item.length > 0)
            .filter((item, index, self) => self.indexOf(item) === index);
    }
    return String(value)
        .replace(/\n/g, ",")
        .replace(/;/g, ",")
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
        .filter((item, index, self) => self.indexOf(item) === index);
}

function patchControllerModelAttr(Controller) {
    patch(Controller.prototype, {
        setup() {
            super.setup(...arguments);
            onMounted(() => {
                if (this.rootRef?.el && this.props?.resModel) {
                    this.rootRef.el.dataset.resModel = this.props.resModel;
                }
            });
        },
    });
}

patchControllerModelAttr(FormController);
patchControllerModelAttr(KanbanController);

function getModelFromImageSrc(image) {
    const src = image.getAttribute("src") || image.src || "";
    const pathMatch = src.match(/\/web\/image\/([^/?#]+)/);
    if (pathMatch && !/^\d+$/.test(pathMatch[1]) && pathMatch[1].includes(".")) {
        return decodeURIComponent(pathMatch[1]);
    }
    const queryMatch = src.match(/[?&]model=([^&#]+)/);
    if (queryMatch) {
        return decodeURIComponent(queryMatch[1]);
    }
    return "";
}

function getCurrentModelName(image) {
    const containerSelectors = [
        "[data-res-model]",
        "[data-model]",
        ".o_form_view",
        ".o_kanban_view",
        ".o_view_controller",
    ];

    for (const selector of containerSelectors) {
        const container = image.closest(selector);
        if (!container) {
            continue;
        }
        const modelName = container.dataset.resModel || container.dataset.model || container.getAttribute("data-res-model") || container.getAttribute("data-model");
        if (modelName) {
            return modelName;
        }
    }

    const srcModel = getModelFromImageSrc(image);
    if (srcModel) {
        return srcModel;
    }

    const routerModel = router.current?.model || router.current?.actionStack?.at(-1)?.model;
    if (routerModel) {
        return routerModel;
    }

    const hashModel = getHashParam("model") || getHashParam("active_model") || getHashParam("res_model");
    if (hashModel) {
        return hashModel;
    }

    return "";
}

function getCurrentViewType(image) {
    if (image.closest(".o_form_view")) {
        return "form";
    }
    if (image.closest(".o_kanban_view")) {
        return "kanban";
    }
    const routeViewType = router.current?.view_type || getHashParam("view_type");
    if (routeViewType === "form" || routeViewType === "kanban") {
        return routeViewType;
    }
    return "";
}

function isAllowedView(image) {
    const viewType = getCurrentViewType(image);
    if (viewType === "form") {
        return state.enableForm;
    }
    if (viewType === "kanban") {
        return state.enableKanban;
    }
    return state.enableForm || state.enableKanban;
}

function isAllowedModel(image) {
    if (!state.allowedModels.length) {
        return true;
    }
    const currentModel = getCurrentModelName(image);
    if (!currentModel) {
        return true;
    }
    return state.allowedModels.includes(currentModel);
}

function ensureOverlay() {
    if (overlay) {
        return;
    }

    overlay = document.createElement("div");
    overlay.className = "bknd-imagezoom-overlay";
    overlay.innerHTML = `
        <div class="bknd-imagezoom-dialog" role="dialog" aria-modal="true" aria-label="${TEXT.dialogLabel}">
            <div class="bknd-imagezoom-toolbar">
                <button type="button" class="bknd-imagezoom-btn" data-action="zoom-in" aria-label="${TEXT.zoomInLabel}">+</button>
                <button type="button" class="bknd-imagezoom-btn" data-action="zoom-out" aria-label="${TEXT.zoomOutLabel}">-</button>
                <button type="button" class="bknd-imagezoom-btn" data-action="reset" aria-label="${TEXT.resetLabel}">${TEXT.resetLabel}</button>
                <button type="button" class="bknd-imagezoom-btn bknd-imagezoom-btn-close" data-action="close" aria-label="${TEXT.closeLabel}">${TEXT.closeLabel}</button>
            </div>
            <div class="bknd-imagezoom-stage-wrap">
                <div class="bknd-imagezoom-stage"></div>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    stage = overlay.querySelector(".bknd-imagezoom-stage");
    btnZoomIn = overlay.querySelector('[data-action="zoom-in"]');
    btnZoomOut = overlay.querySelector('[data-action="zoom-out"]');
    btnReset = overlay.querySelector('[data-action="reset"]');
    btnClose = overlay.querySelector('[data-action="close"]');

    overlay.addEventListener("click", (event) => {
        if (event.target === overlay) {
            closeOverlay();
        }
    });

    btnZoomIn.addEventListener("click", () => applyZoom(state.scale + state.zoomStep));
    btnZoomOut.addEventListener("click", () => applyZoom(state.scale - state.zoomStep));
    btnReset.addEventListener("click", resetTransform);
    btnClose.addEventListener("click", closeOverlay);

    overlay.addEventListener("wheel", (event) => {
        if (!overlay.classList.contains("is-open")) {
            return;
        }
        event.preventDefault();
        if (event.deltaY < 0) {
            applyZoom(state.scale + state.zoomStep);
        } else {
            applyZoom(state.scale - state.zoomStep);
        }
    }, { passive: false });

    overlay.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeOverlay();
        }
    });

    overlay.addEventListener("mousedown", onDragStart);
    overlay.addEventListener("mousemove", onDragMove);
    overlay.addEventListener("mouseup", onDragEnd);
    overlay.addEventListener("mouseleave", onDragEnd);
}

function onDragStart(event) {
    if (!state.enablePan || !imageEl || event.button !== 0) {
        return;
    }
    if (event.target.closest(".bknd-imagezoom-toolbar")) {
        return;
    }
    state.drag.active = true;
    state.drag.startX = event.clientX;
    state.drag.startY = event.clientY;
    state.drag.initialX = state.x;
    state.drag.initialY = state.y;
    overlay.classList.add("is-dragging");
}

function onDragMove(event) {
    if (!state.drag.active || !imageEl) {
        return;
    }
    const dx = event.clientX - state.drag.startX;
    const dy = event.clientY - state.drag.startY;
    state.x = state.drag.initialX + dx;
    state.y = state.drag.initialY + dy;
    updateTransform();
}

function onDragEnd() {
    if (!state.drag.active) {
        return;
    }
    state.drag.active = false;
    overlay.classList.remove("is-dragging");
}

function updateTransform() {
    if (!imageEl) {
        return;
    }
    imageEl.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`;
}

function applyZoom(nextZoom) {
    state.scale = Math.max(1, Math.min(state.maxZoom, nextZoom));
    updateTransform();
}

function resetTransform() {
    state.scale = state.defaultZoom;
    state.x = 0;
    state.y = 0;
    updateTransform();
}

function openOverlay(sourceImage) {
    ensureOverlay();

    stage.innerHTML = "";

    imageEl = document.createElement("img");
    imageEl.className = "bknd-imagezoom-image";
    imageEl.src = sourceImage.currentSrc || sourceImage.src;
    imageEl.alt = sourceImage.alt || TEXT.enlargedImageLabel;
    stage.appendChild(imageEl);

    overlay.classList.add("is-open");
    document.body.classList.add("bknd-imagezoom-lock-scroll");
    overlay.setAttribute("tabindex", "-1");
    overlay.focus();

    resetTransform();
}

function closeOverlay() {
    if (!overlay) {
        return;
    }
    overlay.classList.remove("is-open");
    document.body.classList.remove("bknd-imagezoom-lock-scroll");
    stage.innerHTML = "";
    imageEl = null;
    state.drag.active = false;
}

function isEligibleImage(img) {
    if (!img || !img.src) {
        return false;
    }
    if (img.closest(".bknd-imagezoom-overlay")) {
        return false;
    }
    if (img.naturalWidth === 0 || img.naturalHeight === 0) {
        return false;
    }
    return true;
}

function setupClickHandler() {
    document.addEventListener("click", (event) => {
        if (!state.enabled) {
            return;
        }
        const image = event.target.closest(IMAGE_SELECTOR);
        if (!image || !isEligibleImage(image) || !isAllowedView(image) || !isAllowedModel(image)) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        openOverlay(image);
    }, true);
}

async function initialize() {
    await loadConfig();
    setupClickHandler();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initialize());
} else {
    initialize();
}
