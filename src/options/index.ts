import { getBranchHeadCommitSha, toRepoConfig } from "../lib/github";
import { loadSettings, saveSettings, sanitizeSettings, validateGitHubSettings } from "../lib/storage";

const form = document.querySelector<HTMLFormElement>("#settings-form");
const statusElement = document.querySelector<HTMLParagraphElement>("#status");
const testButton = document.querySelector<HTMLButtonElement>("#test-button");

function setStatus(message: string, variant: "success" | "error" | "neutral" = "neutral"): void {
  if (!statusElement) {
    return;
  }

  statusElement.textContent = message;
  statusElement.className = `status${variant === "neutral" ? "" : ` ${variant}`}`;
}

async function populateForm(): Promise<void> {
  if (!form) {
    return;
  }

  const settings = await loadSettings();
  (form.elements.namedItem("token") as HTMLInputElement).value = settings.token;
  (form.elements.namedItem("owner") as HTMLInputElement).value = settings.owner;
  (form.elements.namedItem("repo") as HTMLInputElement).value = settings.repo;
  (form.elements.namedItem("branch") as HTMLInputElement).value = settings.branch;
  (form.elements.namedItem("rootDir") as HTMLInputElement).value = settings.rootDir;
  (form.elements.namedItem("pagesBaseUrl") as HTMLInputElement).value = settings.pagesBaseUrl;
  (form.elements.namedItem("enableHtmlSnapshot") as HTMLInputElement).checked =
    settings.enableHtmlSnapshot;
}

function getFormSettings(): ReturnType<typeof sanitizeSettings> {
  if (!form) {
    return sanitizeSettings(undefined);
  }

  return sanitizeSettings({
    token: (form.elements.namedItem("token") as HTMLInputElement).value,
    owner: (form.elements.namedItem("owner") as HTMLInputElement).value,
    repo: (form.elements.namedItem("repo") as HTMLInputElement).value,
    branch: (form.elements.namedItem("branch") as HTMLInputElement).value,
    rootDir: (form.elements.namedItem("rootDir") as HTMLInputElement).value,
    pagesBaseUrl: (form.elements.namedItem("pagesBaseUrl") as HTMLInputElement).value,
    enableHtmlSnapshot: (form.elements.namedItem("enableHtmlSnapshot") as HTMLInputElement)
      .checked
  });
}

async function handleSave(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  const settings = getFormSettings();
  await saveSettings(settings);
  const validation = validateGitHubSettings(settings);

  if (!validation.isValid) {
    setStatus(`配置已保存，但仍缺少：${validation.missing.join("、")}`, "error");
    return;
  }

  setStatus("配置已保存。", "success");
}

async function handleTestConnection(): Promise<void> {
  const settings = getFormSettings();
  const validation = validateGitHubSettings(settings);

  if (!validation.isValid) {
    setStatus(`请先补全：${validation.missing.join("、")}`, "error");
    return;
  }

  setStatus("正在测试 GitHub 连接...");

  try {
    await getBranchHeadCommitSha(fetch, toRepoConfig(settings));
    setStatus("GitHub 连接正常。", "success");
  } catch (error) {
    const message = error instanceof Error ? error.message : "未知错误";
    setStatus(`GitHub 连接失败：${message}`, "error");
  }
}

void populateForm();
form?.addEventListener("submit", (event) => void handleSave(event));
testButton?.addEventListener("click", () => void handleTestConnection());
