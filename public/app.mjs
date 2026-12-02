import {
  blankExperience, blankState, buildPrompt, demoState,
  hasExperienceContent, limitError, missingPromptInput,
} from "./prompt.mjs";

const storageKey = "cover-letter-workbench:v2";
const legacyStorageKey = "cover-letter-workbench:v1";
const byId = (id) => document.getElementById(id);
const stepButtons = Array.from(document.querySelectorAll("[data-step]"));
const panels = stepButtons.map((button) => byId(button.getAttribute("aria-controls")));
const nextLabels = ["경험 작성", "입사 후 포부 입력"];
const fields = Object.keys(blankState()).filter((key) => !["experiences", "step"].includes(key));
const copyButton = byId("copy");
const copyStatus = byId("copy-status");
const copyFallback = byId("copy-fallback");
const copyText = byId("copy-text");
const experienceList = byId("experience-list");
let state = loadState();

function loadState() {
  const defaults = blankState();
  try {
    const current = localStorage.getItem(storageKey);
    const saved = JSON.parse(current ?? localStorage.getItem(legacyStorageKey));
    if (!saved || typeof saved !== "object") return defaults;
    for (const key of fields) {
      if (typeof saved[key] === typeof defaults[key]) defaults[key] = saved[key];
    }
    if (Number.isInteger(saved.step)) {
      // The old flow put job and company details on separate screens.
      const step = current === null ? [0, 0, 1, 1][saved.step] : saved.step;
      if (panels[step]) defaults.step = step;
    }
    if (Array.isArray(saved.experiences)) {
      defaults.experiences = saved.experiences.filter((entry) => entry && typeof entry === "object").map((entry) => {
        const experience = blankExperience();
        for (const key of Object.keys(experience)) {
          if (typeof entry[key] === typeof experience[key]) experience[key] = entry[key];
        }
        return experience;
      });
    }
    return defaults;
  } catch {
    return defaults;
  }
}

function saveState() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    byId("storage-status").textContent = "이 브라우저에 저장됨";
  } catch {
    byId("storage-status").textContent = "브라우저 저장 불가";
  }
}

function showStep(step, focus = false) {
  const isLastStep = step === panels.length - 1;
  state.step = step;
  for (const [index, button] of stepButtons.entries()) {
    panels[index].hidden = index !== step;
    if (index === step) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  }
  byId("previous-step").hidden = step === 0;
  byId("next-step").hidden = isLastStep;
  byId("next-step").textContent = nextLabels[step] || "";
  copyButton.hidden = !isLastStep;
  byId("copy-feedback").hidden = !isLastStep;
  clearCopyFeedback();
  if (focus) panels[step].querySelector("h2").focus();
}

function clearCopyFeedback() {
  copyStatus.textContent = "";
  copyFallback.hidden = true;
  copyText.value = "";
}

function renderExperienceList() {
  experienceList.replaceChildren();
  byId("experience-empty").hidden = Boolean(state.experiences.length);
  for (const [index, experience] of state.experiences.entries()) {
    const card = byId("experience-template").content.cloneNode(true);
    for (const control of card.querySelectorAll("[data-key]")) {
      const { key } = control.dataset;
      if (control.type === "checkbox") control.checked = experience[key];
      else control.value = experience[key];
      control.addEventListener("input", () => {
        experience[key] = control.type === "checkbox" ? control.checked : control.value;
        update();
      });
    }
    card.querySelector("[data-remove]").addEventListener("click", () => {
      if (hasExperienceContent(experience) && !window.confirm("이 경험을 삭제할까요?")) return;
      state.experiences.splice(index, 1);
      renderExperienceList();
      byId("add-experience").focus();
      update();
    });
    experienceList.append(card);
  }
}

function renderInputs(focus = false) {
  for (const field of fields) {
    const input = byId(field);
    if (input.type === "checkbox") input.checked = state[field];
    else input.value = state[field];
  }
  renderExperienceList();
  showStep(state.step, focus);
  renderLimitError();
}

function currentLimitError() {
  if (byId("min").validity.badInput || byId("max").validity.badInput) {
    return "글자 수는 1 이상의 정수로 입력하세요.";
  }
  return limitError(state);
}

function renderLimitError() {
  const error = currentLimitError();
  byId("limit-error").textContent = error;
  byId("limit-error").hidden = !error;
}

function update() {
  saveState();
  renderLimitError();
  clearCopyFeedback();
}

for (const field of fields) {
  const input = byId(field);
  input.addEventListener("input", () => {
    state[field] = input.type === "checkbox" ? input.checked : input.value;
    update();
  });
}
for (const [index, button] of stepButtons.entries()) {
  button.addEventListener("click", () => {
    showStep(index, true);
    saveState();
  });
}
byId("previous-step").addEventListener("click", () => {
  showStep(state.step - 1, true);
  saveState();
});
byId("next-step").addEventListener("click", () => {
  showStep(state.step + 1, true);
  saveState();
});
byId("add-experience").addEventListener("click", () => {
  state.experiences.push(blankExperience());
  renderExperienceList();
  experienceList.lastElementChild.querySelector('[data-key="title"]').focus();
  update();
});
byId("load-demo").addEventListener("click", () => {
  const hasData = fields.some((key) => Boolean(state[key])) || state.experiences.length;
  if (hasData && !window.confirm("현재 입력을 예시 자료로 바꿀까요?")) return;
  state = demoState();
  renderInputs(true);
  saveState();
});
byId("reset").addEventListener("click", () => {
  if (!window.confirm("이 브라우저에 저장된 입력 내용을 모두 지울까요?")) return;
  state = blankState();
  try {
    localStorage.removeItem(legacyStorageKey);
    localStorage.removeItem(storageKey);
    byId("storage-status").textContent = "";
  } catch {
    byId("storage-status").textContent = "브라우저 저장 불가";
  }
  renderInputs(true);
});
copyButton.addEventListener("click", async () => {
  clearCopyFeedback();
  const issue = currentLimitError()
    ? "1단계에서 글자 수 조건을 확인해 주세요."
    : missingPromptInput(state);
  if (issue) {
    copyStatus.textContent = issue;
    return;
  }
  const prompt = buildPrompt(state);
  try {
    await navigator.clipboard.writeText(prompt);
    copyStatus.textContent = "프롬프트를 복사했습니다. ChatGPT에 붙여넣으세요.";
  } catch {
    copyStatus.textContent = "자동 복사가 차단되었습니다. 아래에서 선택된 내용을 복사해 주세요.";
    copyText.value = prompt;
    copyFallback.hidden = false;
    copyText.focus();
    copyText.select();
  }
});

renderInputs();
if (fields.some((key) => Boolean(state[key])) || state.experiences.length) saveState();
