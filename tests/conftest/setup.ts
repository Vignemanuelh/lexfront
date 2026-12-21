import "@testing-library/jest-dom/vitest";

// Mock global IntersectionObserver & native dialog/popover polyfills for jsdom
if (typeof window !== "undefined") {
  class MockIntersectionObserver implements IntersectionObserver {
    readonly root: Element | Document | null = null;
    readonly rootMargin: string = "";
    readonly thresholds: ReadonlyArray<number> = [];

    constructor(private callback: IntersectionObserverCallback) {}

    observe(_target: Element) {}
    unobserve(_target: Element) {}
    disconnect() {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }

  window.IntersectionObserver = window.IntersectionObserver || MockIntersectionObserver;

  // Polyfill HTMLDialogElement pour jsdom (showModal / close)
  if (typeof HTMLDialogElement !== "undefined") {
    if (typeof HTMLDialogElement.prototype.showModal !== "function") {
      HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute("open", "");
      };
    }
    if (typeof HTMLDialogElement.prototype.close !== "function") {
      HTMLDialogElement.prototype.close = function close(returnValue?: string) {
        if (typeof returnValue === "string") {
          this.returnValue = returnValue;
        }
        this.removeAttribute("open");
        this.dispatchEvent(new Event("close"));
      };
    }
  }

  // Polyfill Popover API léger pour jsdom
  if (typeof HTMLElement !== "undefined") {
    const proto = HTMLElement.prototype as HTMLElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    };
    if (typeof proto.showPopover !== "function") {
      proto.showPopover = function showPopover(this: HTMLElement) {
        this.setAttribute("data-popover-open", "true");
      };
    }
    if (typeof proto.hidePopover !== "function") {
      proto.hidePopover = function hidePopover(this: HTMLElement) {
        this.removeAttribute("data-popover-open");
      };
    }
  }

  if (!window.matchMedia) {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  }

  const createMemoryStorage = (): Storage => {
    let store: Record<string, string> = {};
    return {
      get length() {
        return Object.keys(store).length;
      },
      clear: () => {
        store = {};
      },
      getItem: (key: string) => (key in store ? store[key] : null),
      key: (index: number) => Object.keys(store)[index] ?? null,
      removeItem: (key: string) => {
        delete store[key];
      },
      setItem: (key: string, value: string) => {
        store[key] = String(value);
      },
    };
  };

  for (const prop of ["localStorage", "sessionStorage"] as const) {
    const current = window[prop];
    if (!current || typeof current.getItem !== "function") {
      const storage = createMemoryStorage();
      Object.defineProperty(window, prop, { value: storage, configurable: true });
      Object.defineProperty(globalThis, prop, { value: storage, configurable: true });
    }
  }
}
