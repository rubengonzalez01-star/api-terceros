const API = "https://pokeapi.co/api/v2";
const PER = 24;
const ES = {normal:"Normal",fire:"Fuego",water:"Agua",electric:"Eléctrico",grass:"Planta",ice:"Hielo",fighting:"Lucha",poison:"Veneno",ground:"Tierra",flying:"Volador",psychic:"Psíquico",bug:"Bicho",rock:"Roca",ghost:"Fantasma",dragon:"Dragón",dark:"Siniestro",steel:"Acero",fairy:"Hada"};
const COL = {normal:"#8a8a6e",fire:"#e8671f",water:"#3d83d6",electric:"#c9a00c",grass:"#4a9c3f",ice:"#4fb3b3",fighting:"#b3302a",poison:"#9040a0",ground:"#b08a3c",flying:"#7a8fd8",psychic:"#d8467a",bug:"#8a9a1b",rock:"#9a8530",ghost:"#6a4f8a",dragon:"#5a35d6",dark:"#5a4a40",steel:"#7a8a9a",fairy:"#d070a0"};
const STAT = {hp:"PS",attack:"Ataque",defense:"Defensa","special-attack":"At. esp.","special-defense":"Def. esp.",speed:"Velocidad"};
const $ = id => document.getElementById(id);
const cache = {};
let all = [], list = [], page = 0, token = 0;

const idOf = url => +url.split("/").filter(Boolean).pop();
const get = async path => {
  if (cache[path]) return cache[path];
  const r = await fetch(API + path);
  if (!r.ok) throw new Error(r.status);
  return (cache[path] = await r.json());
};
const typeChip = t => `<span class="t" style="background:${COL[t]||"#777"}">${ES[t]||t}</span>`;

async function init() {
  try {
    const [pk, ty] = await Promise.all([get("/pokemon?limit=1025"), get("/type")]);
    all = list = pk.results.map(p => ({name: p.name, id: idOf(p.url)}));
    ty.results.filter(t => ES[t.name]).forEach(t => {
      $("type").insertAdjacentHTML("beforeend", `<option value="${t.name}">${ES[t.name]}</option>`);
    });
    render();
  } catch (e) {
    $("status").textContent = "No se pudo conectar con PokeAPI. Revisa tu conexión e inténtalo de nuevo.";
  }
}

async function applyFilters() {
  const q = $("q").value.trim().toLowerCase(), type = $("type").value;
  let base = all;
  if (type) {
    $("status").textContent = "Filtrando…";
    const d = await get("/type/" + type);
    const ids = new Set(d.pokemon.map(p => idOf(p.pokemon.url)));
    base = all.filter(p => ids.has(p.id));
  }
  list = q ? base.filter(p => p.name.includes(q) || String(p.id) === q.replace("#", "")) : base;
  page = 0;
  render();
}

async function render() {
  const my = ++token;
  const slice = list.slice(page * PER, page * PER + PER);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  $("status").textContent = list.length ? `${list.length} Pokémon` : "Sin resultados. Prueba con otro nombre o tipo.";
  $("pg").textContent = `Página ${page + 1} de ${pages}`;
  $("prev").disabled = page === 0;
  $("next").disabled = page >= pages - 1;
  $("grid").innerHTML = "";
  const data = await Promise.all(slice.map(p => get("/pokemon/" + p.id).catch(() => null)));
  if (my !== token) return;
  $("grid").innerHTML = data.filter(Boolean).map(d => `
    <li><button class="poke" data-id="${d.id}">
      <img loading="lazy" alt="" src="${d.sprites.other["official-artwork"].front_default || d.sprites.front_default || ""}">
      <small>#${String(d.id).padStart(4, "0")}</small><b>${d.name}</b>
      <div class="types">${d.types.map(t => typeChip(t.type.name)).join("")}</div>
    </button></li>`).join("");
}

async function openDetail(id) {
  $("detail").innerHTML = "<p>Cargando…</p>";
  $("dlg").showModal();
  try {
    const [d, s] = await Promise.all([get("/pokemon/" + id), get("/pokemon-species/" + id)]);
    const nameEs = (s.names.find(n => n.language.name === "es") || {}).name || d.name;
    const flavor = (s.flavor_text_entries.find(f => f.language.name === "es") || {flavor_text: ""}).flavor_text.replace(/[\n\f]/g, " ");
    $("detail").innerHTML = `
      <img alt="${nameEs}" src="${d.sprites.other["official-artwork"].front_default || ""}">
      <h2>${nameEs}</h2>
      <div class="types">${d.types.map(t => typeChip(t.type.name)).join("")}</div>
      <p>${flavor}</p>
      <div class="facts"><span>Altura: ${d.height / 10} m</span><span>Peso: ${d.weight / 10} kg</span></div>
      ${d.stats.map(st => `<div class="stat"><span>${STAT[st.stat.name] || st.stat.name}</span><b>${st.base_stat}</b>
        <div class="track"><i style="width:${Math.min(100, st.base_stat / 2)}%"></i></div></div>`).join("")}
      <button class="close" id="x">Cerrar</button>`;
    $("x").onclick = () => $("dlg").close();
  } catch (e) {
    $("detail").innerHTML = `<p>No se pudo cargar este Pokémon.</p><button class="close" id="x">Cerrar</button>`;
    $("x").onclick = () => $("dlg").close();
  }
}

let timer;
$("q").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(applyFilters, 250); });
$("type").addEventListener("change", applyFilters);
$("prev").onclick = () => { page--; render(); scrollTo({top: 0}); };
$("next").onclick = () => { page++; render(); scrollTo({top: 0}); };
$("grid").addEventListener("click", e => { const b = e.target.closest(".poke"); if (b) openDetail(b.dataset.id); });
$("dlg").addEventListener("click", e => { if (e.target === $("dlg")) $("dlg").close(); });
init();
