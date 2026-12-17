(function () {
  var STORAGE_KEY = "missing-not-lost-sheet-v1";
  var SHARE_URL = "https://missingnotlost.com";

  var form = document.getElementById("sheet-form");
  var checks = document.querySelectorAll("[data-step]");
  var fields = document.querySelectorAll("[data-field]");
  var progress = document.getElementById("progress");
  var clearBtn = document.getElementById("clear-marks");
  var printBtn = document.getElementById("print-sheet");
  var shareBtn = document.getElementById("share-guide");
  var shareStatus = document.getElementById("share-status");
  var shareLink = document.getElementById("share-link");

  function emptyStore() {
    return { checks: {}, fields: {} };
  }

  function readStore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyStore();
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object") return emptyStore();
      return {
        checks: data.checks && typeof data.checks === "object" ? data.checks : {},
        fields: data.fields && typeof data.fields === "object" ? data.fields : {}
      };
    } catch (err) {
      return emptyStore();
    }
  }

  function writeStore(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      /* Private mode can block storage. The sheet still works for this visit. */
    }
  }

  function collect() {
    var data = emptyStore();
    checks.forEach(function (box) {
      data.checks[box.getAttribute("data-step")] = box.checked;
    });
    fields.forEach(function (field) {
      data.fields[field.getAttribute("data-field")] = field.value.slice(0, 240);
    });
    return data;
  }

  function updateProgress() {
    if (!progress) return;
    var done = 0;
    checks.forEach(function (box) {
      if (box.checked) done += 1;
    });
    progress.textContent =
      done + " of " + checks.length + " steps marked on this phone";
  }

  var saved = readStore();

  checks.forEach(function (box) {
    var id = box.getAttribute("data-step");
    if (saved.checks[id] === true) box.checked = true;
    box.addEventListener("change", function () {
      writeStore(collect());
      updateProgress();
    });
  });

  fields.forEach(function (field) {
    var id = field.getAttribute("data-field");
    if (typeof saved.fields[id] === "string") field.value = saved.fields[id];
    field.addEventListener("input", function () {
      if (field.value.length > 240) field.value = field.value.slice(0, 240);
      writeStore(collect());
    });
  });

  updateProgress();

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
    });
  }

  if (clearBtn) {
    var clearTimer = 0;
    clearBtn.addEventListener("click", function () {
      if (clearBtn.getAttribute("data-armed") !== "yes") {
        clearBtn.setAttribute("data-armed", "yes");
        clearBtn.textContent = "Tap again to clear";
        window.clearTimeout(clearTimer);
        clearTimer = window.setTimeout(function () {
          clearBtn.removeAttribute("data-armed");
          clearBtn.textContent = "Clear marks";
        }, 4000);
        return;
      }
      window.clearTimeout(clearTimer);
      clearBtn.removeAttribute("data-armed");
      clearBtn.textContent = "Clear marks";
      checks.forEach(function (box) {
        box.checked = false;
      });
      fields.forEach(function (field) {
        field.value = "";
      });
      writeStore(collect());
      updateProgress();
    });
  }

  function endPrintMode() {
    document.body.classList.remove("printing-sheet");
  }

  if (printBtn) {
    printBtn.addEventListener("click", function () {
      document.body.classList.add("printing-sheet");
      window.addEventListener("afterprint", endPrintMode, { once: true });
      window.print();
    });
  }

  if (window.matchMedia) {
    var printQuery = window.matchMedia("print");
    var onPrintChange = function (event) {
      if (!event.matches) endPrintMode();
    };
    if (printQuery.addEventListener) {
      printQuery.addEventListener("change", onPrintChange);
    }
  }

  if (shareBtn) {
    shareBtn.addEventListener("click", function () {
      var done = function (message) {
        if (shareStatus) shareStatus.textContent = message;
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(SHARE_URL).then(
          function () {
            done("Copied. Paste it into a text message.");
          },
          function () {
            if (shareLink) {
              shareLink.focus();
              shareLink.select();
            }
            done("Select the address and copy it, then paste it into a text.");
          }
        );
        return;
      }
      if (shareLink) {
        shareLink.focus();
        shareLink.select();
      }
      done("Select the address and copy it, then paste it into a text.");
    });
  }
})();
