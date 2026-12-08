import { describe, expect, it } from "vitest";
import {
  calcularColunas,
  calcularLinhasRepetiveis,
  chaveLinha,
  validarFormulasDoExame,
  type ColunaCalculo,
  type ColunaValidavel,
  type OpcaoCondicional,
  type VariavelExame,
} from "./exame-formula";
import {
  migrarReferenciasDoExame,
  type ColunaParaMigrar,
  type ExameParaMigrar,
  type ResultadoMigracao,
} from "./exame-formula-migracao";
import { compilarTabelas, type TabelaReferencia } from "./tabela-referencia";

// --- montagem ---------------------------------------------------------------

let proximoId = 0;
function col(
  titulo: string,
  tipo: string,
  extra: Partial<ColunaParaMigrar> = {},
): ColunaParaMigrar {
  return {
    id: `c${proximoId++}`,
    titulo,
    tipo,
    formula: null,
    opcoesCondicionais: [],
    pontuacoes: [],
    ...extra,
  };
}
const num = (titulo: string) => col(titulo, "NUMERO");
const calc = (titulo: string, formula: string) => col(titulo, "CALCULADO", { formula });
const auto = (titulo: string, condicoes: OpcaoCondicional[]) =>
  col(titulo, "MULTIPLA_ESCOLHA", { opcoesCondicionais: condicoes });

type Campo = ExameParaMigrar["secoes"][number]["campos"][number];
function campo(colunas: ColunaParaMigrar[], repetivel = false, id = `f${proximoId++}`): Campo {
  return { id, repetivel, colunas };
}
function exame(
  secoes: { nome: string; campos: Campo[] }[],
  variaveis: VariavelExame[] = [],
  tabelas: TabelaReferencia[] = [],
): ExameParaMigrar {
  return { secoes, variaveis, tabelas };
}

/** Aplica o resultado no exame (como o script grava). */
function aplicar(e: ExameParaMigrar, r: ResultadoMigracao): ExameParaMigrar {
  const porId = new Map(r.colunas.map((c) => [c.id, c]));
  return {
    variaveis: r.variaveis ?? e.variaveis,
    tabelas: r.tabelas ?? e.tabelas,
    secoes: e.secoes.map((s) => ({
      ...s,
      campos: s.campos.map((f) => ({
        ...f,
        colunas: f.colunas.map((c) => {
          const m = porId.get(c.id);
          return m ? { ...c, formula: m.formula, opcoesCondicionais: m.opcoesCondicionais } : c;
        }),
      })),
    })),
  };
}

function formulaDe(r: ResultadoMigracao, coluna: ColunaParaMigrar) {
  return r.colunas.find((c) => c.id === coluna.id)?.formula;
}

// --- casos ------------------------------------------------------------------

describe("migrarReferenciasDoExame", () => {
  it("cita a seção de cada coluna", () => {
    const peso = num("Peso");
    const altura = num("Altura");
    const imc = calc("IMC", "{Peso} / ({Altura} * {Altura})");
    const r = migrarReferenciasDoExame(
      exame([{ nome: "Antropometria", campos: [campo([peso, altura, imc])] }]),
    );
    expect(formulaDe(r, imc)).toBe(
      "{Antropometria > Peso} / ({Antropometria > Altura} * {Antropometria > Altura})",
    );
    expect(r.avisos).toEqual([]);
  });

  it("aponta para a seção onde a coluna está, mesmo citada de outra seção", () => {
    const peso = num("Peso");
    const x = calc("X", "{Peso} * 2");
    const r = migrarReferenciasDoExame(
      exame([
        { nome: "Dados", campos: [campo([peso])] },
        { nome: "Resumo", campos: [campo([x])] },
      ]),
    );
    expect(formulaDe(r, x)).toBe("{Dados > Peso} * 2");
  });

  it("usa o título como está cadastrado, qualquer que seja a caixa/espaço da referência", () => {
    const peso = num("Peso");
    const x = calc("X", "{ peso } + {PESO}");
    const r = migrarReferenciasDoExame(exame([{ nome: "S", campos: [campo([peso, x])] }]));
    expect(formulaDe(r, x)).toBe("{S > Peso} + {S > Peso}");
  });

  it("migra condições de opções automáticas, opção por opção", () => {
    const imc = num("IMC");
    const cls = auto("Classe", [
      { opcao: "Baixo", formula: "{IMC} < 18.5" },
      { opcao: "Normal", formula: "{IMC} entre 18.5 e 24.9" },
      { opcao: "Alto", formula: "{IMC} > 24.9 && {IMC} < 100" },
    ]);
    const r = migrarReferenciasDoExame(exame([{ nome: "S", campos: [campo([imc, cls])] }]));
    expect(r.colunas.find((c) => c.id === cls.id)?.opcoesCondicionais).toEqual([
      { opcao: "Baixo", formula: "{S > IMC} < 18.5" },
      { opcao: "Normal", formula: "{S > IMC} entre 18.5 e 24.9" },
      { opcao: "Alto", formula: "{S > IMC} > 24.9 && {S > IMC} < 100" },
    ]);
  });

  it("coluna pontuada é referenciável (vira Seção > Coluna)", () => {
    const q = col("Questão 1", "MULTIPLA_ESCOLHA", { pontuacoes: [{ opcao: "A", pontos: 1 }] });
    const x = calc("X", "{Questão 1} * 2");
    const r = migrarReferenciasDoExame(exame([{ nome: "Escala", campos: [campo([q, x])] }]));
    expect(formulaDe(r, x)).toBe("{Escala > Questão 1} * 2");
  });

  it("devolve só as colunas que mudaram", () => {
    const a = num("A");
    const b = calc("B", "{A} + 1");
    const c = calc("C", "{Idade} + 1");
    const t = col("Obs", "TEXTO");
    const r = migrarReferenciasDoExame(exame([{ nome: "S", campos: [campo([a, b, c, t])] }]));
    expect(r.colunas.map((x) => x.id)).toEqual([b.id]);
    expect(r.variaveis).toBeNull();
    expect(r.tabelas).toBeNull();
  });

  describe("o que não é coluna fica como está", () => {
    it("Idade, Sexo e Soma pontuações (com e sem acento)", () => {
      const q = col("Q", "MULTIPLA_ESCOLHA", { pontuacoes: [{ opcao: "A", pontos: 1 }] });
      const x = calc("X", "{Idade} + {Sexo} + {Soma pontuações} + {soma pontuacoes}");
      const r = migrarReferenciasDoExame(exame([{ nome: "S", campos: [campo([q, x])] }]));
      expect(r.colunas).toEqual([]);
      expect(r.avisos).toEqual([]);
    });

    it("variáveis do exame e saídas de tabela", () => {
      const a = num("A");
      const x = calc("X", "{Fator} * {A} + {Ref.Limite}");
      const r = migrarReferenciasDoExame(
        exame(
          [{ nome: "S", campos: [campo([a, x])] }],
          [{ nome: "Fator", formula: "2" }],
          [{ nome: "Ref", chaves: ["Idade"], saidas: ["Limite"], linhas: [] }],
        ),
      );
      expect(formulaDe(r, x)).toBe("{Fator} * {S > A} + {Ref.Limite}");
    });

    it("agregações (por seção ou do exame inteiro)", () => {
      const v = num("Valor");
      const x = calc("X", "SOMA({Valor}) + MEDIA({S > Valor}) + soma( {valor} ) + {Valor}");
      const r = migrarReferenciasDoExame(exame([{ nome: "S", campos: [campo([v, x])] }]));
      expect(formulaDe(r, x)).toBe("SOMA({Valor}) + MEDIA({S > Valor}) + soma( {valor} ) + {S > Valor}");
    });

    it("SE, ABS e potência não atrapalham", () => {
      const a = num("A");
      const x = calc("X", "SE({A} > 1; ABS({A} - 10) ^ 2; -{A})");
      const r = migrarReferenciasDoExame(exame([{ nome: "S", campos: [campo([a, x])] }]));
      expect(formulaDe(r, x)).toBe("SE({S > A} > 1; ABS({S > A} - 10) ^ 2; -{S > A})");
    });
  });

  describe("precedências da regra antiga", () => {
    it("coluna chamada Idade tinha precedência sobre o paciente: vira a coluna", () => {
      const idade = num("Idade");
      const x = calc("X", "{Idade} * 2");
      const r = migrarReferenciasDoExame(exame([{ nome: "Dados", campos: [campo([idade, x])] }]));
      expect(formulaDe(r, x)).toBe("{Dados > Idade} * 2");
    });

    it("coluna chamada Soma pontuações tinha precedência: vira a coluna", () => {
      const sp = num("Soma pontuações");
      const x = calc("X", "{Soma pontuações} + {Soma pontuacoes}");
      const r = migrarReferenciasDoExame(exame([{ nome: "S", campos: [campo([sp, x])] }]));
      // Sem acento nunca casou com a coluna: continua a soma global.
      expect(formulaDe(r, x)).toBe("{S > Soma pontuações} + {Soma pontuacoes}");
    });

    it("campo repetível: a coluna da própria entrada vence a do exame", () => {
      const cargaExame = num("Carga");
      const cargaEntrada = num("Carga");
      const vol = calc("Volume", "{Carga} * 2");
      const geral = calc("Geral", "{Carga} + 1");
      const e = exame([
        { nome: "Resumo", campos: [campo([cargaExame, geral])] },
        { nome: "Séries", campos: [campo([cargaEntrada, vol], true)] },
      ]);
      const r = migrarReferenciasDoExame(e);
      expect(formulaDe(r, vol)).toBe("{Séries > Carga} * 2");
      expect(formulaDe(r, geral)).toBe("{Resumo > Carga} + 1");
    });

    it("campo repetível alcança coluna do exame de outra seção", () => {
      const fator = num("Fator");
      const reps = num("Reps");
      const vol = calc("Volume", "{Reps} * {Fator}");
      const r = migrarReferenciasDoExame(
        exame([
          { nome: "Config", campos: [campo([fator])] },
          { nome: "Séries", campos: [campo([reps, vol], true)] },
        ]),
      );
      expect(formulaDe(r, vol)).toBe("{Séries > Reps} * {Config > Fator}");
    });

    it("entrada de outro campo repetível com o mesmo título não interfere", () => {
      const repsA = num("Reps");
      const repsB = num("Reps");
      const volB = calc("Volume", "{Reps} * 2");
      const r = migrarReferenciasDoExame(
        exame([
          { nome: "A", campos: [campo([repsA], true)] },
          { nome: "B", campos: [campo([repsB, volB], true)] },
        ]),
      );
      expect(formulaDe(r, volB)).toBe("{B > Reps} * 2");
    });
  });

  describe("variáveis e tabelas", () => {
    it("variável cita a coluna com a seção", () => {
      const a = num("Tríceps");
      const b = num("Bíceps");
      const r = migrarReferenciasDoExame(
        exame(
          [{ nome: "Dobras", campos: [campo([a, b])] }],
          [
            { nome: "Soma", formula: "{Tríceps} + {Bíceps}" },
            { nome: "Dobro", formula: "{Soma} * 2 + {Idade}" },
          ],
        ),
      );
      expect(r.variaveis).toEqual([
        { nome: "Soma", formula: "{Dobras > Tríceps} + {Dobras > Bíceps}" },
        { nome: "Dobro", formula: "{Soma} * 2 + {Idade}" },
      ]);
    });

    it("variável citando coluna de campo repetível (numa seção só) ganha a seção", () => {
      const reps = num("Reps");
      const r = migrarReferenciasDoExame(
        exame([{ nome: "Séries", campos: [campo([reps], true)] }], [{ nome: "V", formula: "{Reps} * 2" }]),
      );
      expect(r.variaveis?.[0].formula).toBe("{Séries > Reps} * 2");
      expect(r.avisos).toEqual([]);
    });

    it("coluna repetível homônima em duas seções: avisa e não mexe", () => {
      const r = migrarReferenciasDoExame(
        exame(
          [
            { nome: "A", campos: [campo([num("Reps")], true)] },
            { nome: "B", campos: [campo([num("Reps")], true)] },
          ],
          [{ nome: "V", formula: "{Reps} * 2" }],
        ),
      );
      expect(r.variaveis).toBeNull();
      expect(r.avisos).toHaveLength(1);
      expect(r.avisos[0]).toMatch(/Variável "V".*2 seções/);
    });

    it("avisa quando a variável mudaria de sentido dentro de um campo repetível de outra seção", () => {
      const r = migrarReferenciasDoExame(
        exame(
          [
            { nome: "Resumo", campos: [campo([num("Carga")])] },
            { nome: "Séries", campos: [campo([num("Carga")], true)] },
          ],
          [{ nome: "V", formula: "{Carga} * 2" }],
        ),
      );
      expect(r.variaveis?.[0].formula).toBe("{Resumo > Carga} * 2");
      expect(r.avisos[0]).toMatch(/Séries > Carga/);
    });

    it("sem aviso se a homônima repetível está na mesma seção (a referência serve às duas)", () => {
      const r = migrarReferenciasDoExame(
        exame(
          [{ nome: "S", campos: [campo([num("Carga")]), campo([num("Carga")], true)] }],
          [{ nome: "V", formula: "{Carga} * 2" }],
        ),
      );
      expect(r.variaveis?.[0].formula).toBe("{S > Carga} * 2");
      expect(r.avisos).toEqual([]);
    });

    it("chave de tabela: coluna ganha a seção; Idade e Sexo ficam", () => {
      const tabela: TabelaReferencia = {
        id: "t1",
        nome: "Ref",
        chaves: ["Idade", "Sexo", "Medida"],
        saidas: ["Limite"],
        linhas: [{ faixas: [{ min: "", max: "" }, { min: "", max: "" }, { min: "1", max: "2" }], valores: ["3"] }],
      };
      const r = migrarReferenciasDoExame(
        exame([{ nome: "Teste", campos: [campo([num("Medida")])] }], [], [tabela]),
      );
      expect(r.tabelas).toEqual([{ ...tabela, chaves: ["Idade", "Sexo", "Teste > Medida"] }]);
    });
  });

  describe("referência quebrada", () => {
    it("avisa e não mexe", () => {
      const x = calc("X", "{Não existe} + 1");
      const r = migrarReferenciasDoExame(exame([{ nome: "S", campos: [campo([x])] }]));
      expect(r.colunas).toEqual([]);
      expect(r.avisos).toEqual([`Coluna "S > X": "{Não existe}" não corresponde a nenhuma coluna (já estava quebrada) — ficou como estava`]);
    });

    it("coluna de texto não é referenciável: não ganha seção", () => {
      const x = calc("X", "{Obs} + 1");
      const r = migrarReferenciasDoExame(exame([{ nome: "S", campos: [campo([col("Obs", "TEXTO"), x])] }]));
      expect(r.colunas).toEqual([]);
      expect(r.avisos).toHaveLength(1);
    });
  });

  describe("idempotência", () => {
    it("migrar o resultado de novo não muda nada nem avisa", () => {
      const e = exame(
        [
          {
            nome: "Antropometria",
            campos: [
              campo([num("Peso"), num("Altura"), calc("IMC", "{Peso} / {Altura} ^ 2"), num("Idade")]),
            ],
          },
          {
            nome: "Séries",
            campos: [campo([num("Reps"), calc("Volume", "{Reps} * {Peso} + {Idade}")], true)],
          },
        ],
        [{ nome: "V", formula: "{IMC} + {Reps}" }],
        [{ nome: "T", chaves: ["Peso", "Sexo"], saidas: ["S"], linhas: [] }],
      );
      const primeira = migrarReferenciasDoExame(e);
      expect(primeira.colunas.length).toBeGreaterThan(0);
      const migrado = aplicar(e, primeira);
      const segunda = migrarReferenciasDoExame(migrado);
      expect(segunda).toEqual({ colunas: [], variaveis: null, tabelas: null, avisos: [] });
    });

    it("seção com > no nome também é idempotente", () => {
      const e = exame([{ nome: "A > B", campos: [campo([num("V"), calc("X", "{V} + 1")])] }]);
      const migrado = aplicar(e, migrarReferenciasDoExame(e));
      expect(migrado.secoes[0].campos[0].colunas[1].formula).toBe("{A > B > V} + 1");
      expect(migrarReferenciasDoExame(migrado).colunas).toEqual([]);
    });
  });
});

// --- equivalência: antes (sem seção) × depois (com seção) --------------------
//
// O motor sem `secao` nas colunas usa a chave pelo título — é exatamente a regra
// antiga. Então o "antes" é o motor sem seção sobre as fórmulas originais, e o
// "depois" é o motor com seção sobre as fórmulas migradas: os números precisam ser
// os mesmos em tudo (CALCULADO, opções automáticas, entradas de campo repetível).

type Valores = Record<string, string>;

function paraCalculo(e: ExameParaMigrar, comSecao: boolean): ColunaCalculo[] {
  return e.secoes.flatMap((s) =>
    s.campos.flatMap((f) =>
      f.colunas.map((c) => ({
        id: c.id,
        titulo: c.titulo,
        tipo: c.tipo,
        formula: c.formula,
        repetivel: f.repetivel,
        campoId: f.id,
        ...(comSecao ? { secao: s.nome } : {}),
        opcoes: c.tipo === "MULTIPLA_ESCOLHA" ? (c.opcoesCondicionais.length > 0 ? c.opcoesCondicionais.map((o) => o.opcao) : c.pontuacoes.map((p) => p.opcao)) : undefined,
        opcoesCondicionais: c.opcoesCondicionais,
        pontuacoes: c.pontuacoes,
      })),
    ),
  );
}

function validar(e: ExameParaMigrar, comSecao: boolean): string | null {
  const colunas: ColunaValidavel[] = paraCalculo(e, comSecao).map((c) => {
    const { id: _id, ...resto } = c;
    void _id;
    return resto;
  });
  return validarFormulasDoExame(colunas, [...e.variaveis, ...compilarTabelas(e.tabelas)]);
}

type Fotografia = Record<string, string>;

function fotografar(e: ExameParaMigrar, comSecao: boolean, valores: Valores, linhas: number[]): Fotografia {
  const colunas = paraCalculo(e, comSecao);
  const variaveis = [...e.variaveis, ...compilarTabelas(e.tabelas)];
  const fonte = {
    linhasDoCampo: () => linhas,
    valor: (id: string, linha: number) => valores[chaveLinha(id, linha)],
  };
  const paciente = { idade: 40, sexo: "FEMININO" as const };
  const exameTodo = calcularColunas(colunas, (id) => valores[chaveLinha(id, 0)], paciente, variaveis, fonte);
  const porLinha = calcularLinhasRepetiveis(colunas, fonte.linhasDoCampo, fonte.valor, exameTodo.valoresDoExame, variaveis);
  const foto: Fotografia = {};
  const forma = (r: { valor: number } | { erro: string }) => ("valor" in r ? String(r.valor) : "erro");
  for (const [id, r] of exameTodo.calculados) foto[id] = forma(r);
  for (const [id, r] of porLinha.calculados) foto[id] = forma(r);
  for (const [id, r] of exameTodo.opcoesAutomaticas) {
    foto[`${id}:opcoes`] = `${r.selecionadas.join("|")}#${Object.keys(r.erros).length}`;
  }
  for (const [id, r] of porLinha.opcoesAutomaticas) {
    foto[`${id}:opcoes`] = `${r.selecionadas.join("|")}#${Object.keys(r.erros).length}`;
  }
  return foto;
}

function verificarEquivalencia(e: ExameParaMigrar, valores: Valores, linhas = [0, 1, 2]) {
  expect(validar(e, false)).toBeNull();
  const r = migrarReferenciasDoExame(e);
  const migrado = aplicar(e, r);
  expect(validar(migrado, true)).toBeNull();
  const antes = fotografar(e, false, valores, linhas);
  const depois = fotografar(migrado, true, valores, linhas);
  expect(depois).toEqual(antes);
  return { antes, r };
}

describe("equivalência antes × depois da migração", () => {
  it("exame no formato do RIE-FIT (variáveis, SE, Idade/Sexo, classificação, tabela)", () => {
    const peso = num("Peso");
    const altura = num("Altura");
    const imc = calc("IMC", "{Peso}/({Altura}*{Altura})");
    const cls = auto("Classificação do IMC", [
      { opcao: "Baixo", formula: "{IMC} < 18.5" },
      { opcao: "Normal", formula: "{IMC} >= 18.5 && {IMC} <= 24.9" },
      { opcao: "Alto", formula: "{IMC} > 24.9" },
    ]);
    const dobras = ["Peitoral", "Axilar média", "Tricipital"].map(num);
    const densidade = calc("Densidade", "{Densidade Corporal}");
    const gordura = calc("% de Gordura", "((4.95 / {Densidade}) - 4.5) * 100");
    const massaGorda = calc("Massa Gorda", "{Peso} * ({% de Gordura} / 100)");
    const flex = num("Flexibilidade");
    const clsFlex = auto("Classe flex", [
      { opcao: "Fraco", formula: "{Flexibilidade} <= {Wells.Fraco até}" },
      { opcao: "Bom", formula: "{Flexibilidade} > {Wells.Fraco até}" },
    ]);
    const e = exame(
      [
        { nome: "COMPOSIÇÃO CORPORAL GERAL", campos: [campo([peso, altura, imc, cls, massaGorda])] },
        { nome: "ANTROPOMETRIA", campos: [campo([...dobras, densidade, gordura])] },
        { nome: "FLEXIBILIDADE", campos: [campo([flex, clsFlex])] },
      ],
      [
        { nome: "Soma 3 Dobras", formula: "{Peitoral} + {Axilar média} + {Tricipital}" },
        {
          nome: "Densidade Corporal",
          formula:
            "SE({Sexo} == 1; 1.112 - 0.00043499 * {Soma 3 Dobras} - 0.00028826 * {Idade}; 1.097 - 0.00046971 * {Soma 3 Dobras} - 0.00012828 * {Idade})",
        },
      ],
      [
        {
          nome: "Wells",
          chaves: ["Idade", "Sexo"],
          saidas: ["Fraco até"],
          linhas: [
            { faixas: [{ min: "0", max: "50" }, { min: "0", max: "0" }], valores: ["25"] },
            { faixas: [{ min: "0", max: "50" }, { min: "1", max: "1" }], valores: ["20"] },
          ],
        },
      ],
    );
    const valores: Valores = {
      [chaveLinha(peso.id, 0)]: "70",
      [chaveLinha(altura.id, 0)]: "1.75",
      [chaveLinha(dobras[0].id, 0)]: "10",
      [chaveLinha(dobras[1].id, 0)]: "12",
      [chaveLinha(dobras[2].id, 0)]: "14",
      [chaveLinha(flex.id, 0)]: "22",
    };
    const { antes, r } = verificarEquivalencia(e, valores);
    expect(antes[imc.id]).toBe("22.9");
    expect(antes[`${cls.id}:opcoes`]).toBe("Normal#0");
    expect(antes[`${clsFlex.id}:opcoes`]).toBe("Fraco#0");
    expect(r.avisos).toEqual([]);
    // Sem dados, os erros continuam erros nos mesmos lugares.
    verificarEquivalencia(e, {});
  });

  it("campo repetível com coluna homônima do exame, agregação e pontuação", () => {
    const carga = num("Carga");
    const total = calc("Total", "SOMA({Volume}) + {Q}");
    const q = col("Q", "MULTIPLA_ESCOLHA", {
      pontuacoes: [
        { opcao: "A", pontos: 1 },
        { opcao: "B", pontos: 4 },
      ],
    });
    const cargaEntrada = num("Carga");
    const reps = num("Reps");
    const vol = calc("Volume", "{Carga} * {Reps} + {Q}");
    const cls = auto("Nível", [
      { opcao: "Leve", formula: "{Volume} < 50" },
      { opcao: "Pesado", formula: "{Volume} >= 50" },
    ]);
    const e = exame([
      { nome: "Resumo", campos: [campo([carga, total, q])] },
      { nome: "Séries", campos: [campo([cargaEntrada, reps, vol, cls], true, "serie")] },
    ]);
    const valores: Valores = {
      [chaveLinha(carga.id, 0)]: "1000",
      [chaveLinha(q.id, 0)]: "B",
      [chaveLinha(cargaEntrada.id, 0)]: "10",
      [chaveLinha(reps.id, 0)]: "3",
      [chaveLinha(cargaEntrada.id, 1)]: "20",
      [chaveLinha(reps.id, 1)]: "5",
      [chaveLinha(cargaEntrada.id, 2)]: "",
      [chaveLinha(reps.id, 2)]: "1",
    };
    const { antes } = verificarEquivalencia(e, valores);
    expect(antes[chaveLinha(vol.id, 0)]).toBe("34");
    expect(antes[chaveLinha(vol.id, 1)]).toBe("104");
    expect(antes[chaveLinha(vol.id, 2)]).toBe("erro");
    expect(antes[total.id]).toBe("142");
    expect(antes[`${chaveLinha(cls.id, 1)}:opcoes`]).toBe("Pesado#0");
  });

  it("coluna Idade preenchida (precedência sobre o paciente)", () => {
    const idade = num("Idade");
    const x = calc("X", "{Idade} * 2 + {Sexo}");
    const e = exame([{ nome: "Dados", campos: [campo([idade, x])] }]);
    const { antes, r } = verificarEquivalencia(e, { [chaveLinha(idade.id, 0)]: "7" });
    expect(antes[x.id]).toBe("14");
    expect(r.avisos).toHaveLength(1);
  });

  it("coluna Idade vazia: antes caía na idade do paciente, agora pede a coluna (e a migração avisa)", () => {
    const idade = num("Idade");
    const x = calc("X", "{Idade} * 2");
    const e = exame([{ nome: "Dados", campos: [campo([idade, x])] }]);
    const r = migrarReferenciasDoExame(e);
    expect(fotografar(e, false, {}, [0])[x.id]).toBe("80");
    expect(fotografar(aplicar(e, r), true, {}, [0])[x.id]).toBe("erro");
    expect(r.avisos).toEqual([
      'Coluna "Dados > X": "{Idade}" agora é só a coluna Dados > Idade — antes, com ela vazia, valia o dado do paciente; se a intenção era o paciente, troque por {Idade}',
    ]);
  });

  it("tabela com chave de coluna (e coluna calculada como chave)", () => {
    const medida = num("Medida");
    const dobro = calc("Dobro", "{Medida} * 2");
    const cls = auto("Classe", [
      { opcao: "Abaixo", formula: "{Medida} < {Ref.Corte}" },
      { opcao: "Acima", formula: "{Medida} >= {Ref.Corte}" },
    ]);
    const tabela: TabelaReferencia = {
      nome: "Ref",
      chaves: ["Dobro", "Sexo"],
      saidas: ["Corte"],
      linhas: [
        { faixas: [{ min: "0", max: "10" }, { min: "", max: "" }], valores: ["3"] },
        { faixas: [{ min: "10", max: "" }, { min: "0", max: "0" }], valores: ["50"] },
      ],
    };
    const e = exame([{ nome: "Teste", campos: [campo([medida, dobro, cls])] }], [], [tabela]);
    for (const v of ["2", "4", "20", "40", ""]) {
      const { antes } = verificarEquivalencia(e, { [chaveLinha(medida.id, 0)]: v });
      if (v === "4") expect(antes[`${cls.id}:opcoes`]).toBe("Acima#0");
      if (v === "20") expect(antes[`${cls.id}:opcoes`]).toBe("Abaixo#0");
    }
  });

  // Exames gerados ao acaso (semente fixa, reproduzível): colunas, campos
  // repetíveis, variáveis, condições, pontuação, Idade/Sexo, agregações.
  describe("exames gerados", () => {
    function gerador(semente: number) {
      let estado = semente >>> 0;
      const aleatorio = () => {
        estado = (estado + 0x6d2b79f5) >>> 0;
        let t = estado;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const inteiro = (n: number) => Math.floor(aleatorio() * n);
      const escolher = <T,>(lista: T[]): T => lista[inteiro(lista.length)];
      return { aleatorio, inteiro, escolher };
    }

    const TITULOS = ["Peso", "Altura", "Carga", "Valor", "Força", "X", "Y", "Z", "W"];
    const SECOES = ["Seção 1", "Seção 2", "Medidas", "Seção 1"];
    const OPERADORES = [" + ", " - ", " * "];

    function gerarExame(semente: number): { e: ExameParaMigrar; valores: Valores } {
      const { aleatorio, inteiro, escolher } = gerador(semente);
      const titulosLivres = [...TITULOS].sort(() => aleatorio() - 0.5);
      const doExame: string[] = []; // títulos referenciáveis (não-repetíveis), na ordem
      const calculadas: string[] = [];
      const secoes: { nome: string; campos: Campo[] }[] = [];
      const valores: Valores = {};
      const pontuadas: string[] = [];

      const nSecoes = 1 + inteiro(3);
      for (let s = 0; s < nSecoes; s++) {
        const campos: Campo[] = [];
        const nCampos = 1 + inteiro(2);
        for (let f = 0; f < nCampos; f++) {
          const repetivel = doExame.length > 0 && aleatorio() < 0.3;
          const colunas: ColunaParaMigrar[] = [];
          if (repetivel) {
            // Entrada: colunas próprias (pode repetir um título do exame) + uma calculada.
            const proprios = [escolher(["Reps", "Carga", "Valor"])];
            for (const t of proprios) colunas.push(num(t));
            const refs = [...proprios, escolher(doExame), "Idade"];
            colunas.push(
              calc(
                "Resultado",
                refs.map((r) => `{${r}}`).join(escolher(OPERADORES)),
              ),
            );
            for (const c of colunas) {
              if (c.tipo !== "NUMERO") continue;
              for (const linha of [0, 1, 2]) {
                if (aleatorio() < 0.85) valores[chaveLinha(c.id, linha)] = String(inteiro(20));
              }
            }
          } else {
            const nColunas = 1 + inteiro(3);
            for (let k = 0; k < nColunas && titulosLivres.length > 0; k++) {
              const titulo = titulosLivres.pop()!;
              const sorte = aleatorio();
              if (doExame.length >= 1 && sorte < 0.35) {
                // CALCULADO só cita o que já existe (sem ciclo).
                const refs = Array.from({ length: 1 + inteiro(3) }, () =>
                  escolher([...doExame, ...doExame, "Idade", "Sexo", "Fator"]),
                );
                const corpo = refs.map((r) => `{${r}}`).join(escolher(OPERADORES));
                const formula =
                  aleatorio() < 0.3
                    ? `SE({${escolher(doExame)}} > 5; ${corpo}; ABS(${corpo}) / 2)`
                    : aleatorio() < 0.2
                      ? `SOMA({${escolher(doExame)}}) + ${corpo}`
                      : corpo;
                colunas.push(calc(titulo, formula));
                calculadas.push(titulo);
              } else if (doExame.length >= 1 && sorte < 0.5) {
                const ref = `{${escolher(doExame)}}`;
                colunas.push(
                  auto(titulo, [
                    { opcao: "Baixo", formula: `${ref} < 10` },
                    { opcao: "Alto", formula: `${ref} >= 10 && ${ref} < 1000` },
                  ]),
                );
                continue; // automática sem pontuação: não é referenciável
              } else if (sorte < 0.6) {
                const c = col(titulo, "MULTIPLA_ESCOLHA", {
                  pontuacoes: [
                    { opcao: "A", pontos: 1 },
                    { opcao: "B", pontos: 3 },
                  ],
                });
                if (aleatorio() < 0.8) valores[chaveLinha(c.id, 0)] = escolher(["A", "B"]);
                colunas.push(c);
                pontuadas.push(titulo);
              } else {
                const c = num(titulo);
                if (aleatorio() < 0.85) valores[chaveLinha(c.id, 0)] = String(inteiro(30));
                colunas.push(c);
              }
              doExame.push(titulo);
            }
          }
          if (colunas.length > 0) campos.push(campo(colunas, repetivel));
        }
        secoes.push({ nome: SECOES[s], campos });
      }

      // Uma calculada usa a soma global, se existir pontuada.
      if (pontuadas.length > 0 && titulosLivres.length > 0) {
        const t = titulosLivres.pop()!;
        secoes[secoes.length - 1].campos.push(campo([calc(t, "{Soma pontuacoes} * 2")]));
      }

      const variaveis: VariavelExame[] =
        doExame.length > 0
          ? [{ nome: "Fator", formula: `{${doExame[0]}} / 2 + 1` }]
          : [{ nome: "Fator", formula: "1" }];
      return { e: exame(secoes, variaveis), valores };
    }

    const SEMENTES = Array.from({ length: 1000 }, (_, i) => i + 1);
    it.each(SEMENTES)("semente %i", (semente) => {
      const { e, valores } = gerarExame(semente);
      // Gerou um exame que a regra antiga barraria (ex.: título repetido): pula.
      if (validar(e, false) !== null) return;
      verificarEquivalencia(e, valores);
    });

    it("a maioria das sementes gera exame válido (o teste não é vazio)", () => {
      const validos = SEMENTES.filter((s) => validar(gerarExame(s).e, false) === null);
      expect(validos.length).toBeGreaterThan(SEMENTES.length * 0.8);
    });
  });
});
