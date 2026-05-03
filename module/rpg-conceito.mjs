/**
 * RPG Conceito Básico — Sistema custom para Foundry VTT v12
 *
 * Sistema narrativo com d6, traços e defeitos.
 */

import { RpgConceitoActor } from "./documents/actor.mjs";
import { RpgConceitoItem } from "./documents/item.mjs";
import { RpgConceitoCharacterSheet } from "./sheets/character-sheet.mjs";
import { RpgConceitoNpcSheet } from "./sheets/npc-sheet.mjs";
import { RpgConceitoItemSheet } from "./sheets/item-sheet.mjs";
import { rollD6, openRollDialog } from "./dice/roll-handler.mjs";
import { ProtagonismTracker } from "./apps/protagonism-tracker.mjs";
import { runBootstrapIfNeeded } from "./bootstrap.mjs";

/* ---------------------------------------- */
/*  Init Hook                               */
/* ---------------------------------------- */

Hooks.once("init", function () {
  console.log("RPG Conceito Básico | Inicializando sistema");

  // Disponibiliza a API do sistema globalmente
  game.rpgConceito = {
    rollD6,
    openRollDialog,
    ProtagonismTracker,
    config: {
      damageStates: [
        { value: 0, key: "perfeito",   color: "#3fb950", emoji: "🟢", label: "Perfeito" },
        { value: 1, key: "machucado",  color: "#d4a72c", emoji: "🟡", label: "Machucado" },
        { value: 2, key: "ferido",     color: "#db8a30", emoji: "🟠", label: "Ferido" },
        { value: 3, key: "foraDeAcao", color: "#da3633", emoji: "🔴", label: "Fora de Ação" },
        { value: 4, key: "morto",      color: "#1f1f1f", emoji: "⚫", label: "Morto" }
      ],
      itemTypes: ["equipment", "consumable", "unique", "spell"]
    }
  };

  // Substitui as classes Document padrão
  CONFIG.Actor.documentClass = RpgConceitoActor;
  CONFIG.Item.documentClass  = RpgConceitoItem;

  // Inicia rolagens com 1d6
  CONFIG.Combat.initiative = {
    formula: "1d6",
    decimals: 0
  };

  // Registra sheets — desliga as padrão e ativa as nossas
  Actors.unregisterSheet("core", ActorSheet);
  Actors.registerSheet("rpg-conceito-basico", RpgConceitoCharacterSheet, {
    types: ["character"],
    makeDefault: true,
    label: "RPG Conceito | Ficha de Personagem"
  });
  Actors.registerSheet("rpg-conceito-basico", RpgConceitoNpcSheet, {
    types: ["npc"],
    makeDefault: true,
    label: "RPG Conceito | Ficha de NPC"
  });

  Items.unregisterSheet("core", ItemSheet);
  Items.registerSheet("rpg-conceito-basico", RpgConceitoItemSheet, {
    makeDefault: true,
    label: "RPG Conceito | Ficha de Item"
  });

  // Settings — Pontos de Infortúnio do mestre (escopo: world)
  game.settings.register("rpg-conceito-basico", "infortunio", {
    name: "Pontos de Infortúnio (Mestre)",
    hint: "Acumulados quando jogadores gastam Pontos de Protagonismo. Ao chegar em 3, o Mestre deve iniciar um Infortúnio.",
    scope: "world",
    config: false,
    type: Number,
    default: 0,
    onChange: () => ProtagonismTracker.refreshOpen()
  });

  game.settings.register("rpg-conceito-basico", "showTracker", {
    name: "Mostrar Tracker de Protagonismo na inicialização",
    hint: "Abre automaticamente o tracker de Pontos de Protagonismo/Infortúnio quando o mundo carrega.",
    scope: "client",
    config: true,
    type: Boolean,
    default: true
  });

  // Helpers Handlebars
  registerHandlebarsHelpers();

  // Pré-carrega templates parciais
  preloadHandlebarsTemplates();
});

/* ---------------------------------------- */
/*  Ready Hook                              */
/* ---------------------------------------- */

Hooks.once("ready", async function () {
  // Popula Traços e Defeitos automaticamente na primeira execução
  await runBootstrapIfNeeded();

  // Abre o tracker se o usuário quiser
  if (game.settings.get("rpg-conceito-basico", "showTracker")) {
    new ProtagonismTracker().render(true);
  }

  // Registra atalho global no console pra rolagem rápida via macro
  ui.notifications.info("RPG Conceito Básico carregado. Use <code>game.rpgConceito.openRollDialog()</code> para rolar.");
});

/* ---------------------------------------- */
/*  Hotbar Drop — cria macro de rolagem    */
/* ---------------------------------------- */

Hooks.on("hotbarDrop", (bar, data, slot) => {
  if (data.type === "rollDialog") {
    const macro = {
      name: "Rolar d6 (Diálogo)",
      type: "script",
      img: "icons/svg/d20.svg",
      command: "game.rpgConceito.openRollDialog();",
      flags: { "rpg-conceito-basico.rollMacro": true }
    };
    Macro.create(macro).then(m => game.user.assignHotbarMacro(m, slot));
    return false;
  }
});

/* ---------------------------------------- */
/*  Helpers Handlebars                     */
/* ---------------------------------------- */

function registerHandlebarsHelpers() {
  Handlebars.registerHelper("eq", (a, b) => a === b);
  Handlebars.registerHelper("neq", (a, b) => a !== b);
  Handlebars.registerHelper("gte", (a, b) => Number(a) >= Number(b));
  Handlebars.registerHelper("lte", (a, b) => Number(a) <= Number(b));
  Handlebars.registerHelper("times", function (n, block) {
    let out = "";
    for (let i = 0; i < n; i++) out += block.fn(i);
    return out;
  });

  // Retorna o objeto do estado de dano atual
  Handlebars.registerHelper("damageState", (points) => {
    const states = game.rpgConceito.config.damageStates;
    const clamped = Math.max(0, Math.min(points ?? 0, 4));
    return states[clamped];
  });

  // Localiza o tipo de item
  Handlebars.registerHelper("itemTypeLabel", (type) => {
    return game.i18n.localize(`RPG.ItemType.${type}`);
  });

  // Concatena strings
  Handlebars.registerHelper("concat", function (...args) {
    args.pop();
    return args.join("");
  });
}

/* ---------------------------------------- */
/*  Pre-carregar templates parciais        */
/* ---------------------------------------- */

async function preloadHandlebarsTemplates() {
  const paths = [
    "systems/rpg-conceito-basico/templates/actor/parts/items-list.hbs",
    "systems/rpg-conceito-basico/templates/actor/parts/damage-track.hbs"
  ];
  return loadTemplates(paths);
}
