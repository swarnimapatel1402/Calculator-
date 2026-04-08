/**
 * CALC — Calculator Logic
 * Features: Basic ops, keyboard support, history, error handling
 */

(function () {
  "use strict";

  /* ── State ─────────────────────────────────────────────── */
  const state = {
    current: "0",      // current display value
    previous: null,    // previous operand
    operator: null,    // pending operator
    shouldReset: false, // reset display on next digit
    history: [],
  };

  /* ── DOM Refs ───────────────────────────────────────────── */
  const resultEl    = document.getElementById("result");
  const exprEl      = document.getElementById("expression");
  const clearBtn    = document.getElementById("clearBtn");
  const historyPanel  = document.getElementById("historyPanel");
  const historyToggle = document.getElementById("historyToggle");
  const historyList   = document.getElementById("historyList");
  const clearHistoryBtn = document.getElementById("clearHistory");
  const calcEl      = document.getElementById("calculator");

  /* ── Display Helpers ────────────────────────────────────── */
  function updateDisplay(value) {
    resultEl.textContent = formatDisplay(value);
    // Pop animation
    resultEl.classList.remove("pop");
    void resultEl.offsetWidth; // reflow
    resultEl.classList.add("pop");
    setTimeout(() => resultEl.classList.remove("pop"), 100);
  }

  function formatDisplay(value) {
    if (value === "Error") return "Error";
    const num = parseFloat(value);
    if (isNaN(num)) return value;
    // If number too large, use exponential
    if (Math.abs(num) >= 1e10) return num.toExponential(4);
    // Trim trailing zeros for decimals
    if (value.includes(".") && !value.endsWith(".")) {
      return parseFloat(value).toString();
    }
    // Add commas for thousands
    const parts = value.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.join(".");
  }

  function setExpression(text) {
    exprEl.textContent = text;
  }

  function showError() {
    state.current = "Error";
    updateDisplay("Error");
    setExpression("");
    state.previous = null;
    state.operator = null;
    state.shouldReset = true;
    calcEl.querySelector(".display").classList.add("error");
    setTimeout(() => calcEl.querySelector(".display").classList.remove("error"), 400);
  }

  /* ── Core Operations ────────────────────────────────────── */
  function calculate(a, b, op) {
    const numA = parseFloat(a);
    const numB = parseFloat(b);
    switch (op) {
      case "+": return numA + numB;
      case "−": return numA - numB;
      case "×": return numA * numB;
      case "÷":
        if (numB === 0) return null; // division by zero
        return numA / numB;
      default: return numB;
    }
  }

  function smartRound(num) {
    // Avoid floating point noise like 0.1+0.2=0.30000000004
    return parseFloat(num.toPrecision(12));
  }

  /* ── Button Handlers ────────────────────────────────────── */
  function handleNumber(value) {
    clearBtn.textContent = "C";
    if (state.shouldReset) {
      state.current = value === "." ? "0." : value;
      state.shouldReset = false;
    } else {
      if (value === "." && state.current.includes(".")) return;
      if (state.current === "0" && value !== ".") {
        state.current = value;
      } else {
        if (state.current.replace("-", "").replace(".", "").length >= 12) return;
        state.current += value;
      }
    }
    updateDisplay(state.current);
  }

  function handleOperator(op) {
    if (state.operator && !state.shouldReset) {
      // Chain calculation
      handleEquals(false);
    }
    state.previous = state.current;
    state.operator = op;
    state.shouldReset = true;
    setExpression(`${formatDisplay(state.current)} ${op}`);
    // Highlight active operator button
    document.querySelectorAll(".key-op").forEach(btn => btn.classList.remove("active"));
    document.querySelector(`[data-value="${op}"]`)?.classList.add("active");
  }

  function handleEquals(addHistory = true) {
    if (!state.operator || state.previous === null) return;
    const result = calculate(state.previous, state.current, state.operator);
    if (result === null) { showError(); return; }
    const rounded = smartRound(result);
    const expr = `${formatDisplay(state.previous)} ${state.operator} ${formatDisplay(state.current)} =`;
    if (addHistory) {
      setExpression(expr);
      pushHistory(expr, rounded.toString());
    }
    state.current = rounded.toString();
    state.previous = null;
    state.operator = null;
    state.shouldReset = true;
    updateDisplay(state.current);
    document.querySelectorAll(".key-op").forEach(btn => btn.classList.remove("active"));
  }

  function handleClear() {
    if (clearBtn.textContent === "AC") {
      // Full clear
      state.current = "0";
      state.previous = null;
      state.operator = null;
      state.shouldReset = false;
      setExpression("");
      document.querySelectorAll(".key-op").forEach(btn => btn.classList.remove("active"));
    } else {
      // Clear entry
      state.current = "0";
      state.shouldReset = false;
      clearBtn.textContent = "AC";
    }
    updateDisplay("0");
  }

  function handleSign() {
    if (state.current === "0" || state.current === "Error") return;
    state.current = state.current.startsWith("-")
      ? state.current.slice(1)
      : "-" + state.current;
    updateDisplay(state.current);
  }

  function handlePercent() {
    if (state.current === "Error") return;
    const val = parseFloat(state.current);
    if (isNaN(val)) return;
    state.current = (val / 100).toString();
    updateDisplay(state.current);
  }

  /* ── History ────────────────────────────────────────────── */
  function pushHistory(expr, value) {
    state.history.unshift({ expr, value });
    if (state.history.length > 20) state.history.pop();
    renderHistory();
  }

  function renderHistory() {
    historyList.innerHTML = "";
    if (state.history.length === 0) {
      historyList.innerHTML = '<li class="history-empty">No calculations yet</li>';
      return;
    }
    state.history.forEach(item => {
      const li = document.createElement("li");
      li.className = "history-item";
      li.innerHTML = `<span class="h-expr">${item.expr}</span><span class="h-val">${formatDisplay(item.value)}</span>`;
      li.addEventListener("click", () => {
        state.current = item.value;
        state.shouldReset = true;
        updateDisplay(item.value);
        setExpression(item.expr);
      });
      historyList.appendChild(li);
    });
  }

  /* ── Event Listeners ────────────────────────────────────── */
  document.querySelectorAll(".key").forEach(btn => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.action;
      const value  = btn.dataset.value;
      ripple(btn);
      switch (action) {
        case "number":   handleNumber(value); break;
        case "operator": handleOperator(value); break;
        case "equals":   handleEquals(); break;
        case "clear":    handleClear(); break;
        case "sign":     handleSign(); break;
        case "percent":  handlePercent(); break;
        case "decimal":  handleNumber("."); break;
      }
    });
  });

  historyToggle.addEventListener("click", () => {
    historyPanel.classList.toggle("open");
    renderHistory();
  });

  clearHistoryBtn.addEventListener("click", () => {
    state.history = [];
    renderHistory();
  });

  /* ── Keyboard Support ────────────────────────────────────── */
  const keyMap = {
    "0": () => handleNumber("0"),
    "1": () => handleNumber("1"),
    "2": () => handleNumber("2"),
    "3": () => handleNumber("3"),
    "4": () => handleNumber("4"),
    "5": () => handleNumber("5"),
    "6": () => handleNumber("6"),
    "7": () => handleNumber("7"),
    "8": () => handleNumber("8"),
    "9": () => handleNumber("9"),
    ".": () => handleNumber("."),
    ",": () => handleNumber("."),
    "+": () => handleOperator("+"),
    "-": () => handleOperator("−"),
    "*": () => handleOperator("×"),
    "/": () => handleOperator("÷"),
    "Enter": () => handleEquals(),
    "=": () => handleEquals(),
    "Backspace": () => {
      if (state.shouldReset || state.current === "Error") return;
      state.current = state.current.length > 1 ? state.current.slice(0, -1) : "0";
      updateDisplay(state.current);
    },
    "Escape": () => { clearBtn.textContent = "AC"; handleClear(); },
    "%": () => handlePercent(),
  };

  document.addEventListener("keydown", (e) => {
    if (keyMap[e.key]) {
      e.preventDefault();
      keyMap[e.key]();
      // Visually flash corresponding button
      flashKey(e.key);
    }
  });

  function flashKey(key) {
    const map = { "Enter": "=", "/": "÷", "*": "×", "-": "−" };
    const target = map[key] || key;
    const btn = document.querySelector(`[data-value="${target}"]`) ||
                (key === "Escape" ? document.getElementById("clearBtn") : null) ||
                (key === "Enter"  ? document.querySelector(".key-eq") : null);
    if (btn) {
      btn.classList.add("active");
      setTimeout(() => btn.classList.remove("active"), 120);
    }
  }

  /* ── Ripple Effect ───────────────────────────────────────── */
  function ripple(btn) {
    const circle = document.createElement("span");
    const diameter = Math.max(btn.clientWidth, btn.clientHeight);
    circle.style.cssText = `
      position: absolute;
      width: ${diameter}px; height: ${diameter}px;
      border-radius: 50%;
      background: rgba(255,255,255,0.12);
      transform: scale(0);
      animation: ripple 0.4s ease-out;
      pointer-events: none;
      top: 50%; left: 50%;
      translate: -50% -50%;
    `;
    btn.appendChild(circle);
    setTimeout(() => circle.remove(), 400);
  }

  /* ── Init ────────────────────────────────────────────────── */
  updateDisplay("0");

})();
