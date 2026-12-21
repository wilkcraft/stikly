const koffi = require("koffi");

const user32 = koffi.load("user32.dll");
const is32 = process.arch === "ia32";
const fn = (proto) => user32.func(proto);

const GetWindowLong = fn(
  `intptr_t __stdcall ${is32 ? "GetWindowLongW" : "GetWindowLongPtrW"}(intptr_t hWnd, int nIndex)`,
);
const SetWindowLong = fn(
  `intptr_t __stdcall ${is32 ? "SetWindowLongW" : "SetWindowLongPtrW"}(intptr_t hWnd, int nIndex, intptr_t value)`,
);
const SetWindowPos = fn(
  "bool __stdcall SetWindowPos(intptr_t hWnd, intptr_t after, int X, int Y, int cx, int cy, uint32_t flags)",
);
const FindWindowEx = fn(
  "intptr_t __stdcall FindWindowExW(intptr_t parent, intptr_t after, str16 cls, str16 title)",
);
const SetParent = fn(
  "intptr_t __stdcall SetParent(intptr_t child, intptr_t parent)",
);

const GWL_EXSTYLE = -20;
const WS_EX_TOOLWINDOW = 0x00000080n;
const WS_EX_APPWINDOW = 0x00040000n;
const SWP_NOSIZE = 0x0001;
const SWP_NOMOVE = 0x0002;
const SWP_NOACTIVATE = 0x0010;
const SWP_FRAMECHANGED = 0x0020;
const SWP_SHOWWINDOW = 0x0040;
const HWND_BOTTOM = 1;
const HWND_TOPMOST = -1;
const HWND_NOTOPMOST = -2;
const KEEP = SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE;

function setExStyle(hwnd, style) {
  const current = BigInt(GetWindowLong(hwnd, GWL_EXSTYLE));
  const next = (current & ~WS_EX_TOOLWINDOW & ~WS_EX_APPWINDOW) | style;
  SetWindowLong(hwnd, GWL_EXSTYLE, next);
}

function findDesktopHost() {
  let hwnd = FindWindowEx(0, 0, null, null);
  while (hwnd) {
    if (FindWindowEx(hwnd, 0, "SHELLDLL_DefView", null)) return hwnd;
    hwnd = FindWindowEx(0, hwnd, null, null);
  }
  return 0;
}

function setMode(hwnd, mode) {
  if (mode === "desktop") {
    setExStyle(hwnd, WS_EX_TOOLWINDOW);
    const host = findDesktopHost();
    if (host) SetParent(hwnd, host);
    else console.error("Desktop window not found");
    SetWindowPos(hwnd, HWND_BOTTOM, 0, 0, 0, 0, KEEP | SWP_SHOWWINDOW);
  } else {
    SetParent(hwnd, 0);
    setExStyle(hwnd, WS_EX_APPWINDOW);
    const after = mode === "top" ? HWND_TOPMOST : HWND_NOTOPMOST;
    SetWindowPos(hwnd, after, 0, 0, 0, 0, KEEP | SWP_SHOWWINDOW);
  }
  SetWindowPos(hwnd, 0, 0, 0, 0, 0, KEEP | SWP_FRAMECHANGED);
}

module.exports = { setMode };
