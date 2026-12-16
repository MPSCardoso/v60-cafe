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
const defaults = {
  standard: { dose: Number($("dose").defaultValue), ratio: $("ratio").value },
  kasuya: { dose: 20, ratio: "15" },
};
const preferences = {
  // Versões anteriores salvavam a dose e a proporção na raiz.
  standard: saved.standard ?? { dose: saved.dose, ratio: saved.ratio },
  kasuya: saved.kasuya ?? {},
};
function isKasuya() {
  return $("method").value === "kasuya";
}
function restoreRecipe() {
  const method = $("method").value;
  const { dose, ratio } = preferences[method];
  $("dose").value =
    Number.isInteger(dose) && dose >= 5 && dose <= 60
      ? dose
      : defaults[method].dose;
  $("ratio").value = [...$("ratio").options].some((o) => o.value === ratio)
    ? ratio
    : defaults[method].ratio;
  $("profileField").hidden = !isKasuya();
}
if (saved.method === "kasuya") $("method").value = saved.method;
if ([...$("profile").options].some((o) => o.value === saved.profile))
  $("profile").value = saved.profile;
restoreRecipe();
if (typeof saved.sound === "boolean") $("sound").checked = saved.sound;
if (typeof saved.awake === "boolean") $("awake").checked = saved.awake;
function save() {
  const method = $("method").value;
  preferences[method] = { dose: dose(), ratio: $("ratio").value };
  try {
    localStorage.setItem(
      "v60-settings",
      JSON.stringify({
        ...preferences,
        method,
        profile: $("profile").value,
        sound: $("sound").checked,
        awake: $("awake").checked,
      }),
    );
  } catch {}
}
function dose() {
  const value = $("dose").value || defaults[$("method").value].dose;
  return Math.max(5, Math.min(60, Math.round(Number(value))));
}
function recipe() {
  const d = dose(),
    total = Math.round(d * Number($("ratio").value));
  if (isKasuya()) return kasuyaRecipe(total, $("profile").value);
  const bloom = d * 3,
    mid = Math.round(total * 0.6);
  return {
    total,
    goal: 180,
    duration: "2:30–3:00",
    temperature: "93 °C",
    grind: "média-fina",
    guide: "Tempos de referência para 15 g. Ajuste a moagem e o ritmo dos despejos conforme o café. Conclua quando a drenagem terminar.",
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
function kasuyaRecipe(total, profile) {
  // Escale os pesos acumulados da receita de 300 g para evitar erros de soma.
  const first = { sweet: 50, balanced: 60, bright: 70 }[profile];
  const targets = [first, 120, 180, 240, 300].map((weight) =>
    Math.round((total * weight) / 300),
  );
  const goal = 210;
  const steps = [0, 45, 90, 130, 160].map((t, i) => {
    const q = targets[i];
    const add = q - (targets[i - 1] ?? 0);
    return {
      t,
      n: `${i + 1}º despejo de 5`,
      q,
      add,
      a:
        i === 4
          ? `Adicione os últimos ${add} g e deixe drenar até ${fmt(goal)}.`
          : `Adicione ${add} g em círculos. Espere a água quase escoar.`,
    };
  });
  steps.push({
    t: goal,
    n: "Retire o coador",
    q: total,
    add: 0,
    a: "Retire o V60 e toque em Concluir para encerrar o preparo.",
  });
  return {
    total,
    goal,
    duration: "3:30",
    temperature: "92 °C",
    grind: "grossa",
    guide: "Os dois primeiros despejos usam 40% da água. Comece com menos água para realçar a doçura ou com mais para destacar a acidez. Divida os 60% restantes em três despejos. Tempos de referência para 20 g de café e 300 g de água.",
    steps,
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
  const { total, goal, duration, temperature, grind, guide, steps } = recipe();
  let i = 0;
  steps.forEach((s, j) => {
    if (elapsed >= s.t) i = j;
  });
  const s = steps[i];
  const atGoal = elapsed >= goal;
  setText("total", total + " g");
  setText("temperature", temperature);
  setText("duration", duration);
  setText("grind", grind);
  setText("guide", guide);
  setText("clock", fmt(elapsed));
  $("ring").setAttribute(
    "stroke-dashoffset",
    590.62 * (1 - Math.min(elapsed, goal) / goal),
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
  let next = "Meta: " + fmt(goal);
  if (finished) next = "Tempo total";
  else if (atGoal) next = isKasuya() ? "Meta atingida" : "Verifique a drenagem";
  else if (started && steps[i + 1])
    next = "Próxima etapa em " + fmt(Math.ceil(steps[i + 1].t - elapsed));
  setText("next", next);
  setText("stage", finished ? "Café pronto!" : s.n);
  setText("amount", (finished ? total : s.q) + " g");
  setText(
    "instruction",
    finished
      ? "Retire o coador, homogeneíze a bebida e sirva."
      : !started
        ? `Use moagem ${grind}. Inicie o timer junto com o primeiro despejo.`
        : atGoal && !isKasuya()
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
  for (const id of ["method", "profile", "dose", "ratio"])
    $(id).disabled = started && !finished;
  const key = [$("method").value, total, steps[0].q, i, started, finished].join("-");
  if ($("steps").dataset.key !== key) {
    $("steps").dataset.key = key;
    $("steps").innerHTML = steps
      .map(
        (s, j) =>
          `<div class="step ${started ? (finished || j < i ? "done" : j === i ? "active" : "") : ""}"><time>${fmt(s.t)}</time><div>${s.n}<small>${s.add ? "Adicionar " + s.add + " g" : "Sem despejo"}</small></div><b>${s.q} g</b></div>`,
      )
      .join("");
  }
  if (running) {
    // No 4:6, a última etapa e a meta coincidem.
    if ((lastStage >= 0 && i !== lastStage) || (atGoal && !lastMeta)) beep();
    lastStage = i;
    lastMeta = atGoal;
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
function updateRecipe() {
  save();
  if (finished) reset();
  else draw();
}
$("method").onchange = () => {
  restoreRecipe();
  updateRecipe();
};
$("profile").onchange = updateRecipe;
$("dose").oninput = updateRecipe;
$("dose").onchange = () => {
  $("dose").value = dose();
  updateRecipe();
};
$("ratio").onchange = updateRecipe;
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
