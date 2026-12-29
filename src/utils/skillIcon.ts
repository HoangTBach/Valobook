// Chỉ lưu điểm ảnh. SVG không được chèn vào DOM của ứng dụng hoặc lưu ở bucket công khai.
export async function skillIconFile(file: File) {
  if (!/\.svg$/i.test(file.name) || !file.size || file.size > 512 * 1024) {
    throw new Error("Chọn biểu tượng SVG tối đa 512 KB.");
  }
  const source = await file.text();
  const error = new Error(
    "Không đọc được biểu tượng. Hãy chọn SVG tĩnh có hình vẽ.",
  );
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw error;
  const doc = new DOMParser().parseFromString(source, "image/svg+xml");
  const root = doc.documentElement;
  if (
    root.localName !== "svg" ||
    root.namespaceURI !== "http://www.w3.org/2000/svg" ||
    doc.querySelector(
      "parsererror, script, foreignObject, animate, animateTransform, set",
    )
  )
    throw error;
  const size = 384;
  // Dùng viewBox để cả các icon xuất ở cỡ 16px vẫn nét khi hiển thị lớn.
  if (root.hasAttribute("viewBox")) {
    root.setAttribute("width", String(size));
    root.setAttribute("height", String(size));
  }
  const blob = new Blob([new XMLSerializer().serializeToString(root)], {
    type: "image/svg+xml",
  });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw error;
    const ratio = size / Math.max(img.naturalWidth, img.naturalHeight);
    const w = img.naturalWidth * ratio,
      h = img.naturalHeight * ratio;
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    const pixels = ctx.getImageData(0, 0, size, size).data;
    let visible = false,
      dark = true;
    for (let i = 0; i < pixels.length; i += 4) {
      if (!pixels[i + 3]) continue;
      visible = true;
      if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 85) {
        dark = false;
        break;
      }
    }
    if (!visible) throw error;
    if (dark) {
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, size, size);
    }
    const png = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!png) throw error;
    return new File([png], "skill.png", { type: "image/png" });
  } catch {
    throw error;
  } finally {
    URL.revokeObjectURL(url);
  }
}
