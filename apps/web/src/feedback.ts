const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const stop = (event: Event) => event.stopPropagation();

function iosTap() {
  const label = document.createElement("label");
  const input = document.createElement("input");
  label.setAttribute("aria-hidden", "true");
  label.style.display = "none";
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.tabIndex = -1;
  for (const type of ["click", "change", "input"]) label.addEventListener(type, stop);
  label.append(input);
  document.head.append(label);
  label.click();
  label.remove();
}

export function vibrate(pattern: number | number[]) {
  if ("vibrate" in navigator) navigator.vibrate(pattern);
  else if (isIOS) iosTap();
}

let audio: AudioContext | null = null;
export const unlockAudio = () => {
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  return audio;
};
document.addEventListener("touchend", unlockAudio, { once: true, passive: true });
document.addEventListener("click", unlockAudio, { once: true });
