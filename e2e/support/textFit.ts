/**
 * Finds text that is not shown in full. Runs inside the page, so it must not use anything outside itself.
 *
 * Every visible piece of text is measured as it is drawn (its ink: accents, descenders, the overhang of italics) and compared
 * with everything that could cut it: ancestors that hide or scroll what sticks out, an ellipsis, its own button, pill or table
 * cell, and the window. Values and placeholders of fields are measured too.
 */
export function findCutText(): string[] {
  const problems = new Set<string>();
  const tolerance = 1;
  const context = document.createElement("canvas").getContext("2d")!;

  const describe = (element: Element) => `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}.${(element.getAttribute("class") ?? "").split(/\s+/).slice(0, 5).join(".")}`;
  const isHidden = (element: Element) => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      // sr-only: clipped away completely.
      const style = getComputedStyle(node);
      if (style.position === "absolute" && style.overflow === "hidden" && (style.clipPath === "inset(50%)" || node.clientWidth <= 1)) return true;
    }
    return !(element as HTMLElement).checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  // The certificate is the institution's own design, drawn to scale; data-cut-on-purpose is a band that runs off the page.
  const isOther = (element: Element) => Boolean(element.closest("[data-certificate-page], [data-cut-on-purpose], script, style, noscript, option, textarea, svg, nextjs-portal"));

  /** How wide the text is when drawn in the element's own type. */
  function measure(text: string, style: CSSStyleDeclaration) {
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    context.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
    return context.measureText(style.textTransform === "uppercase" ? text.toUpperCase() : text);
  }

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent?.replace(/\s+/g, " ").trim();
    const element = node.parentElement;
    if (!text || !element || isOther(element) || isHidden(element)) continue;
    // With a modal dialog open, only the dialog is being read.
    const dialog = document.querySelector("dialog:modal");
    if (dialog && !dialog.contains(element)) continue;

    const style = getComputedStyle(element);
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
    if (lines.length === 0) continue;
    const metrics = measure(text, style);
    const label = `“${text.slice(0, 60)}” in ${describe(element)}`;

    for (const line of lines) {
      // The box of a line of text starts at the font's own ascent; the ink is smaller than it, or larger for some letters.
      const baseline = line.top + metrics.fontBoundingBoxAscent * (line.height / (metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent));
      const ink = {
        left: line.left - (lines.length === 1 ? Math.max(0, metrics.actualBoundingBoxLeft) : 0),
        right: lines.length === 1 ? Math.max(line.left + metrics.actualBoundingBoxRight, line.right - Math.max(0, parseFloat(style.letterSpacing) || 0)) : line.right,
        top: baseline - metrics.actualBoundingBoxAscent,
        bottom: baseline + metrics.actualBoundingBoxDescent,
      };
      let scrollsX = false;
      let scrollsY = false;
      for (let box: Element | null = element; box && box !== document.documentElement; box = box.parentElement) {
        const boxStyle = getComputedStyle(box);
        if (boxStyle.display === "inline" || boxStyle.display === "contents") continue;
        const rect = box.getBoundingClientRect();
        const inner = { left: rect.left + box.clientLeft, top: rect.top + box.clientTop, right: rect.right - parseFloat(boxStyle.borderRightWidth), bottom: rect.bottom - parseFloat(boxStyle.borderBottomWidth) };
        // Rotated elements have larger rectangles than their own box: not comparable.
        if (boxStyle.rotate !== "none" || /matrix\((?!1, 0, 0, 1)/.test(boxStyle.transform)) break;
        const cutsX = boxStyle.overflowX !== "visible";
        const cutsY = boxStyle.overflowY !== "visible";
        if (cutsX && !scrollsX) {
          if (ink.left < inner.left - tolerance || ink.right > inner.right + tolerance) problems.add(`cut at the side: ${label}, by ${describe(box)}`);
          if (boxStyle.overflowX !== "hidden" && boxStyle.overflowX !== "clip" && box.scrollWidth > box.clientWidth + tolerance) scrollsX = true;
        }
        if (cutsY && !scrollsY) {
          const scrolls = (boxStyle.overflowY === "auto" || boxStyle.overflowY === "scroll") && box.scrollHeight > box.clientHeight;
          if (scrolls) scrollsY = true;
          else if (ink.top < inner.top - tolerance || ink.bottom > inner.bottom + tolerance) problems.add(`cut above or below: ${label}, by ${describe(box)}`);
        }
        const inset = /^inset\((.+?)\)$/.exec(boxStyle.clipPath);
        if (inset) {
          const values = inset[1].split(" ").map((value) => (value.endsWith("%") ? (parseFloat(value) / 100) * rect.height : parseFloat(value)));
          const [top, right = top, bottom = top, left = right] = values;
          if (ink.top < rect.top + top - tolerance || ink.bottom > rect.bottom - bottom + tolerance || ink.left < rect.left + left - tolerance || ink.right > rect.right - right + tolerance) problems.add(`cut by a mask: ${label}, by ${describe(box)}`);
        }
        if (boxStyle.textOverflow === "ellipsis" && box.scrollWidth > box.clientWidth) problems.add(`ends in an ellipsis: ${label}`);
        if (boxStyle.webkitLineClamp !== "none" && box.scrollHeight > box.clientHeight + tolerance) problems.add(`cut after some lines: ${label}`);
        // Its own button, pill or cell.
        const isBox = /^(BUTTON|TD|TH|LABEL)$/.test(box.tagName) || (box.tagName === "A" && boxStyle.borderLeftWidth !== "0px") || parseFloat(boxStyle.borderTopLeftRadius) >= 12;
        if (isBox && (line.left < rect.left - tolerance || line.right > rect.right + tolerance || ink.top < rect.top - tolerance || ink.bottom > rect.bottom + tolerance)) problems.add(`larger than its box: ${label}, in ${describe(box)}`);
        if (boxStyle.position === "fixed") break;
      }
      if (!scrollsX && (ink.left < -tolerance || ink.right > document.documentElement.clientWidth + tolerance)) problems.add(`beyond the window: ${label}`);
    }
  }

  for (const field of document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea")) {
    if (isHidden(field) || field.closest("[data-certificate-page]") || /^(checkbox|radio|range|color|file|hidden)$/.test(field.type)) continue;
    const dialog = document.querySelector("dialog:modal");
    if (dialog && !dialog.contains(field)) continue;
    const style = getComputedStyle(field);
    // Not clientWidth: for a text field some browsers leave its padding out of it.
    const room = field.getBoundingClientRect().width - ["borderLeftWidth", "borderRightWidth", "paddingLeft", "paddingRight"].reduce((sum, side) => sum + parseFloat(style[side as "paddingLeft"]), 0);
    const name = describe(field);
    if (field instanceof HTMLTextAreaElement) {
      if (field.readOnly && field.scrollHeight > field.clientHeight + tolerance) problems.add(`does not fit its field: “${field.value.slice(0, 60)}” in ${name}`);
    } else {
      // Free text that somebody types scrolls with the cursor, as in every form. A certificate ID has to be seen as a whole.
      const typed = field instanceof HTMLInputElement && (field.readOnly || field.name === "certificateUid" || !field.value) ? field.value || field.placeholder : "";
      const shown = field instanceof HTMLSelectElement ? field.selectedOptions[0]?.text ?? "" : typed;
      // Browsers draw dates in their own way; the field must be as wide as it wants to be.
      if (field.type === "date" || field.type === "password") continue;
      // A select keeps about 20 px for its arrow, unless the padding already does.
      const arrow = field instanceof HTMLSelectElement && style.appearance !== "none" ? 20 : 0;
      const width = measure(shown, style).width;
      if (width > room - arrow + tolerance) problems.add(`does not fit its field: “${shown.slice(0, 60)}” (${Math.round(width)} px in ${Math.round(room - arrow)} px) in ${name}`);
    }
  }
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) problems.add(`the page scrolls sideways (${document.documentElement.scrollWidth} px in ${document.documentElement.clientWidth} px)`);
  return [...problems];
}
