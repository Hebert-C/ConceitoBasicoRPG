/**
 * Ficha de item. Usa template específico por tipo.
 */
export class RpgConceitoItemSheet extends ItemSheet {

  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: ["rpg-conceito", "sheet", "item"],
      width: 480,
      height: 460
    });
  }

  /** @override */
  get template() {
    return `systems/rpg-conceito-basico/templates/item/item-${this.item.type}-sheet.hbs`;
  }

  async getData(options) {
    const context = await super.getData(options);
    context.system = context.item.system;
    context.enrichedDescription = await TextEditor.enrichHTML(context.system.description ?? "", {
      async: true,
      relativeTo: this.item
    });
    return context;
  }
}
