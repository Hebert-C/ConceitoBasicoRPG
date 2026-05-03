# RPG Conceito Básico — Sistema para Foundry VTT v12

Sistema custom narrativo enxuto: d6, traços, defeitos, magia livre e dano em estados.

## Instalação

### Opção A — Pasta direta (recomendado para uso pessoal)

1. Localize a pasta `Data/systems/` da sua instalação do Foundry.
   - **Windows:** `%localappdata%/FoundryVTT/Data/systems/`
   - **macOS:** `~/Library/Application Support/FoundryVTT/Data/systems/`
   - **Linux:** `~/.local/share/FoundryVTT/Data/systems/`
2. Copie a pasta inteira `rpg-conceito-basico` para dentro de `systems/`.
3. Reinicie o Foundry. Crie um novo mundo selecionando **"RPG Conceito Básico"** como sistema.

### Opção B — Manifest URL

Se você hospedar o `system.json` em um servidor (GitHub releases, por exemplo), pode instalar pelo URL no menu **Install System** do Foundry.

## O que o sistema entrega

### Tipos de Actor
- **Personagem (PC):** ficha completa com Traço, Defeito, Background, barra de dano de 5 estados, Pontos de Protagonismo, inventário e abas de Itens/Notas.
- **NPC:** ficha enxuta com função, nível de ameaça e barra de dano.

### Tipos de Item
- **Traço** e **Defeito** — palavras-chave reutilizáveis (também populadas em folders ao iniciar o mundo).
- **Equipamento** — sempre funciona, vantagem em um tipo de teste.
- **Consumível** — uso único com efeito.
- **Único** — quebra regras, mas tem um preço.
- **Magia** — efeito narrado livre + risco definido pelo mestre.

### Mecânica de rolagem
Clique em **"Rolar Teste"** na ficha (ou rode `game.rpgConceito.openRollDialog()` numa macro). Aparece um diálogo perguntando o modo:

| Modo         | Fórmula | Quando usar |
|--------------|---------|-------------|
| Normal       | `1d6`   | Padrão |
| Vantagem     | `2d6kh1` (mantém o maior) | Traço se aplica |
| Desvantagem  | `2d6kl1` (mantém o menor) | Defeito se aplica |

Resultado classificado:
- **1** → Falha Crítica (vermelho)
- **2-3** → Falha (laranja)
- **4-5** → Sucesso Parcial (amarelo)
- **6** → Sucesso Crítico (verde)

O card de chat mostra o(s) dado(s) rolados, descartados quando há vantagem/desvantagem, e o resultado destacado.

### Pontos de Protagonismo & Infortúnio
- Um tracker flutuante aparece automaticamente ao carregar o mundo (configurável em Settings).
- Cada PC começa com 2 PP. O botão `−` na ficha gasta um PP **e** incrementa o contador de Infortúnio do Mestre (sincronizado entre todos os clientes via `world` setting).
- Ao chegar em **3/3** Pontos de Infortúnio, o painel acende em vermelho e o GM pode clicar em **"Iniciar Infortúnio"** para zerar 3 e disparar uma mensagem de chat.

### Dano
A barra de dano tem 5 segmentos clicáveis (define o estado direto) e botões `+1 Leve`, `+2 Moderado`, `+3 Grave`, `Curar`. Cada aplicação de dano posta no chat anunciando o novo estado.

## Bootstrap automático

Na primeira vez que um mundo carregar com este sistema, dois folders são criados:
- 📁 **Traços** com 10 itens (Ágil, Arcano, Carismático, Criativo, Forte, Furtivo, Implacável, Inteligente, Perceptivo, Resistente)
- 📁 **Defeitos** com 10 itens (Dependente, Ganancioso, Impulsivo, Ingênuo, Instável, Marcado, Medroso, Orgulhoso, Teimoso, Traumatizado)

Para arrastar para a ficha, abra a aba **Items** da sidebar. Os jogadores podem trocar livremente — basta editar o campo `Traço` / `Defeito` na ficha (texto livre) ou copiar o nome do item do folder.

## Compêndios oficiais (opcional)

A pasta `packs/tracos/_source/` e `packs/defeitos/_source/` contém os JSONs de origem. Se quiser empacotá-los como compêndios LevelDB oficiais (em vez de folders no World), instale a [Foundry CLI](https://github.com/foundryvtt/foundryvtt-cli) e rode:

```bash
fvtt package pack -n tracos --in packs/tracos/_source --out packs/tracos
fvtt package pack -n defeitos --in packs/defeitos/_source --out packs/defeitos
```

Depois reabilite os packs no `system.json` adicionando o bloco:

```json
"packs": [
  { "name": "tracos", "label": "Traços", "path": "packs/tracos", "type": "Item", "system": "rpg-conceito-basico" },
  { "name": "defeitos", "label": "Defeitos", "path": "packs/defeitos", "type": "Item", "system": "rpg-conceito-basico" }
]
```

## Macro de rolagem rápida

Crie uma macro com:

```javascript
game.rpgConceito.openRollDialog();
```

Ou pra rolar direto sem diálogo:

```javascript
game.rpgConceito.rollD6({ mode: "advantage", flavor: "Esquivar da flecha" });
```

## Estrutura de arquivos

```
rpg-conceito-basico/
├── system.json
├── template.json
├── module/
│   ├── rpg-conceito.mjs            ← entry point
│   ├── bootstrap.mjs               ← popula Traços/Defeitos na 1ª execução
│   ├── documents/
│   │   ├── actor.mjs
│   │   └── item.mjs
│   ├── sheets/
│   │   ├── character-sheet.mjs
│   │   ├── npc-sheet.mjs
│   │   └── item-sheet.mjs
│   ├── dice/
│   │   └── roll-handler.mjs        ← d6 + diálogo + card de chat
│   └── apps/
│       └── protagonism-tracker.mjs ← janela flutuante
├── templates/
│   ├── actor/        (character-sheet.hbs, npc-sheet.hbs, parts/)
│   ├── item/         (6 templates, um por tipo)
│   ├── chat/         (roll-result.hbs)
│   └── dialog/       (roll-dialog.hbs, protagonism-tracker.hbs)
├── styles/rpg-conceito.css
├── lang/pt-BR.json
└── packs/            (sources JSON dos compêndios)
```

## Versão e compatibilidade

- Foundry VTT **v12** (verificado).
- Não testado em v11 ou v13 — o `system.json` declara `minimum: 12`, `maximum: 12`.
