/* ==========================================================================
   VARIABLES
   ========================================================================== */
const notesList = document.getElementById("notes-list");
const tabsList = document.getElementById("tabs-list");
const archiveList = document.getElementById("archive-list");
const tabButtons = document.querySelectorAll(".tab-button");
const addBtn = document.getElementById("add-btn");
const exportBtn = document.getElementById("export-btn");
const importBtn = document.getElementById("import-btn");
const tabContents = document.querySelectorAll(".tab-content");
const entryModal = document.getElementById("entry-modal");
const entryTypeToggle = document.getElementById("entry-type-toggle");
const typeToggleButtons = document.querySelectorAll(".type-toggle-btn");
const entryModalTitle = document.getElementById("entry-modal-title");
const entryInput = document.getElementById("entry-input");
const entryUrlPreview = document.getElementById("entry-url-preview");
const entryCancel = document.getElementById("entry-cancel");
const entrySave = document.getElementById("entry-save");
const confirmModal = document.getElementById("confirm-modal");
const confirmMessage = document.getElementById("confirm-message");
const confirmCancel = document.getElementById("confirm-cancel");
const confirmDelete = document.getElementById("confirm-delete");
let state = {
  notes: [],
  tabs: [],
  archive: [],
};

let entryModalState = {
  mode: "add",
  type: "tab",
  index: -1,
  activeTab: null,
  autoFilledTitle: "",
};

/* ==========================================================================
   INIT
   ========================================================================== */
function init() {
  loadData();
  renderNotes();
  renderTabs();
  renderArchive();
  setupEventListeners();
}

function loadData() {
  const savedNotes = localStorage.getItem("notes");
  const savedTabs = localStorage.getItem("tabs");
  const savedArchive = localStorage.getItem("archive");

  state.notes = savedNotes ? JSON.parse(savedNotes) : [];
  state.tabs = savedTabs ? JSON.parse(savedTabs) : [];
  state.archive = savedArchive ? JSON.parse(savedArchive) : [];
}

/* ==========================================================================
   LOGIC & HANDLERS
   ========================================================================== */

function getCurrentDate() {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, "0");
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const year = today.getFullYear();
  return `${day}/${month}/${year}`;
}

function switchToTab(targetTab) {
  tabButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === targetTab);
  });

  tabContents.forEach((content) => {
    content.classList.toggle("active", content.id === `${targetTab}-content`);
  });

  window.scrollTo(0, 0);
}

function handleTabSwitch(event) {
  switchToTab(event.currentTarget.dataset.tab);
}

function getActiveChromeTab() {
  return new Promise((resolve) => {
    if (typeof chrome !== "undefined" && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs && tabs[0] ? tabs[0] : null);
      });
    } else {
      resolve(null);
    }
  });
}

function applyEntryTypeUI(type) {
  entryModalState.type = type;

  typeToggleButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.entryType === type);
  });

  if (type === "tab") {
    entryInput.placeholder = "Link name...";
    const tab = entryModalState.activeTab;
    if (tab) {
      entryUrlPreview.textContent = tab.url;
      entryUrlPreview.classList.remove("hidden");
      if (entryInput.value.trim() === "") {
        entryInput.value = tab.title || "";
        entryModalState.autoFilledTitle = entryInput.value;
      }
    } else {
      entryUrlPreview.textContent = "";
      entryUrlPreview.classList.add("hidden");
    }
  } else {
    entryInput.placeholder = "Note...";
    entryUrlPreview.textContent = "";
    entryUrlPreview.classList.add("hidden");
    if (entryInput.value === entryModalState.autoFilledTitle) {
      entryInput.value = "";
    }
    entryModalState.autoFilledTitle = "";
  }
}

async function openAddModal() {
  const activeTabBtn = document.querySelector(".tab-button.active");
  const defaultType =
    activeTabBtn && activeTabBtn.dataset.tab === "notes" ? "note" : "tab";

  const activeChromeTab = await getActiveChromeTab();

  entryModalState = {
    mode: "add",
    type: defaultType,
    index: -1,
    activeTab: activeChromeTab,
    autoFilledTitle: "",
  };

  entryInput.value = "";
  entryTypeToggle.classList.remove("hidden");
  entryModalTitle.classList.add("hidden");

  applyEntryTypeUI(defaultType);
  entryModal.classList.add("active");
  entryInput.focus();
}

function openEditModal(type, index) {
  entryModalState = {
    mode: "edit",
    type,
    index,
    activeTab: null,
    autoFilledTitle: "",
  };

  entryTypeToggle.classList.add("hidden");
  entryModalTitle.classList.remove("hidden");
  entryModalTitle.textContent = type === "tab" ? "Edit Link" : "Edit Note";

  if (type === "tab") {
    const tab = state.tabs[index];
    entryInput.value = tab.title;
    entryInput.placeholder = "Link name...";
    entryUrlPreview.textContent = tab.url;
    entryUrlPreview.classList.remove("hidden");
  } else {
    const note = state.notes[index];
    const isObj = typeof note === "object" && note !== null;
    entryInput.value = isObj ? note.text : note;
    entryInput.placeholder = "Note...";
    entryUrlPreview.textContent = "";
    entryUrlPreview.classList.add("hidden");
  }

  entryModal.classList.add("active");
  entryInput.focus();
}

function closeEntryModal() {
  entryModal.classList.remove("active");
  entryInput.value = "";
  entryModalState.autoFilledTitle = "";
}

function saveLinkItem(url, title) {
  state.tabs.unshift({
    url,
    title,
    date: getCurrentDate(),
  });
  localStorage.setItem("tabs", JSON.stringify(state.tabs));
  renderTabs();
  switchToTab("tabs");
}

async function quickSaveCurrentTab() {
  const activeTab = await getActiveChromeTab();
  if (!activeTab) return false;

  saveLinkItem(activeTab.url, activeTab.title);
  return true;
}

async function handleEntrySave() {
  const text = entryInput.value.trim();

  if (entryModalState.mode === "edit") {
    if (!text) {
      entryInput.focus();
      return;
    }

    if (entryModalState.type === "note") {
      const idx = entryModalState.index;
      if (typeof state.notes[idx] === "object" && state.notes[idx] !== null) {
        state.notes[idx].text = text;
      } else {
        state.notes[idx] = text;
      }
      localStorage.setItem("notes", JSON.stringify(state.notes));
      renderNotes();
    } else if (entryModalState.type === "tab") {
      state.tabs[entryModalState.index].title = text;
      localStorage.setItem("tabs", JSON.stringify(state.tabs));
      renderTabs();
    }

    closeEntryModal();
    return;
  }

  if (entryModalState.type === "note") {
    if (!text) {
      entryInput.focus();
      return;
    }

    state.notes.unshift({
      text,
      date: getCurrentDate(),
    });
    localStorage.setItem("notes", JSON.stringify(state.notes));
    renderNotes();
    closeEntryModal();
    switchToTab("notes");
  } else {
    const activeTab = entryModalState.activeTab || (await getActiveChromeTab());
    if (!activeTab) return;

    saveLinkItem(activeTab.url, text || activeTab.title);
    closeEntryModal();
  }
}

async function handleDelete(event) {
  if (event.target.closest(".delete-btn")) {
    const button = event.target.closest(".delete-btn");
    const type = button.dataset.type;
    const index = parseInt(button.dataset.index);

    const confirmed = await showConfirmModal("Are you sure you want to delete this?");
    if (!confirmed) return;

    if (type === "note") {
      state.notes.splice(index, 1);
      localStorage.setItem("notes", JSON.stringify(state.notes));
      renderNotes();
    } else if (type === "tab") {
      state.tabs.splice(index, 1);
      localStorage.setItem("tabs", JSON.stringify(state.tabs));
      renderTabs();
    } else if (type === "archive") {
      state.archive.splice(index, 1);
      localStorage.setItem("archive", JSON.stringify(state.archive));
      renderArchive();
    }
  }
}

function handleArchive(event) {
  const button = event.target.closest(".archive-btn");
  if (!button) return;

  const index = parseInt(button.dataset.index);
  const [tabToArchive] = state.tabs.splice(index, 1);
  if (!tabToArchive) return;

  state.archive.unshift(tabToArchive);
  localStorage.setItem("tabs", JSON.stringify(state.tabs));
  localStorage.setItem("archive", JSON.stringify(state.archive));

  renderTabs();
  renderArchive();
}

function handleUnarchive(event) {
  const button = event.target.closest(".unarchive-btn");
  if (!button) return;

  const index = parseInt(button.dataset.index);
  const [archivedTab] = state.archive.splice(index, 1);
  if (!archivedTab) return;

  state.tabs.unshift(archivedTab);
  localStorage.setItem("archive", JSON.stringify(state.archive));
  localStorage.setItem("tabs", JSON.stringify(state.tabs));

  renderArchive();
  renderTabs();
}

function showConfirmModal(message) {
  return new Promise((resolve) => {
    confirmMessage.textContent = message;
    confirmModal.classList.add("active");

    const handleConfirm = () => {
      cleanup();
      resolve(true);
    };

    const handleCancel = () => {
      cleanup();
      resolve(false);
    };

    const cleanup = () => {
      confirmDelete.removeEventListener("click", handleConfirm);
      confirmCancel.removeEventListener("click", handleCancel);
      confirmModal.classList.remove("active");
    };

    confirmDelete.addEventListener("click", handleConfirm);
    confirmCancel.addEventListener("click", handleCancel);
  });
}

function handleEdit(event) {
  const button = event.target.closest(".edit-btn");
  if (!button) return;

  const type = button.dataset.type;
  const index = parseInt(button.dataset.index);
  openEditModal(type, index);
}

async function handleLinkOpen(event) {
  if (event.target.closest(".item-actions")) return;

  const card = event.target.closest("li.link-card");
  const link = card && card.querySelector("a.item-content-tabs");
  if (!link) return;

  if (event.type === "auxclick" && event.button !== 1) return;

  const openInBackgroundTab =
    event.type === "auxclick" || event.ctrlKey || event.metaKey;

  if (typeof chrome !== "undefined" && chrome.tabs) {
    event.preventDefault();
    if (openInBackgroundTab) {
      chrome.tabs.create({ url: link.href, active: false });
    } else {
      const activeTab = await getActiveChromeTab();
      if (activeTab) {
        chrome.tabs.update(activeTab.id, { url: link.href });
      }
    }
  } else if (!event.target.closest("a.item-content-tabs")) {
    window.open(link.href, "_blank");
  }
}

function handleExport() {
  const exportData = {
    notes: state.notes,
    tabs: state.tabs,
    archive: state.archive,
  };

  const jsonString = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonString], { type: "application/json" });
  const dateString = getCurrentDate().split("/").join("_");

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `links_notes_fschmatz_extension_backup_${dateString}.json`;
  document.body.appendChild(a);
  a.click();

  setTimeout(() => {
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }, 0);
}

function handleImport() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json";
  input.style.display = "none";

  input.addEventListener("change", processImportFile);

  document.body.appendChild(input);
  input.click();

  setTimeout(() => {
    document.body.removeChild(input);
  }, 100);
}

function processImportFile(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.name.endsWith(".json")) {
    alert("Not JSON, Invalid file!");
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const importedData = JSON.parse(e.target.result);

      if (
        !importedData.hasOwnProperty("notes") &&
        !importedData.hasOwnProperty("tabs") &&
        !importedData.hasOwnProperty("archive")
      ) {
        alert("Invalid file!.");
        return;
      }

      state.notes = importedData.notes || [];
      state.tabs = importedData.tabs || [];
      state.archive = importedData.archive || [];

      localStorage.setItem("notes", JSON.stringify(state.notes));
      localStorage.setItem("tabs", JSON.stringify(state.tabs));
      localStorage.setItem("archive", JSON.stringify(state.archive));

      alert("Data imported successfully!");
      renderNotes();
      renderTabs();
      renderArchive();
    } catch (error) {
      alert("Error " + error.message);
    }
  };
  reader.onerror = () => alert("Error");
  reader.readAsText(file);
}

/* ==========================================================================
   RENDER FUNCTIONS
   ========================================================================== */

function getBaseDomain(rawUrl) {
  if (!rawUrl) return "";
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.host.replace(/^www\./i, "");
    return host || parsed.protocol.replace(":", "");
  } catch {
    return rawUrl;
  }
}

/**
 * Renders a list of link items with customizable action buttons.
 * @param {Array<{url: string, title: string, date?: string}>} items
 * @param {(index: number) => string} buildActionsHtml
 * @returns {string}
 */
function buildLinkListHtml(items, buildActionsHtml) {
  return items
    .map((tab, index) => {
      const dateHtml = tab.date
        ? `<span class="item-date">${tab.date}</span>`
        : "";
      const domain = getBaseDomain(tab.url);
      const domainHtml = domain
        ? `<span class="item-domain">${domain}</span>`
        : "";
      const metaHtml =
        dateHtml || domainHtml
          ? `<div class="item-meta">${dateHtml}${domainHtml}</div>`
          : "";

      return `
        <li class="link-card">
            <div class="list-item">
                <div class="item-content-wrapper">
                  <a class="item-content-tabs" href="${tab.url}" target="_blank">
                      ${tab.title}
                  </a>
                  ${metaHtml}
                </div>
                <div class="item-actions">
                  ${buildActionsHtml(index)}
                </div>
            </div>
        </li>
    `;
    })
    .join("");
}

function renderTabs() {
  if (state.tabs.length === 0) {
    tabsList.innerHTML = '<li class="empty-state">No saved links yet.</li>';
    return;
  }

  tabsList.innerHTML = buildLinkListHtml(
    state.tabs,
    (index) => `
      <button class="archive-btn" data-index="${index}" title="Archive">
         <img src="assets/archive-icon.svg" alt="archive" width="17" height="17">
      </button>
      <button class="edit-btn" data-type="tab" data-index="${index}" title="Edit">
         <img src="assets/edit-icon.svg" alt="edit" width="17" height="17">
      </button>
      <button class="delete-btn" data-type="tab" data-index="${index}" title="Delete">
         <img src="assets/delete-icon.svg" alt="delete" width="17" height="17">
      </button>
    `
  );
}

function renderArchive() {
  if (state.archive.length === 0) {
    archiveList.innerHTML = '<li class="empty-state">No archived links yet.</li>';
    return;
  }

  archiveList.innerHTML = buildLinkListHtml(
    state.archive,
    (index) => `
      <button class="unarchive-btn" data-index="${index}" title="Unarchive">
         <img src="assets/unarchive-icon.svg" alt="unarchive" width="17" height="17">
      </button>
      <button class="delete-btn" data-type="archive" data-index="${index}" title="Delete">
         <img src="assets/delete-icon.svg" alt="delete" width="17" height="17">
      </button>
    `
  );
}

function renderNotes() {
  if (state.notes.length === 0) {
    notesList.innerHTML = '<li class="empty-state">No notes yet.</li>';
    return;
  }

  notesList.innerHTML = state.notes
    .map((note, index) => {
      const isObj = typeof note === "object" && note !== null;
      const text = isObj ? note.text : note;
      const date = isObj && note.date ? note.date : "";
      const dateHtml = date ? `<div class="item-date">${date}</div>` : "";

      return `
        <li>
            <div class="list-item">
                <div class="item-content-wrapper">
                  <span class="item-content-notes">${text}</span>
                  ${dateHtml}
                </div>
                <div class="item-actions">
                  <button class="edit-btn" data-type="note" data-index="${index}">
                       <img src="assets/edit-icon.svg" alt="edit" width="17" height="17">
                  </button>
                  <button class="delete-btn" data-type="note" data-index="${index}">
                       <img src="assets/delete-icon.svg" alt="delete" width="17" height="17">
                  </button>
                </div>
            </div>
        </li>
    `;
    })
    .join("");
}

/* ==========================================================================
   EVENT LISTENERS
   ========================================================================== */

function setupAddButtonListeners() {
  const HOLD_DURATION_MS = 450;
  let holdTimer = null;
  let holdTriggered = false;

  const cancelHold = () => {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
    addBtn.classList.remove("holding");
  };

  addBtn.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;

    holdTriggered = false;
    cancelHold();
    void addBtn.offsetWidth;
    addBtn.classList.add("holding");

    holdTimer = setTimeout(async () => {
      holdTimer = null;
      holdTriggered = true;
      addBtn.classList.remove("holding");

      document.addEventListener(
        "pointerup",
        () => {
          setTimeout(() => {
            holdTriggered = false;
          }, 0);
        },
        { once: true }
      );

      const saved = await quickSaveCurrentTab();
      if (saved) {
        addBtn.classList.add("saved");
        setTimeout(() => addBtn.classList.remove("saved"), 400);
      }
    }, HOLD_DURATION_MS);
  });

  addBtn.addEventListener("pointerup", cancelHold);
  addBtn.addEventListener("pointerleave", cancelHold);
  addBtn.addEventListener("pointercancel", cancelHold);

  addBtn.addEventListener("click", () => {
    if (holdTriggered) {
      holdTriggered = false;
      return;
    }
    openAddModal();
  });
}

function setupEventListeners() {
  // Tabs
  tabButtons.forEach((button) => {
    button.addEventListener("click", handleTabSwitch);
  });

  // Header Actions
  setupAddButtonListeners();
  exportBtn.addEventListener("click", handleExport);
  importBtn.addEventListener("click", handleImport);

  // Entry Modal
  typeToggleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyEntryTypeUI(btn.dataset.entryType);
      entryInput.focus();
    });
  });
  entrySave.addEventListener("click", handleEntrySave);
  entryCancel.addEventListener("click", closeEntryModal);
  entryModal.addEventListener("click", (e) => {
    if (e.target === entryModal) closeEntryModal();
  });
  entryInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleEntrySave();
    } else if (e.key === "Escape") {
      closeEntryModal();
    }
  });

  // Global Clicks (Delegation for Delete, Edit, Archive, Unarchive, Link Open)
  document.addEventListener("click", handleDelete);
  document.addEventListener("click", handleEdit);
  document.addEventListener("click", handleArchive);
  document.addEventListener("click", handleUnarchive);
  document.addEventListener("click", handleLinkOpen);
  document.addEventListener("auxclick", handleLinkOpen);
  document.addEventListener("mousedown", (event) => {
    if (
      event.button === 1 &&
      !event.target.closest(".item-actions") &&
      event.target.closest("li.link-card")
    ) {
      event.preventDefault();
    }
  });
}

// Start
document.addEventListener("DOMContentLoaded", init);
