/**
 * Ficha de personagem.
 */
import { ProtagonismTracker } from "../apps/protagonism-tracker.mjs";

export class RpgConceitoCharacterSheet extends ActorSheet {

  /** @override */
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: ["rpg-conceito", "sheet", "actor", "character"],
      template: "systems/rpg-conceito-basico/templates/actor/character-sheet.hbs",
      width: 680,
      height: 740,
      tabs: [{ navSelector: ".sheet-tabs", contentSelector: ".sheet-body", initial: "main" }]
    });
  }

  /** @override */
  async getData(options) {
    const context = await super.getData(options);
    const actorData = context.actor;
    context.system = actorData.system;
    context.flags  = actorData.flags;

    // Lista de itens agrupada por tipo
    context.itemsByType = {
      equipment:  this.actor.items.filter(i => i.type === "equipment"),
      consumable: this.actor.items.filter(i => i.type === "consumable"),
      unique:     this.actor.items.filter(i => i.type === "unique"),
      spell:      this.actor.items.filter(i => i.type === "spell")
    };
    context.totalItems = this.actor.items.filter(i =>
      ["equipment", "consumable", "unique"].includes(i.type)
    ).length;

    // Estados de dano — pré-computa o flag `filled` pra evitar
    // sub-expressions do Handlebars dentro do each (que não suportam ../)
    const dmgPoints = context.system.damage.points;
    context.damageStates = game.rpgConceito.config.damageStates;
    context.damageStatesView = context.damageStates.map(s => ({
      ...s,
      filled: s.value <= dmgPoints
    }));
    context.currentState = context.damageStates[dmgPoints];

    // Pips de protagonismo — um por ponto atual, todos ativos
    const ppValue = context.system.protagonism.value;
    context.protagonismPips = Array.from({ length: ppValue }, () => ({ active: true }));

    // Texto de placeholder para o background
    context.backgroundPlaceholder = "Eu sou um ___ que ___, mas ___.";

    // Habilita rich text editor pro campo de notas
    context.enrichedNotes = await TextEditor.enrichHTML(context.system.notes ?? "", {
      async: true,
      relativeTo: this.actor
    });

    return context;
  }

  /** @override */
  activateListeners(html) {
    super.activateListeners(html);
    if (!this.isEditable) return;

    // Botão principal de rolagem
    html.find(".roll-button").click(this._onRoll.bind(this));

    // Clique nos segmentos da barra de dano para definir o estado direto
    html.find(".damage-segment").click(this._onDamageSegmentClick.bind(this));

    // Botões de aplicar/curar dano
    html.find(".damage-apply").click(this._onApplyDamage.bind(this));

    // Pontos de Protagonismo
    html.find(".protagonism-spend").click(this._onSpendProtagonism.bind(this));
    html.find(".protagonism-recover").click(this._onRecoverProtagonism.bind(this));
    html.find(".open-tracker").click(() => new ProtagonismTracker().render(true));

    // Itens — criar, editar, deletar
    html.find(".item-create").click(this._onItemCreate.bind(this));
    html.find(".item-edit").click(this._onItemEdit.bind(this));
    html.find(".item-delete").click(this._onItemDelete.bind(this));
  }

  /* -------------------------------------------- */
  /*  Handlers                                    */
  /* -------------------------------------------- */

  async _onRoll(event) {
    event.preventDefault();
    const flavor = event.currentTarget.dataset.flavor || "";
    return this.actor.rollD6Dialog({ flavor });
  }

  async _onDamageSegmentClick(event) {
    event.preventDefault();
    const value = Number(event.currentTarget.dataset.value);
    return this.actor.update({ "system.damage.points": value });
  }

  async _onApplyDamage(event) {
    event.preventDefault();
    const amount = Number(event.currentTarget.dataset.amount);
    return this.actor.applyDamage(amount);
  }

  async _onSpendProtagonism(event) {
    event.preventDefault();
    const current = this.actor.system.protagonism.value;
    if (current <= 0) {
      return ui.notifications.warn("Sem Pontos de Protagonismo disponíveis.");
    }
    await this.actor.update({ "system.protagonism.value": current - 1 });

    // Incrementa Pontos de Infortúnio do mestre
    const infortunio = game.settings.get("rpg-conceito-basico", "infortunio");
    await game.settings.set("rpg-conceito-basico", "infortunio", infortunio + 1);

    ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this.actor }),
      content: `<div class="rpg-protagonism-msg">
        <i class="fas fa-star"></i> <strong>${this.actor.name}</strong> usou um <strong>Ponto de Protagonismo</strong>.
        O resultado de uma rolagem pode ser transformado em <strong>1</strong> (Falha Crítica) ou <strong>6</strong> (Sucesso Crítico).
        O Mestre ganhou um Ponto de Infortúnio (total: ${infortunio + 1}/3).
      </div>`
    });
  }

  async _onRecoverProtagonism(event) {
    event.preventDefault();
    const current = this.actor.system.protagonism.value;
    return this.actor.update({ "system.protagonism.value": current + 1 });
  }

  async _onItemCreate(event) {
    event.preventDefault();
    const type = event.currentTarget.dataset.type;
    if (["equipment", "consumable", "unique"].includes(type)) {
      const total = this.actor.items.filter(i => ["equipment", "consumable", "unique"].includes(i.type)).length;
      if (total >= 3) {
        return ui.notifications.warn("Limite de itens atingido (máximo 3, sem contar magias).");
      }
    }
    const itemData = {
      name: game.i18n.localize(`RPG.NewItem.${type}`),
      type
    };
    return Item.create(itemData, { parent: this.actor });
  }

  async _onItemEdit(event) {
    event.preventDefault();
    const itemId = event.currentTarget.closest(".item").dataset.itemId;
    const item = this.actor.items.get(itemId);
    return item.sheet.render(true);
  }

  async _onItemDelete(event) {
    event.preventDefault();
    const itemId = event.currentTarget.closest(".item").dataset.itemId;
    const item = this.actor.items.get(itemId);
    const confirmed = await Dialog.confirm({
      title: "Excluir item",
      content: `<p>Tem certeza que deseja excluir <strong>${item.name}</strong>?</p>`
    });
    if (confirmed) return item.delete();
  }
}
