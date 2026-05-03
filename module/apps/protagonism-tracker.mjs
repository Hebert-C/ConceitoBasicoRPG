/**
 * Tracker de Pontos de Protagonismo e Infortúnio.
 * Mostra um pequeno painel flutuante com:
 *  - Cada personagem-jogador e seus PP atuais
 *  - Total de Pontos de Infortúnio do Mestre (0/3)
 */
export class ProtagonismTracker extends Application {

  static _openInstances = new Set();

  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      id: "rpg-conceito-tracker",
      classes: ["rpg-conceito", "protagonism-tracker"],
      template: "systems/rpg-conceito-basico/templates/dialog/protagonism-tracker.hbs",
      title: "Pontos de Protagonismo & Infortúnio",
      width: 320,
      height: "auto",
      resizable: false,
      popOut: true
    });
  }

  constructor(...args) {
    super(...args);
    ProtagonismTracker._openInstances.add(this);

    // Atualiza quando atores ou settings mudam
    this._actorHook  = Hooks.on("updateActor", () => this.render(false));
    this._createHook = Hooks.on("createActor", () => this.render(false));
    this._deleteHook = Hooks.on("deleteActor", () => this.render(false));
  }

  /** @override */
  async close(options) {
    ProtagonismTracker._openInstances.delete(this);
    Hooks.off("updateActor", this._actorHook);
    Hooks.off("createActor", this._createHook);
    Hooks.off("deleteActor", this._deleteHook);
    return super.close(options);
  }

  static refreshOpen() {
    for (const inst of ProtagonismTracker._openInstances) {
      inst.render(false);
    }
  }

  async getData() {
    const characters = game.actors
      .filter(a => a.type === "character" && a.hasPlayerOwner)
      .map(a => ({
        id: a.id,
        name: a.name,
        img: a.img,
        value: a.system.protagonism?.value ?? 0
      }));

    const infortunio = game.settings.get("rpg-conceito-basico", "infortunio");
    const isGM = game.user.isGM;

    return {
      characters,
      infortunio,
      infortunioMax: 3,
      infortunioOverflow: infortunio >= 3,
      isGM
    };
  }

  activateListeners(html) {
    super.activateListeners(html);

    html.find(".pp-spend").click(async (ev) => {
      const id = ev.currentTarget.closest(".pp-row").dataset.actorId;
      const actor = game.actors.get(id);
      if (!actor || !actor.isOwner) return ui.notifications.warn("Você não controla esse personagem.");
      const cur = actor.system.protagonism.value;
      if (cur <= 0) return ui.notifications.warn("Sem PP disponíveis.");
      await actor.update({ "system.protagonism.value": cur - 1 });
      const inf = game.settings.get("rpg-conceito-basico", "infortunio");
      await game.settings.set("rpg-conceito-basico", "infortunio", inf + 1);
      ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<div class="rpg-protagonism-msg">
          <i class="fas fa-star"></i> <strong>${actor.name}</strong> usou um <strong>Ponto de Protagonismo</strong>.
          O resultado de uma rolagem pode ser transformado em <strong>1</strong> (Falha Crítica) ou <strong>6</strong> (Sucesso Crítico).
          O Mestre ganhou um Ponto de Infortúnio (total: ${inf + 1}/3).
        </div>`
      });
    });

    html.find(".pp-recover").click(async (ev) => {
      const id = ev.currentTarget.closest(".pp-row").dataset.actorId;
      const actor = game.actors.get(id);
      if (!actor || !actor.isOwner) return;
      const cur = actor.system.protagonism.value;
      await actor.update({ "system.protagonism.value": cur + 1 });
    });

    html.find(".infortunio-add").click(async () => {
      if (!game.user.isGM) return;
      const inf = game.settings.get("rpg-conceito-basico", "infortunio");
      await game.settings.set("rpg-conceito-basico", "infortunio", inf + 1);
    });

    html.find(".infortunio-spend").click(async () => {
      if (!game.user.isGM) return;
      const inf = game.settings.get("rpg-conceito-basico", "infortunio");
      if (inf < 3) return ui.notifications.warn("Precisa de pelo menos 3 Pontos de Infortúnio para iniciar um Infortúnio.");
      await game.settings.set("rpg-conceito-basico", "infortunio", inf - 3);
      ChatMessage.create({
        content: `<div class="rpg-infortunio-msg">
          <i class="fas fa-skull"></i> <strong>O Mestre desencadeia um Infortúnio!</strong>
          <p>3 Pontos de Infortúnio foram consumidos.</p>
        </div>`,
        whisper: []
      });
    });

    html.find(".infortunio-reset").click(async () => {
      if (!game.user.isGM) return;
      await game.settings.set("rpg-conceito-basico", "infortunio", 0);
    });
  }
}
