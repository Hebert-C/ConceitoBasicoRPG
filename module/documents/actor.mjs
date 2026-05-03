/**
 * Estende o Actor padrão com métodos do sistema.
 */
export class RpgConceitoActor extends Actor {

  /** @override */
  prepareDerivedData() {
    super.prepareDerivedData();
    if (this.type === "character" || this.type === "npc") {
      const points = Math.max(0, Math.min(this.system.damage?.points ?? 0, 4));
      const states = game?.rpgConceito?.config?.damageStates;
      if (states) {
        this.system.damage.state = states[points];
      }
      this.system.damage.points = points;
    }
  }

  /**
   * Atalho para abrir o diálogo de rolagem com o ator pré-selecionado.
   */
  async rollD6Dialog(options = {}) {
    const { openRollDialog } = await import("../dice/roll-handler.mjs");
    return openRollDialog({ actor: this, ...options });
  }

  /**
   * Aplica dano ao ator, ajustando o estado.
   * @param {number} amount  +1 leve, +2 moderado, +3 grave
   */
  async applyDamage(amount) {
    const current = this.system.damage?.points ?? 0;
    const next = Math.max(0, Math.min(current + amount, 4));
    await this.update({ "system.damage.points": next });

    const stateLabel = game.rpgConceito.config.damageStates[next].label;
    ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="rpg-damage-msg">
        <strong>${this.name}</strong> sofreu <strong>${amount > 0 ? "+" : ""}${amount}</strong> ponto(s) de dano.
        Agora está: <strong>${stateLabel}</strong>.
      </div>`
    });
  }
}
