"use strict";
const $ = (id) => document.getElementById(id);
let elapsed = 0,
  base = 0,
  anchor = 0,
  running = false,
  started = false,
  finished = false,
  loop = null,
  lastStage = -1,
  lastMeta = false,
  wake = null,
  audio = null,
  installEvent = null;
function getSaved() {
  try {
    return JSON.parse(localStorage.getItem("v60-settings") || "{}") ?? {};
  } catch {
    return {};
  }
}
const saved = getSaved();
if (Number.isInteger(saved.dose) && saved.dose >= 5 && saved.dose <= 60)
  $("dose").value = saved.dose;
if ([...$("ratio").options].some((o) => o.value === saved.ratio))
  $("ratio").value = saved.ratio;
if (typeof saved.sound === "boolean") $("sound").checked = saved.sound;
if (typeof saved.awake === "boolean") $("awake").checked = saved.awake;
function save() {
  try {
    localStorage.setItem(
      "v60-settings",
      JSON.stringify({
        dose: dose(),
        ratio: $("ratio").value,
        sound: $("sound").checked,
        awake: $("awake").checked,
      }),
    );
  } catch {}
}
function dose() {
  return Math.max(
    5,
    Math.min(
      60,
      Math.round($("dose").value === "" ? 15 : Number($("dose").value)),
    ),
  );
}
function recipe() {
  const d = dose(),
    total = Math.round(d * Number($("ratio").value)),
    bloom = d * 3,
    mid = Math.round(total * 0.6);
  return {
    total,
    steps: [
      {
        t: 0,
        n: "Pré-infusão",
        q: bloom,
        add: bloom,
        a: `Adicione ${bloom} g em círculos, molhando todo o pó.`,
      },
      {
        t: 15,
        n: "Aguarde o bloom",
        q: bloom,
        add: 0,
        a: "Aguarde até 00:40, sem adicionar água.",
      },
      {
        t: 40,
        n: "Segundo despejo",
        q: mid,
        add: mid - bloom,
        a: `Adicione ${mid - bloom} g até a balança marcar ${mid} g.`,
      },
      {
        t: 70,
        n: "Pausa",
        q: mid,
        add: 0,
        a: "Deixe o nível da água baixar até 01:20.",
      },
      {
        t: 80,
        n: "Terceiro despejo",
        q: total,
        add: total - mid,
        a: `Adicione os últimos ${total - mid} g até 01:45.`,
      },
      {
        t: 105,
        n: "Drenagem final",
        q: total,
        add: 0,
        a: "Aguarde a drenagem, sem adicionar mais água.",
      },
    ],
  };
}
const fmt = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function initAudio() {
  if (!$("sound").checked) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume().catch(() => {});
  } catch {}
}
function beep() {
  if (!$("sound").checked || !audio || audio.state !== "running") return;
  try {
    const o = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime;
    o.type = "sine";
    o.frequency.value = 740;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + 0.31);
  } catch {}
}
async function lockScreen() {
  if (
    !$("awake").checked ||
    !running ||
    !("wakeLock" in navigator) ||
    document.visibilityState !== "visible" ||
    wake
  )
    return;
  try {
    const lock = await navigator.wakeLock.request("screen");
    if (wake || !running || document.hidden || !$("awake").checked) {
      await lock.release();
      return;
    }
    wake = lock;
    lock.addEventListener("release", () => {
      if (wake === lock) wake = null;
    });
  } catch {}
}
function unlock() {
  if (wake) {
    const lock = wake;
    wake = null;
    lock.release().catch(() => {});
  }
}
function setText(id, value) {
  const element = $(id);
  if (element.textContent !== value) element.textContent = value;
}
function draw() {
  const { total, steps } = recipe();
  let i = 0;
  steps.forEach((s, j) => {
    if (elapsed >= s.t) i = j;
  });
  const s = steps[i];
  setText("total", total + " g");
  setText("clock", fmt(elapsed));
  $("ring").setAttribute(
    "stroke-dashoffset",
    590.62 * (1 - Math.min(elapsed, 180) / 180),
  );
  setText(
    "state",
    finished
      ? "CONCLUÍDO"
      : running
        ? "EXTRAINDO"
        : started
          ? "PAUSADO"
          : "PRONTO",
  );
  setText(
    "next",
    finished
      ? "Tempo total"
      : !started
        ? "Meta: 03:00"
        : i < steps.length - 1
          ? "Próxima etapa em " +
            fmt(Math.ceil(Math.max(0, steps[i + 1].t - elapsed)))
          : elapsed < 180
            ? "Meta: 03:00"
            : "Verifique a drenagem",
  );
  setText("stage", finished ? "Café pronto!" : s.n);
  setText("amount", (finished ? total : s.q) + " g");
  setText(
    "instruction",
    finished
      ? "Retire o coador, homogeneíze a bebida e sirva."
      : !started
        ? "Inicie o timer e umedeça todo o café."
        : elapsed >= 180
          ? "Tempo de referência atingido. Conclua quando terminar a drenagem."
          : s.a,
  );
  setText(
    "start",
    finished
      ? "Novo preparo"
      : running
        ? "Ⅱ Pausar"
        : started
          ? "▶ Continuar"
          : "▶ Iniciar",
  );
  $("finish").disabled = !started || finished;
  $("dose").disabled = started && !finished;
  $("ratio").disabled = started && !finished;
  const key = [total, steps[0].q, i, started, finished].join("-");
  if ($("steps").dataset.key !== key) {
    $("steps").dataset.key = key;
    $("steps").innerHTML = steps
      .map(
        (s, j) =>
          `<div class="step ${started ? (finished || j < i ? "done" : j === i ? "active" : "") : ""}"><time>${fmt(s.t)}</time><div>${s.n}<small>${s.add ? "Adicionar " + s.add + " g" : "Sem despejo"}</small></div><b>${s.q} g</b></div>`,
      )
      .join("");
  }
  if (running && i !== lastStage) {
    if (lastStage >= 0) beep();
    lastStage = i;
  }
  if (running && elapsed >= 180 && !lastMeta) {
    beep();
    lastMeta = true;
  }
}
function tick() {
  if (running) {
    elapsed = base + (Date.now() - anchor) / 1000;
    draw();
  }
}
function stop() {
  if (running) elapsed = base + (Date.now() - anchor) / 1000;
  running = false;
  clearInterval(loop);
  unlock();
}
function reset() {
  stop();
  elapsed = 0;
  base = 0;
  started = false;
  finished = false;
  lastStage = -1;
  lastMeta = false;
  draw();
}
$("start").onclick = () => {
  if (finished) {
    reset();
    return;
  }
  if (running) {
    stop();
    draw();
    return;
  }
  $("dose").value = dose();
  save();
  initAudio();
  started = true;
  running = true;
  base = elapsed;
  anchor = Date.now();
  loop = setInterval(tick, 150);
  lockScreen();
  draw();
};
$("finish").onclick = () => {
  stop();
  finished = true;
  draw();
};
$("reset").onclick = reset;
$("dose").oninput = () => {
  save();
  draw();
};
$("dose").onchange = () => {
  $("dose").value = dose();
  save();
  draw();
};
$("ratio").onchange = () => {
  save();
  draw();
};
$("sound").onchange = () => {
  save();
  initAudio();
};
$("awake").onchange = () => {
  save();
  $("awake").checked ? lockScreen() : unlock();
};
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    tick();
    lockScreen();
  }
});
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installEvent = e;
  $("install").hidden = false;
});
$("install").onclick = async () => {
  if (!installEvent) return;
  const promptEvent = installEvent;
  installEvent = null;
  $("install").hidden = true;
  try {
    await promptEvent.prompt();
  } catch {
    setText("notice", "Tente instalar pelo menu do navegador.");
  }
};
window.addEventListener("appinstalled", () => {
  installEvent = null;
  $("install").hidden = true;
  setText("notice", "Aplicativo instalado.");
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http"))
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() =>
      setText(
        "notice",
        "Não foi possível ativar o modo offline. Recarregue com conexão.",
      ),
    );
draw();
