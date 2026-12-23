import {
  createViewer,
  imagePlugin,
  pdfPlugin
} from "@open-file-viewer/core/lite";
import "@open-file-viewer/core/style.css";
import pdfWorkerSrc from "pdfjs-dist/build/pdf.worker.mjs?url";
import pdfLegacyWorkerSrc from "pdfjs-dist/legacy/build/pdf.worker.mjs?url";
import "./style.css";

let viewer = null;
let openSequence = 0;
let optionalPluginsPromise = null;

const OFFICE_EXTENSIONS = new Set(["doc", "docx", "xls", "xlsx", "ppt", "pptx"]);

function extensionOf(file) {
  return String(file?.name || "").split(".").pop()?.toLowerCase() || "";
}

function needsOffice(files) {
  return files.some((file) => OFFICE_EXTENSIONS.has(extensionOf(file)));
}

function needsText(files) {
  return files.some((file) => ["txt", "md", "csv", "json", "xml"].includes(extensionOf(file)));
}

async function loadOptionalPlugins(files) {
  const loadOffice = needsOffice(files);
  const loadText = needsText(files);
  if (!loadOffice && !loadText) return [];

  if (!optionalPluginsPromise) {
    optionalPluginsPromise = import("@open-file-viewer/core").then((module) => ({
      officePlugin: module.officePlugin,
      textPlugin: module.textPlugin
    })).catch((error) => {
      optionalPluginsPromise = null;
      throw error;
    });
  }

  const { officePlugin, textPlugin } = await optionalPluginsPromise;
  const plugins = [];
  if (loadOffice && typeof officePlugin === "function") plugins.push(officePlugin());
  if (loadText && typeof textPlugin === "function") plugins.push(textPlugin());
  return plugins;
}

function readViewerTheme() {
  try {
    return localStorage.getItem("sarmadTheme") === "dark" ? "dark" : "light";
  } catch (_) {
    return "light";
  }
}

function viewerOptions(host, files, plugins) {
  return {
    container: host,
    file: files[0],
    files,
    fileName: files[0].name || "مستند",
    width: "100%",
    height: "100%",
    fit: "contain",
    theme: readViewerTheme(),
    // core supports en-US/zh-CN locale values; toolbar labels remain Arabic.
    locale: "en-US",
    toolbar: {
      zoom: true,
      rotate: true,
      download: true,
      fullscreen: true,
      print: true,
      search: true,
      order: ["previous", "next", "queue", "zoom-out", "zoom-in", "zoom-reset", "rotate-left", "rotate-right", "search", "download", "print", "fullscreen"],
      labels: {
        previous: "السابق", next: "التالي", queue: "الملفات",
        "zoom-out": "تصغير", "zoom-in": "تكبير", "zoom-reset": "الحجم الأصلي",
        "rotate-left": "تدوير لليسار", "rotate-right": "تدوير لليمين",
        download: "تنزيل", fullscreen: "ملء الشاشة", "exit-fullscreen": "إنهاء ملء الشاشة",
        print: "طباعة", search: "بحث"
      },
      titles: {
        previous: "الملف السابق", next: "الملف التالي", queue: "قائمة الملفات",
        "zoom-out": "تصغير", "zoom-in": "تكبير", "zoom-reset": "إعادة ضبط التكبير",
        "rotate-left": "تدوير لليسار", "rotate-right": "تدوير لليمين",
        download: "تنزيل الملف", fullscreen: "ملء الشاشة", print: "طباعة الملف", search: "البحث داخل الملف"
      }
    },
    plugins,
    onError(error) { console.error("Sarmad file viewer:", error); }
  };
}

async function open(files) {
  if (!Array.isArray(files) || !files.length) throw new Error("لا توجد ملفات للمعاينة");
  const sequence = ++openSequence;
  viewer?.destroy();
  viewer = null;
  const host = document.getElementById("viewer");
  host.replaceChildren();
  host.dir = "rtl";
  host.setAttribute("aria-busy", "true");
  host.textContent = "جارٍ تجهيز المعاينة…";

  try {
    const optionalPlugins = await loadOptionalPlugins(files);
    if (sequence !== openSequence) return;
    const plugins = [
      imagePlugin(),
      pdfPlugin({ workerSrc: pdfWorkerSrc, legacyWorkerSrc: pdfLegacyWorkerSrc }),
      ...optionalPlugins
    ];
    host.replaceChildren();
    viewer = createViewer(viewerOptions(host, files, plugins));
  } catch (error) {
    host.textContent = "تعذّر تجهيز عارض هذا الملف. يمكنك تنزيله وفتحه بتطبيق آخر.";
    console.error("Sarmad file viewer loading error:", error);
  } finally {
    host.removeAttribute("aria-busy");
  }
}

function destroy() {
  openSequence += 1;
  viewer?.destroy();
  viewer = null;
  document.getElementById("viewer")?.replaceChildren();
}

window.SarmadTrashViewer = { open, destroy };
window.dispatchEvent(new Event("sarmad-viewer-ready"));
