import { describe, expect, it } from "vitest";
import {
  acrescentarValoresCalculados,
  seriesPorSecao,
  montarLinhasComparacaoRapida,
  filtrarSeriesPorChaves,
  montarSeriesNumericas,
  resumirSerie,
  type ComparacaoRapidaExame,
} from "./comparacao-rapida";

describe("resumirSerie", () => {
  it("calcula delta e percentual entre primeiro e último valor", () => {
    expect(resumirSerie([{ valor: 27 }, { valor: 30 }, { valor: 36 }])).toEqual({
      inicial: 27,
      final: 36,
      delta: 9,
      percentual: 33,
      direcao: "alta",
    });
  });

  it("detecta queda", () => {
    const r = resumirSerie([{ valor: 80 }, { valor: 60 }]);
    expect(r?.delta).toBe(-20);
    expect(r?.percentual).toBe(-25);
    expect(r?.direcao).toBe("queda");
  });

  it("ignora pontos nulos nas pontas", () => {
    const r = resumirSerie([{ valor: null }, { valor: 10 }, { valor: null }, { valor: 12 }]);
    expect(r?.inicial).toBe(10);
    expect(r?.final).toBe(12);
  });

  it("retorna null com menos de 2 valores", () => {
    expect(resumirSerie([{ valor: 5 }, { valor: null }])).toBeNull();
  });

  it("percentual é null quando o inicial é zero", () => {
    expect(resumirSerie([{ valor: 0 }, { valor: 4 }])?.percentual).toBeNull();
  });

  it("estável quando não muda", () => {
    expect(resumirSerie([{ valor: 5 }, { valor: 5 }])?.direcao).toBe("estavel");
  });
});

function coluna(id: string, titulo: string, tipo = "TEXTO") {
  return { id, titulo, ordem: 0, tipo, formatacao: null, multiplaSelecao: false };
}

describe("montarLinhasComparacaoRapida", () => {
  it("monta uma linha por coluna de campo não-repetível, com valor de cada execução", () => {
    const exame: ComparacaoRapidaExame = {
      secoes: [
        {
          id: "s1",
          nome: "Antropometria",
          ordem: 0,
          campos: [
            {
              id: "c1",
              nome: "Peso",
              ordem: 0,
              repetivel: false,
              colunas: [coluna("col1", "Peso (kg)")],
            },
          ],
        },
      ],
    };

    const execucoes = [
      { id: "avaliacao", valores: [{ colunaId: "col1", linha: 0, valor: "55.7" }] },
      { id: "retorno1", valores: [{ colunaId: "col1", linha: 0, valor: "55.35" }] },
    ];

    const secoes = montarLinhasComparacaoRapida(exame, execucoes);

    expect(secoes).toHaveLength(1);
    expect(secoes[0].linhas).toHaveLength(1);
    const [linha] = secoes[0].linhas;
    expect(linha.coluna.id).toBe("col1");
    expect(linha.valoresPorExecucaoId.get("avaliacao")).toBe("55.7");
    expect(linha.valoresPorExecucaoId.get("retorno1")).toBe("55.35");
  });

  it("enumera linhas de campo repetível pela união entre execuções, mesmo quando uma não tem aquela linha", () => {
    const exame: ComparacaoRapidaExame = {
      secoes: [
        {
          id: "s1",
          nome: "Sangue",
          ordem: 0,
          campos: [
            {
              id: "c1",
              nome: "Exame de sangue",
              ordem: 0,
              repetivel: true,
              colunas: [coluna("col1", "Valor")],
            },
          ],
        },
      ],
    };

    const execucoes = [
      {
        id: "avaliacao",
        valores: [
          { colunaId: "col1", linha: 0, valor: "A" },
          { colunaId: "col1", linha: 1, valor: "B" },
        ],
      },
      // retorno só preencheu a linha 0 — a linha 1 continua aparecendo, vazia
      { id: "retorno1", valores: [{ colunaId: "col1", linha: 0, valor: "A2" }] },
    ];

    const secoes = montarLinhasComparacaoRapida(exame, execucoes);
    const linhas = secoes[0].linhas;

    expect(linhas).toHaveLength(2);
    expect(linhas[0].linha).toBe(0);
    expect(linhas[0].valoresPorExecucaoId.get("avaliacao")).toBe("A");
    expect(linhas[0].valoresPorExecucaoId.get("retorno1")).toBe("A2");
    expect(linhas[1].linha).toBe(1);
    expect(linhas[1].valoresPorExecucaoId.get("avaliacao")).toBe("B");
    expect(linhas[1].valoresPorExecucaoId.get("retorno1")).toBeUndefined();
  });

  it("mantém a linha de uma coluna sem nenhum valor preenchido em qualquer execução (célula vazia, não escondida)", () => {
    const exame: ComparacaoRapidaExame = {
      secoes: [
        {
          id: "s1",
          nome: "Sec",
          ordem: 0,
          campos: [
            {
              id: "c1",
              nome: "Campo",
              ordem: 0,
              repetivel: false,
              colunas: [coluna("col1", "Nunca preenchido")],
            },
          ],
        },
      ],
    };

    const execucoes = [
      { id: "avaliacao", valores: [] },
      { id: "retorno1", valores: [] },
    ];

    const secoes = montarLinhasComparacaoRapida(exame, execucoes);

    expect(secoes[0].linhas).toHaveLength(1);
    expect(secoes[0].linhas[0].valoresPorExecucaoId.get("avaliacao")).toBeUndefined();
    expect(secoes[0].linhas[0].valoresPorExecucaoId.get("retorno1")).toBeUndefined();
  });
});

describe("montarSeriesNumericas", () => {
  it("monta uma série só para colunas do tipo NUMERO, ignorando as demais", () => {
    const exame: ComparacaoRapidaExame = {
      secoes: [
        {
          id: "s1",
          nome: "Antropometria",
          ordem: 0,
          campos: [
            {
              id: "c1",
              nome: "Peso",
              ordem: 0,
              repetivel: false,
              colunas: [
                coluna("peso", "Peso (kg)", "NUMERO"),
                coluna("obs", "Observação", "TEXTO"),
              ],
            },
          ],
        },
      ],
    };

    const execucoes = [
      { id: "avaliacao", valores: [{ colunaId: "peso", linha: 0, valor: "55.7" }, { colunaId: "obs", linha: 0, valor: "ok" }] },
      { id: "retorno1", valores: [{ colunaId: "peso", linha: 0, valor: "55,35" }, { colunaId: "obs", linha: 0, valor: "ok" }] },
    ];

    const secoes = montarLinhasComparacaoRapida(exame, execucoes);
    const series = montarSeriesNumericas(secoes, ["avaliacao", "retorno1"]);

    expect(series).toHaveLength(1);
    expect(series[0].secaoId).toBe("s1");
    expect(series[0].titulo).toBe("Peso — Peso (kg)");
    expect(series[0].pontos).toEqual([
      { execucaoId: "avaliacao", valor: 55.7 },
      { execucaoId: "retorno1", valor: 55.35 },
    ]);
  });

  it("gera ponto nulo quando a execução não preencheu aquela coluna, sem quebrar a série", () => {
    const exame: ComparacaoRapidaExame = {
      secoes: [
        {
          id: "s1",
          nome: "Sec",
          ordem: 0,
          campos: [
            {
              id: "c1",
              nome: "",
              ordem: 0,
              repetivel: false,
              colunas: [coluna("col1", "Frequência cardíaca", "NUMERO")],
            },
          ],
        },
      ],
    };

    const execucoes = [
      { id: "avaliacao", valores: [{ colunaId: "col1", linha: 0, valor: "70" }] },
      { id: "retorno1", valores: [] },
    ];

    const secoes = montarLinhasComparacaoRapida(exame, execucoes);
    const series = montarSeriesNumericas(secoes, ["avaliacao", "retorno1"]);

    expect(series).toHaveLength(1);
    expect(series[0].pontos).toEqual([
      { execucaoId: "avaliacao", valor: 70 },
      { execucaoId: "retorno1", valor: null },
    ]);
  });

  it("não gera série pra coluna numérica nunca preenchida em nenhuma execução", () => {
    const exame: ComparacaoRapidaExame = {
      secoes: [
        {
          id: "s1",
          nome: "Sec",
          ordem: 0,
          campos: [
            {
              id: "c1",
              nome: "Campo",
              ordem: 0,
              repetivel: false,
              colunas: [coluna("col1", "Nunca preenchido", "NUMERO")],
            },
          ],
        },
      ],
    };

    const execucoes = [
      { id: "avaliacao", valores: [] },
      { id: "retorno1", valores: [] },
    ];

    const secoes = montarLinhasComparacaoRapida(exame, execucoes);
    const series = montarSeriesNumericas(secoes, ["avaliacao", "retorno1"]);

    expect(series).toHaveLength(0);
  });
});

describe("filtrarSeriesPorChaves", () => {
  const mk = (chave: string) => ({ secaoId: "s", chave, titulo: chave, unidade: null, pontos: [] });
  const series = ["a", "b", "c", "d", "e", "f"].map(mk);

  it("null devolve todas", () => {
    expect(filtrarSeriesPorChaves(series, null)).toHaveLength(6);
  });

  it("respeita a ordem escolhida e ignora chaves inexistentes/duplicadas", () => {
    expect(
      filtrarSeriesPorChaves(series, ["c", "x", "a", "c"]).map((s) => s.chave),
    ).toEqual(["c", "a"]);
  });

  it("não limita a quantidade de campos escolhidos", () => {
    expect(
      filtrarSeriesPorChaves(series, ["a", "b", "c", "d", "e", "f"]).map((s) => s.chave),
    ).toEqual(["a", "b", "c", "d", "e", "f"]);
  });

  it("lista vazia devolve nenhuma", () => {
    expect(filtrarSeriesPorChaves(series, [])).toEqual([]);
  });
});

describe("seriesPorSecao", () => {
  const mk = (secaoId: string, chave: string, unidade: string | null, valores: (number | null)[]) => ({
    secaoId,
    chave,
    titulo: chave,
    unidade,
    pontos: valores.map((valor, i) => ({ execucaoId: `e${i}`, valor })),
  });

  it("agrupa por seção mantendo a ordem dentro de cada uma", () => {
    const grupos = seriesPorSecao([mk("s2", "b", null, []), mk("s1", "a", null, []), mk("s2", "c", null, [])]);
    expect([...grupos.keys()]).toEqual(["s2", "s1"]);
    expect(grupos.get("s2")!.map((s) => s.chave)).toEqual(["b", "c"]);
  });
});

describe("acrescentarValoresCalculados", () => {
  const exame = {
    secoes: [
      {
        campos: [
          {
            repetivel: false,
            colunas: [
              { id: "peso", titulo: "Peso", tipo: "NUMERO" },
              { id: "altura", titulo: "Altura", tipo: "NUMERO" },
              {
                id: "imc",
                titulo: "IMC",
                tipo: "CALCULADO",
                formula: "{Peso} / ({Altura} * {Altura})",
              },
              {
                id: "idade2",
                titulo: "Idade x2",
                tipo: "CALCULADO",
                formula: "{Idade} * 2",
              },
            ],
          },
        ],
      },
    ],
  };

  it("calcula a coluna CALCULADO por execução, a partir dos valores de cada uma", () => {
    const execucoes = [
      {
        id: "a",
        valores: [
          { colunaId: "peso", linha: 0, valor: "80" },
          { colunaId: "altura", linha: 0, valor: "2" },
        ],
      },
      {
        id: "b",
        valores: [
          { colunaId: "peso", linha: 0, valor: "72" },
          { colunaId: "altura", linha: 0, valor: "2" },
        ],
      },
    ];
    const [a, b] = acrescentarValoresCalculados(exame, execucoes, { idade: 30 });
    expect(a.valores).toContainEqual({ colunaId: "imc", linha: 0, valor: "20" });
    expect(b.valores).toContainEqual({ colunaId: "imc", linha: 0, valor: "18" });
    expect(a.valores).toContainEqual({ colunaId: "idade2", linha: 0, valor: "60" });
  });

  it("usa a idade de cada execução quando recebe uma função (idade congelada)", () => {
    const semValores: { colunaId: string; linha: number; valor: string }[] = [];
    const execucoes = [
      { id: "a", idade: 30 as number | null, valores: semValores },
      { id: "b", idade: 32, valores: semValores },
      { id: "c", idade: null, valores: semValores },
    ];
    const [a, b, c] = acrescentarValoresCalculados(exame, execucoes, (e) => ({
      idade: e.idade,
    }));
    expect(a.valores).toContainEqual({ colunaId: "idade2", linha: 0, valor: "60" });
    expect(b.valores).toContainEqual({ colunaId: "idade2", linha: 0, valor: "64" });
    expect(c.valores.find((v) => v.colunaId === "idade2")).toBeUndefined();
  });

  it("deixa sem valor quando falta dado de origem e não altera a entrada", () => {
    const execucoes = [{ id: "a", valores: [{ colunaId: "peso", linha: 0, valor: "80" }] }];
    const [a] = acrescentarValoresCalculados(exame, execucoes);
    expect(a.valores.find((v) => v.colunaId === "imc")).toBeUndefined();
    expect(execucoes[0].valores).toHaveLength(1);
  });

  it("calculada aparece na linha da comparação e na série numérica", () => {
    const execucoes = acrescentarValoresCalculados(
      exame,
      [
        { id: "a", valores: [{ colunaId: "peso", linha: 0, valor: "80" }, { colunaId: "altura", linha: 0, valor: "2" }] },
        { id: "b", valores: [{ colunaId: "peso", linha: 0, valor: "72" }, { colunaId: "altura", linha: 0, valor: "2" }] },
      ],
    );
    const secoes = montarLinhasComparacaoRapida(
      {
        secoes: exame.secoes.map((s, i) => ({
          id: `s${i}`,
          nome: "S",
          ordem: 0,
          campos: s.campos.map((c, j) => ({
            id: `c${j}`,
            nome: "",
            ordem: 0,
            repetivel: c.repetivel,
            colunas: c.colunas.map((col, k) => ({
              id: col.id,
              titulo: col.titulo,
              ordem: k,
              tipo: col.tipo,
              multiplaSelecao: false,
            })),
          })),
        })),
      },
      execucoes,
    );
    const linhaImc = secoes[0].linhas.find((l) => l.coluna.id === "imc")!;
    expect(linhaImc.valoresPorExecucaoId.get("a")).toBe("20");
    const series = montarSeriesNumericas(secoes, ["a", "b"]);
    expect(series.find((s) => s.titulo === "IMC")?.pontos.map((p) => p.valor)).toEqual([20, 18]);
  });

  it("calcula a coluna de campo repetível em cada entrada de cada execução", () => {
    const exame = {
      secoes: [
        {
          campos: [
            {
              repetivel: true,
              colunas: [
                { id: "carga", titulo: "Carga", tipo: "NUMERO" },
                { id: "dobro", titulo: "Dobro", tipo: "CALCULADO", formula: "{Carga} * 2" },
              ],
            },
          ],
        },
      ],
    };
    const [a, b] = acrescentarValoresCalculados(exame, [
      {
        id: "a",
        valores: [
          { colunaId: "carga", linha: 0, valor: "10" },
          { colunaId: "carga", linha: 1, valor: "20" },
        ],
      },
      { id: "b", valores: [{ colunaId: "carga", linha: 0, valor: "" }] },
    ]);
    expect(a.valores.filter((v) => v.colunaId === "dobro")).toEqual([
      { colunaId: "dobro", linha: 0, valor: "20" },
      { colunaId: "dobro", linha: 1, valor: "40" },
    ]);
    expect(b.valores.filter((v) => v.colunaId === "dobro")).toEqual([]);
  });

  it("agregação soma as entradas de cada execução", () => {
    const exame = {
      secoes: [
        {
          nome: "Medidas",
          campos: [
            {
              repetivel: true,
              colunas: [{ id: "valor", titulo: "Valor", tipo: "NUMERO" }],
            },
            {
              repetivel: false,
              colunas: [
                {
                  id: "total",
                  titulo: "Total",
                  tipo: "CALCULADO",
                  formula: "SOMA({Medidas > Valor})",
                },
              ],
            },
          ],
        },
      ],
    };
    const [a] = acrescentarValoresCalculados(exame, [
      {
        id: "a",
        valores: [
          { colunaId: "valor", linha: 0, valor: "10" },
          { colunaId: "valor", linha: 1, valor: "20" },
        ],
      },
    ]);
    expect(a.valores.find((v) => v.colunaId === "total")).toEqual({
      colunaId: "total",
      linha: 0,
      valor: "30",
    });
  });

  it("exame sem coluna calculada devolve as execuções como vieram", () => {
    const execucoes = [{ id: "a", valores: [] }];
    expect(
      acrescentarValoresCalculados(
        { secoes: [{ campos: [{ repetivel: false, colunas: [{ id: "x", titulo: "X", tipo: "NUMERO" }] }] }] },
        execucoes,
      ),
    ).toBe(execucoes);
  });
});

describe("montarSeriesNumericas — Testes Especiais e Goniometria", () => {
  function secoesCom(tipo: string, valores: Record<string, string>) {
    const exame: ComparacaoRapidaExame = {
      secoes: [
        {
          id: "s1",
          nome: "Testes",
          ordem: 0,
          campos: [{ id: "c1", nome: "", ordem: 0, repetivel: false, colunas: [coluna("col", "Testes", tipo)] }],
        },
      ],
    };
    return montarLinhasComparacaoRapida(
      exame,
      Object.entries(valores).map(([id, valor]) => ({ id, valores: [{ colunaId: "col", linha: 0, valor }] })),
    );
  }

  it("teste especial: série por teste + lado para EVA e medida, nunca para Resultado/sim-não", () => {
    const teste = (lado: string, dor: number | null, medida?: number) => ({
      nome: "Teste, de Neer",
      lado,
      camposAvaliacao: ["dor", "formigamento", "medida"],
      resultado: { resultado: "Positivo", dor, formigamento: true, ...(medida !== undefined ? { medida } : {}) },
    });
    const secoes = secoesCom("TESTE_ESPECIAL", {
      a: JSON.stringify([teste("Direito", 8, 3), teste("Esquerdo", 2)]),
      r: JSON.stringify([teste("Direito", 3)]),
    });
    const series = montarSeriesNumericas(secoes, ["a", "r"]);
    expect(series.map((s) => [s.titulo, s.unidade, s.pontos.map((p) => p.valor)])).toEqual([
      ["Teste, de Neer (Direito) — Dor (EVA)", null, [8, 3]],
      ["Teste, de Neer (Direito) — Medida", "cm", [3, null]],
      ["Teste, de Neer (Esquerdo) — Dor (EVA)", null, [2, null]],
    ]);
    // A chave segue para o PDF separada por vírgula: o nome vai codificado.
    expect(series.every((s) => !s.chave.includes(","))).toBe(true);
    expect(new Set(series.map((s) => s.chave)).size).toBe(3);
  });

  it("goniometria: série por movimento + lado com o grau alcançado", () => {
    const secoes = secoesCom("GONIOMETRIA", {
      a: JSON.stringify([{ nome: "Ombro Flexão", lado: "Direito", grauAlcancado: "120" }]),
      r: JSON.stringify([
        { nome: "Ombro Flexão", lado: "Direito", grauAlcancado: "150" },
        { nome: "Ombro Abdução", grauAlcancado: "" },
      ]),
    });
    const series = montarSeriesNumericas(secoes, ["a", "r"]);
    expect(series.map((s) => [s.titulo, s.unidade, s.pontos.map((p) => p.valor)])).toEqual([
      ["Ombro Flexão (Direito)", "graus", [120, 150]],
    ]);
  });
});

describe("montarSeriesNumericas — Pressão arterial", () => {
  it("vira uma série de sistólica e outra de diastólica", () => {
    const series = montarSeriesNumericas(
      [
        {
          id: "s",
          nome: "Sinais Vitais",
          linhas: [
            {
              campoId: "c",
              campoNome: "",
              linha: 0,
              repetivel: false,
              coluna: coluna("pa", "PA", "PRESSAO_ARTERIAL"),
              valoresPorExecucaoId: new Map([["e1", "150/95"], ["e2", "120/80"], ["e3", "120/"]]),
            },
          ],
        },
      ],
      ["e1", "e2", "e3"],
    );
    expect(series.map((s) => [s.titulo, s.unidade, s.pontos.map((p) => p.valor)])).toEqual([
      ["PA (sistólica)", "mmHg", [150, 120, null]],
      ["PA (diastólica)", "mmHg", [95, 80, null]],
    ]);
  });
});
