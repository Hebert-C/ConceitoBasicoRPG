/**
 * Sistema de rolagens — d6 com vantagem (maior de 2d6) ou desvantagem (menor de 2d6).
 *
 * Tabela de resultados:
 *   1     → Falha Crítica
 *   2-3   → Falha
 *   4-5   → Sucesso Parcial
 *   6     → Sucesso Crítico
 */

const RESULT_TABLE = [
  { min: 1, max: 1, key: "criticalFailure", label: "Falha Crítica",   cssClass: "result-crit-fail",   color: "#da3633" },
  { min: 2, max: 3, key: "failure",         label: "Falha",            cssClass: "result-fail",        color: "#db8a30" },
  { min: 4, max: 5, key: "partial",         label: "Sucesso Parcial",  cssClass: "result-partial",     color: "#d4a72c" },
  { min: 6, max: 6, key: "criticalSuccess", label: "Sucesso Crítico",  cssClass: "result-crit-success", color: "#3fb950" }
];

function classifyRoll(value) {
  return RESULT_TABLE.find(r => value >= r.min && value <= r.max);
}

/**
 * Abre o diálogo perguntando o tipo de rolagem (Normal/Vantagem/Desvantagem)
 * e qualquer descrição opcional.
 *
 * @param {object} options
 * @param {Actor}  [options.actor]    Ator que está rolando.
 * @param {string} [options.flavor]   Texto descritivo do teste.
 */
export async function openRollDialog({ actor = null, flavor = "" } = {}) {
  // Sugere traços/defeitos do ator pra ajudar o jogador a lembrar
  let traitHint = "";
  let flawHint = "";
  if (actor) {
    traitHint = actor.system?.trait || "";
    flawHint  = actor.system?.flaw  || "";
  }

  const content = await renderTemplate(
    "systems/rpg-conceito-basico/templates/dialog/roll-dialog.hbs",
    { traitHint, flawHint, flavor }
  );

  return new Promise((resolve) => {
    new Dialog({
      title: actor ? `Rolagem — ${actor.name}` : "Rolagem de Teste",
      content,
      buttons: {
        disadvantage: {
          icon: '<i class="fas fa-arrow-down"></i>',
          label: "Desvantagem",
          callback: html => {
            const f = html.find('input[name="flavor"]').val() || flavor;
            resolve(rollD6({ actor, mode: "disadvantage", flavor: f }));
          }
        },
        normal: {
          icon: '<i class="fas fa-dice-d6"></i>',
          label: "Normal",
          callback: html => {
            const f = html.find('input[name="flavor"]').val() || flavor;
            resolve(rollD6({ actor, mode: "normal", flavor: f }));
          }
        },
        advantage: {
          icon: '<i class="fas fa-arrow-up"></i>',
          label: "Vantagem",
          callback: html => {
            const f = html.find('input[name="flavor"]').val() || flavor;
            resolve(rollD6({ actor, mode: "advantage", flavor: f }));
          }
        }
      },
      default: "normal",
      close: () => resolve(null)
    }, {
      classes: ["rpg-conceito", "roll-dialog"],
      width: 460
    }).render(true);
  });
}

/**
 * Executa a rolagem e posta o resultado no chat.
 *
 * @param {object} options
 * @param {Actor}  [options.actor]
 * @param {"normal"|"advantage"|"disadvantage"} options.mode
 * @param {string} [options.flavor]
 */
export async function rollD6({ actor = null, mode = "normal", flavor = "" } = {}) {
  let formula;
  let modeLabel;
  let modeIcon;

  switch (mode) {
    case "advantage":
      formula = "2d6kh1";  // keep highest
      modeLabel = "Vantagem";
      modeIcon = "fa-arrow-up";
      break;
    case "disadvantage":
      formula = "2d6kl1";  // keep lowest
      modeLabel = "Desvantagem";
      modeIcon = "fa-arrow-down";
      break;
    default:
      formula = "1d6";
      modeLabel = "Normal";
      modeIcon = "fa-dice-d6";
  }

  const roll = await new Roll(formula).evaluate();
  const finalValue = roll.total;
  const result = classifyRoll(finalValue);

  // Para vantagem/desvantagem, mostra os dois dados
  const allDice = roll.dice[0]?.results?.map(r => ({
    value: r.result,
    discarded: r.discarded === true,
    active: r.active === true
  })) ?? [];

  const chatData = {
    actorName: actor?.name ?? game.user.name,
    actorImg: actor?.img ?? game.user.avatar,
    mode,
    modeLabel,
    modeIcon,
    formula,
    flavor,
    finalValue,
    result,
    allDice,
    showMultipleDice: allDice.length > 1
  };

  const html = await renderTemplate(
    "systems/rpg-conceito-basico/templates/chat/roll-result.hbs",
    chatData
  );

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: html,
    rolls: [roll],
    type: CONST.CHAT_MESSAGE_TYPES.ROLL,
    sound: CONFIG.sounds.dice,
    flags: {
      "rpg-conceito-basico": {
        rollMode: mode,
        finalValue,
        resultKey: result.key
      }
    }
  });

  return { roll, finalValue, result, mode };
}
