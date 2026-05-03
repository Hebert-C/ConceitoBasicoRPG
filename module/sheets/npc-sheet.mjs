/**
 * Ficha de NPC — versão enxuta da ficha do personagem.
 */
export class RpgConceitoNpcSheet extends ActorSheet {

  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: ["rpg-conceito", "sheet", "actor", "npc"],
      template: "systems/rpg-conceito-basico/templates/actor/npc-sheet.hbs",
      width: 520,
      height: 520
    });
  }

  async getData(options) {
    const context = await super.getData(options);
    context.system = context.actor.system;
    const dmgPoints = context.system.damage.points;
    context.damageStates = game.rpgConceito.config.damageStates;
    context.damageStatesView = context.damageStates.map(s => ({
      ...s,
      filled: s.value <= dmgPoints
    }));
    context.currentState = context.damageStates[dmgPoints];
    context.enrichedNotes = await TextEditor.enrichHTML(context.system.notes ?? "", {
      async: true,
      relativeTo: this.actor
    });
    return context;
  }

  activateListeners(html) {
    super.activateListeners(html);
    if (!this.isEditable) return;

    html.find(".roll-button").click(() => this.actor.rollD6Dialog());
    html.find(".damage-segment").click(ev => {
      const value = Number(ev.currentTarget.dataset.value);
      this.actor.update({ "system.damage.points": value });
    });
    html.find(".damage-apply").click(ev => {
      const amount = Number(ev.currentTarget.dataset.amount);
      this.actor.applyDamage(amount);
    });
  }
}
