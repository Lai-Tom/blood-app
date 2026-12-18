const form = document.querySelector("#blood-pressure-form");
const recordList = document.querySelector("#record-list");
const emptyState = document.querySelector("#empty-state");
const recordCount = document.querySelector("#record-count");
const storageKey = "blood-pressure-records";
const themeStorageKey = "blood-pressure-theme";
const themeControl = document.querySelector("#theme-control");
const themeStatus = document.querySelector("#theme-status");
const themeButtons = Array.from(document.querySelectorAll("[data-theme-value]"));
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

let manuallySelectedTheme = null;

function getValidSavedTheme() {
  try {
    const savedTheme = localStorage.getItem(themeStorageKey);
    return savedTheme === "light" || savedTheme === "dark"
      ? savedTheme
      : null;
  } catch (error) {
    return null;
  }
}

function applyTheme(theme, announce = false) {
  document.documentElement.dataset.theme = theme;
  themeButtons.forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.themeValue === theme)
    );
  });

  if (announce) {
    themeStatus.textContent = `${theme === "dark" ? "深色" : "淺色"}主題已套用`;
  }
}

function setTheme(theme) {
  manuallySelectedTheme = theme;
  applyTheme(theme, true);

  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch (error) {
    console.error("無法儲存主題設定：", error);
  }
}

manuallySelectedTheme = getValidSavedTheme();
applyTheme(
  manuallySelectedTheme ||
    (systemTheme.matches ? "dark" : "light")
);
themeControl.hidden = false;

themeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setTheme(button.dataset.themeValue);
  });
});

systemTheme.addEventListener("change", (event) => {
  if (manuallySelectedTheme === null) {
    applyTheme(event.matches ? "dark" : "light", true);
  }
});

window.addEventListener("storage", (event) => {
  if (event.key !== themeStorageKey) {
    return;
  }

  if (event.newValue === "light" || event.newValue === "dark") {
    manuallySelectedTheme = event.newValue;
    applyTheme(event.newValue, true);
  } else {
    manuallySelectedTheme = null;
    applyTheme(systemTheme.matches ? "dark" : "light", true);
  }
});

const fields = {
  systolic: {
    input: document.querySelector("#systolic"),
    error: document.querySelector("#systolic-error"),
    label: "收縮壓",
  },
  diastolic: {
    input: document.querySelector("#diastolic"),
    error: document.querySelector("#diastolic-error"),
    label: "舒張壓",
  },
  pulse: {
    input: document.querySelector("#pulse"),
    error: document.querySelector("#pulse-error"),
    label: "脈搏",
  },
};

function loadRecords() {
  try {
    const savedRecords = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(savedRecords) ? savedRecords : [];
  } catch (error) {
    console.error("無法讀取血壓紀錄：", error);
    return [];
  }
}

function saveRecords(records) {
  localStorage.setItem(storageKey, JSON.stringify(records));
}

function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  return element;
}

function createRecordItem(record) {
  const item = document.createElement("li");
  item.className = "record-item";

  const time = createTextElement(
    "p",
    "record-time",
    `記錄時間：${record.dateTime}`
  );

  const values = document.createElement("dl");
  values.className = "record-values";

  [
    ["收縮壓", `${record.systolic} mmHg`],
    ["舒張壓", `${record.diastolic} mmHg`],
    ["脈搏", `${record.pulse} 次/分`],
  ].forEach(([label, value]) => {
    const wrapper = document.createElement("div");
    wrapper.append(
      createTextElement("dt", "", label),
      createTextElement("dd", "", value)
    );
    values.append(wrapper);
  });

  const meta = document.createElement("p");
  meta.className = "record-meta";
  meta.append(
    createTextElement("span", "", "用藥狀況："),
    createTextElement("strong", "", record.medication)
  );

  item.append(time, values, meta);

  if (record.note) {
    item.append(createTextElement("p", "record-note", `備註：${record.note}`));
  }

  return item;
}

function renderRecords(records) {
  recordList.replaceChildren();
  recordCount.textContent = `${records.length} 筆`;
  emptyState.hidden = records.length > 0;

  records.forEach((record) => {
    recordList.append(createRecordItem(record));
  });
}

function validatePositiveInteger(field) {
  const value = field.input.value.trim();
  const isValid = /^\d+$/.test(value) && Number(value) > 0;

  field.input.setAttribute("aria-invalid", String(!isValid));
  field.error.textContent = isValid
    ? ""
    : `請輸入正整數（${field.label}）。`;

  return isValid;
}

function validateForm() {
  const results = Object.values(fields).map(validatePositiveInteger);
  const firstInvalidField = Object.values(fields).find(
    (field) => field.input.getAttribute("aria-invalid") === "true"
  );

  if (firstInvalidField) {
    firstInvalidField.input.focus();
  }

  return results.every(Boolean);
}

Object.values(fields).forEach((field) => {
  field.input.addEventListener("input", () => {
    if (field.input.getAttribute("aria-invalid") === "true") {
      validatePositiveInteger(field);
    }
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!validateForm()) {
    return;
  }

  const now = new Date();
  const record = {
    systolic: Number(fields.systolic.input.value),
    diastolic: Number(fields.diastolic.input.value),
    pulse: Number(fields.pulse.input.value),
    medication: document.querySelector("#medication").value,
    note: document.querySelector("#note").value.trim(),
    dateTime: now.toLocaleString("zh-TW", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }),
  };

  const records = loadRecords();
  records.unshift(record);
  saveRecords(records);
  renderRecords(records);

  form.reset();
  Object.values(fields).forEach((field) => {
    field.input.removeAttribute("aria-invalid");
    field.error.textContent = "";
  });
});

renderRecords(loadRecords());
