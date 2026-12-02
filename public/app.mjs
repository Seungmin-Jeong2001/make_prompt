import {
  blankExperience, blankState, buildPrompt, countCharacters, demoState,
  enteredResearch, hasExperienceContent, limitError, missingPromptInput, researchFields,
  selectedExperiences,
} from "./prompt.mjs";

const storageKey = "cover-letter-workbench:v1";
const byId = (id) => document.getElementById(id);
const stepButtons = Array.from(document.querySelectorAll("[data-step]"));
const panels = stepButtons.map((button) => byId(button.getAttribute("aria-controls")));
const nextLabels = ["기업 자료 입력", "내 경험 입력", "초안 검토"];
const fields = Object.keys(blankState()).filter((key) => !["experiences", "mode", "step"].includes(key));
const numberFormat = new Intl.NumberFormat("ko-KR");
const preview = byId("prompt");
const copyButton = byId("copy");
const experienceList = byId("experience-list");
let state = loadState();

function loadState() {
  const defaults = blankState();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || typeof saved !== "object") return defaults;
    for (const key of fields) {
      if (typeof saved[key] === typeof defaults[key]) defaults[key] = saved[key];
    }
    if (saved.mode === "edit") defaults.mode = "edit";
    if (Number.isInteger(saved.step) && panels[saved.step]) defaults.step = saved.step;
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
  state.step = step;
  for (const [index, button] of stepButtons.entries()) {
    panels[index].hidden = index !== step;
    if (index === step) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  }
  byId("previous-step").hidden = step === 0;
  byId("next-step").hidden = step === panels.length - 1;
  byId("next-step").textContent = nextLabels[step] || "";
  if (focus) panels[step].querySelector("h2").focus();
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

function renderInputs() {
  for (const field of fields) {
    const input = byId(field);
    if (input.type === "checkbox") input.checked = state[field];
    else input.value = state[field];
  }
  byId("mode-compose").checked = state.mode === "compose";
  byId("mode-edit").checked = state.mode === "edit";
  renderExperienceList();
  showStep(state.step);
  renderDerived();
}

function currentLimitError() {
  if (byId("min").validity.badInput || byId("max").validity.badInput) {
    return "글자 수는 1 이상의 정수로 입력하세요.";
  }
  return limitError(state);
}

function renderCounts(error) {
  const counts = countCharacters(state.draft);
  byId("count-all").textContent = numberFormat.format(counts.all) + "자";
  byId("count-no-spaces").textContent = numberFormat.format(counts.withoutSpaces) + "자";
  const count = state["exclude-spaces"] ? counts.withoutSpaces : counts.all;
  const status = byId("count-status");
  if (error) status.textContent = "공고 및 문항에서 글자 수 조건을 확인해 주세요.";
  else if (!state.draft.trim()) status.textContent = "초안을 붙여넣으면 글자 수 조건을 확인할 수 있습니다.";
  else if (state.min && count < Number(state.min)) status.textContent = "최소 글자 수까지 " + (Number(state.min) - count) + "자 부족합니다.";
  else if (state.max && count > Number(state.max)) status.textContent = "최대 글자 수보다 " + (count - Number(state.max)) + "자 많습니다.";
  else status.textContent = state.min || state.max ? "설정한 글자 수 조건을 충족합니다." : "설정한 글자 수 제한이 없습니다.";
}

function renderDerived() {
  const error = currentLimitError();
  byId("limit-error").textContent = error;
  byId("limit-error").hidden = !error;
  renderCounts(error);

  byId("summary-application").textContent = state.company.trim() && state.role.trim() ? "입력 완료" : "입력 대기";
  byId("summary-research").textContent = enteredResearch(state).length + " / " + researchFields.length + "개";
  byId("summary-experience").textContent = selectedExperiences(state).length + "개";
  const issue = error ? "공고 및 문항에서 글자 수 조건을 확인해 주세요." : missingPromptInput(state);
  const prompt = issue ? "" : buildPrompt(state);
  if (preview.value !== prompt) preview.value = prompt;
  preview.placeholder = issue;
  copyButton.disabled = !prompt;
  byId("prompt-status").textContent = issue || "복사한 프롬프트를 ChatGPT에 붙여넣으세요.";
}

function update() {
  saveState();
  renderDerived();
}

for (const field of fields) {
  const input = byId(field);
  input.addEventListener("input", () => {
    state[field] = input.type === "checkbox" ? input.checked : input.value;
    update();
  });
}
for (const input of document.querySelectorAll('input[name="mode"]')) {
  input.addEventListener("change", () => {
    if (input.checked) {
      state.mode = input.value;
      update();
    }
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
  renderInputs();
  saveState();
  showStep(0, true);
});
byId("reset").addEventListener("click", () => {
  if (!window.confirm("이 브라우저에 입력한 자료와 초안을 모두 지울까요?")) return;
  state = blankState();
  try {
    localStorage.removeItem(storageKey);
    byId("storage-status").textContent = "";
  } catch {
    byId("storage-status").textContent = "브라우저 저장 불가";
  }
  renderInputs();
  showStep(0, true);
});
copyButton.addEventListener("click", async () => {
  const prompt = preview.value;
  try {
    await navigator.clipboard.writeText(prompt);
    byId("prompt-status").textContent = "프롬프트를 복사했습니다.";
  } catch {
    preview.focus();
    preview.select();
    byId("prompt-status").textContent = "선택된 내용을 복사해 주세요.";
  }
});

renderInputs();
if (fields.some((key) => Boolean(state[key])) || state.experiences.length) saveState();
