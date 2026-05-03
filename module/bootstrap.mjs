/**
 * Bootstrap: na primeira execução do mundo com este sistema,
 * cria automaticamente folders de Traços e Defeitos com os 10 itens cada.
 *
 * Isso evita a necessidade de o usuário compilar os compêndios manualmente
 * com a Foundry CLI. Os arquivos JSON em `packs/<nome>/_source/` continuam
 * disponíveis para quem quiser empacotar como compêndio formal.
 */

const TRACOS = [
  { name: "Ágil",         desc: "Movimentos rápidos, acrobacias, reflexos." },
  { name: "Arcano",       desc: "Magia, energia, fenômenos sobrenaturais." },
  { name: "Carismático",  desc: "Manipulação, liderança, charme." },
  { name: "Criativo",     desc: "Soluções improvisadas, ideias malucas que funcionam." },
  { name: "Forte",        desc: "Combate direto, força bruta." },
  { name: "Furtivo",      desc: "Se esconder, infiltrar, agir sem ser visto." },
  { name: "Implacável",   desc: "Foco total, não desiste, intimidador." },
  { name: "Inteligente",  desc: "Estratégia, lógica, análise." },
  { name: "Perceptivo",   desc: "Notar detalhes, perigo, pistas." },
  { name: "Resistente",   desc: "Aguenta dor, esforço, situações extremas." }
];

const DEFEITOS = [
  { name: "Dependente",   desc: "Precisa de algo ou alguém para ficar bem." },
  { name: "Ganancioso",   desc: "Sempre quer mais riqueza, mesmo quando não deve." },
  { name: "Impulsivo",    desc: "Age sem pensar." },
  { name: "Ingênuo",      desc: "Confia fácil demais." },
  { name: "Instável",     desc: "Emoções fora de controle." },
  { name: "Marcado",      desc: "Alguém (ou algo) está atrás de você." },
  { name: "Medroso",      desc: "Hesita diante do perigo." },
  { name: "Orgulhoso",    desc: "Não admite o próprio erro, subestima outros." },
  { name: "Teimoso",      desc: "Insiste mesmo quando dá ruim." },
  { name: "Traumatizado", desc: "O passado pesa, o trauma volta." }
];

const BOOTSTRAP_FLAG = "rpg-conceito-basico.bootstrapDone";

export async function runBootstrapIfNeeded() {
  if (!game.user.isGM) return;

  // Registra a setting do flag (não vamos expor na UI)
  if (!game.settings.settings.has(`${BOOTSTRAP_FLAG}`)) {
    game.settings.register("rpg-conceito-basico", "bootstrapDone", {
      scope: "world",
      config: false,
      type: Boolean,
      default: false
    });
  }

  if (game.settings.get("rpg-conceito-basico", "bootstrapDone")) return;

  ui.notifications.info("RPG Conceito | Populando Traços e Defeitos pela primeira vez...");

  // Cria folders
  const tracosFolder = await Folder.create({
    name: "Traços",
    type: "Item",
    color: "#3fb950",
    sorting: "a"
  });
  const defeitosFolder = await Folder.create({
    name: "Defeitos",
    type: "Item",
    color: "#da3633",
    sorting: "a"
  });

  // Cria itens
  const tracoItems = TRACOS.map(t => ({
    name: t.name,
    type: "trait",
    img: "icons/svg/aura.svg",
    folder: tracosFolder.id,
    system: { description: `<p>${t.desc}</p>`, keyword: t.name }
  }));
  const defeitoItems = DEFEITOS.map(d => ({
    name: d.name,
    type: "flaw",
    img: "icons/svg/skull.svg",
    folder: defeitosFolder.id,
    system: { description: `<p>${d.desc}</p>`, keyword: d.name }
  }));

  await Item.createDocuments([...tracoItems, ...defeitoItems]);

  await game.settings.set("rpg-conceito-basico", "bootstrapDone", true);

  ui.notifications.info("RPG Conceito | 10 Traços e 10 Defeitos criados nos folders correspondentes.");
}
