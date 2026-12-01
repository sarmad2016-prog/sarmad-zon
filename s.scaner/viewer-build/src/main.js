import {
  createViewer,
  imagePlugin,
  pdfPlugin,
  officePlugin,
  textPlugin
} from "@open-file-viewer/core";
import "@open-file-viewer/core/style.css";
import pdfWorkerSrc from "pdfjs-dist/build/pdf.worker.mjs?url";
import pdfLegacyWorkerSrc from "pdfjs-dist/legacy/build/pdf.worker.mjs?url";
import "./style.css";

let viewer = null;

function open(files) {
  if (!Array.isArray(files) || !files.length) throw new Error("لا توجد ملفات للمعاينة");
  viewer?.destroy();
  const host = document.getElementById("viewer");
  host.replaceChildren();
  viewer = createViewer({
    container: host,
    file: files[0],
    files,
    fileName: files[0].name || "مستند",
    width: "100%",
    height: "100%",
    fit: "contain",
    theme: "light",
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
    plugins: [
      imagePlugin(),
      pdfPlugin({ workerSrc: pdfWorkerSrc, legacyWorkerSrc: pdfLegacyWorkerSrc }),
      officePlugin(),
      textPlugin()
    ],
    onError(error) { console.error("Sarmad file viewer:", error); }
  });
}

function destroy() {
  viewer?.destroy();
  viewer = null;
  document.getElementById("viewer")?.replaceChildren();
}

window.SarmadTrashViewer = { open, destroy };
window.dispatchEvent(new Event("sarmad-viewer-ready"));