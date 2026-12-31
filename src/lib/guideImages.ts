type Source = string | File;
type Download = (path: string, signal: AbortSignal) => Promise<Blob>;
type Item = {
  url?: string;
  bytes: number;
  listeners: Set<() => void>;
  controller: AbortController;
  expiry?: ReturnType<typeof setTimeout>;
};

// Chỉ giữ ảnh vừa xem trong RAM. Không ghi ảnh riêng tư vào localStorage.
const idleMs = 5 * 60_000;
const maxIdleBytes = 32 * 1024 * 1024;

export class GuideImages {
  private items = new Map<Source, Item>();
  private download: Download;

  constructor(download: Download) {
    this.download = download;
  }

  read(ref: Source) {
    return this.items.get(ref)?.url;
  }

  subscribe(ref: Source, notify: () => void) {
    let item = this.items.get(ref);
    if (!item) {
      item = {
        bytes: 0,
        listeners: new Set(),
        controller: new AbortController(),
      };
      this.items.set(ref, item);
      void this.load(ref, item);
    }
    clearTimeout(item.expiry);
    item.listeners.add(notify);

    return () => {
      item.listeners.delete(notify);
      if (item.listeners.size || this.items.get(ref) !== item) return;
      // Giữ yêu cầu vừa bắt đầu khi React chuyển giữa hai màn hình.
      const delay = typeof ref === "string" && item.url ? idleMs : 150;
      item.expiry = setTimeout(() => this.drop(ref, item), delay);
      this.items.delete(ref);
      this.items.set(ref, item);
      this.trim();
    };
  }

  private async load(ref: Source, item: Item) {
    try {
      const blob =
        typeof ref === "string"
          ? await this.download(ref, item.controller.signal)
          : ref;
      if (this.items.get(ref) !== item) return;
      item.url = URL.createObjectURL(blob);
      item.bytes = blob.size;
    } catch {
      if (this.items.get(ref) !== item) return;
      item.url = "";
    }
    for (const notify of item.listeners) notify();
  }

  private trim() {
    let bytes = 0;
    for (const item of this.items.values())
      if (!item.listeners.size) bytes += item.bytes;
    for (const [ref, item] of this.items) {
      if (bytes <= maxIdleBytes) break;
      if (item.listeners.size) continue;
      bytes -= item.bytes;
      this.drop(ref, item);
    }
  }

  private drop(ref: Source, item: Item) {
    if (this.items.get(ref) !== item) return;
    this.items.delete(ref);
    clearTimeout(item.expiry);
    if (item.url) URL.revokeObjectURL(item.url);
    else item.controller.abort();
  }

  clear() {
    for (const [ref, item] of this.items) this.drop(ref, item);
  }
}
