import { describe, expect, it } from "vitest";
import {
  alvosDeAgregacao,
  chavesDeTabelaDisponiveis,
  colunasReferenciaveis,
  renomearColunaNoExame,
  renomearSecaoNoExame,
  renomearVariavelEmSecoes,
  type ColunaDraft,
  type SecaoDraft,
} from "./exame-draft";
import type { VariavelExame } from "./exame-formula";
import type { TabelaReferencia } from "./tabela-referencia";

function coluna(titulo: string, tipo: ColunaDraft["tipo"], formula = ""): ColunaDraft {
  return { titulo, tipo, formula, opcoesCondicionais: [] } as unknown as ColunaDraft;
}

function secoes(): SecaoDraft[] {
  return [
    {
      nome: "S",
      campos: [
        {
          nome: "Exame",
          repetivel: false,
          identificarMembro: false,
          colunas: [
            coluna("Peso", "NUMERO"),
            coluna("Carga", "NUMERO"),
            coluna("Geral", "CALCULADO", "{S > Carga} * {S > Peso}"),
          ],
        },
        {
          nome: "Série",
          repetivel: true,
          identificarMembro: false,
          colunas: [
            coluna("Reps", "NUMERO"),
            coluna("Volume", "CALCULADO", "{S > Reps} * {S > Peso}"),
          ],
        },
        {
          nome: "Outra série",
          repetivel: true,
          identificarMembro: false,
          colunas: [
            coluna("Reps", "NUMERO"),
            coluna("Carga", "NUMERO"),
            coluna("Total", "CALCULADO", "{S > Reps} * {S > Carga}"),
          ],
        },
      ],
    },
  ];
}

/** Duas seções com colunas de mesmo nome — o caso que motivou a mudança. */
function duasSecoes(): SecaoDraft[] {
  return [
    {
      nome: "Seção 1",
      campos: [
        {
          nome: "Campo",
          repetivel: false,
          identificarMembro: false,
          colunas: [coluna("Valor", "NUMERO"), coluna("Dobro", "CALCULADO", "{Seção 1 > Valor} * 2")],
        },
      ],
    },
    {
      nome: "Seção 2",
      campos: [
        {
          nome: "Campo",
          repetivel: false,
          identificarMembro: false,
          colunas: [
            coluna("Valor", "NUMERO"),
            coluna("Soma", "CALCULADO", "{Seção 1 > Valor} + {Seção 2 > Valor}"),
          ],
        },
      ],
    },
  ];
}

function exame(lista: SecaoDraft[], variaveis: VariavelExame[] = [], tabelas: TabelaReferencia[] = []) {
  return { secoes: lista, variaveis, tabelas };
}

/** Aplica o título novo (as funções recebem o estado de depois) e propaga. */
function renomearColuna(
  e: ReturnType<typeof exame>,
  origem: { secaoIndex: number; campoIndex: number; colunaIndex: number },
  novo: string,
) {
  const antigo = e.secoes[origem.secaoIndex].campos[origem.campoIndex].colunas[origem.colunaIndex].titulo;
  const depois = structuredClone(e.secoes);
  depois[origem.secaoIndex].campos[origem.campoIndex].colunas[origem.colunaIndex].titulo = novo;
  return renomearColunaNoExame({ ...e, secoes: depois }, origem, antigo, novo);
}

function renomearSecao(e: ReturnType<typeof exame>, secaoIndex: number, novo: string) {
  const antigo = e.secoes[secaoIndex].nome;
  const depois = structuredClone(e.secoes);
  depois[secaoIndex].nome = novo;
  return renomearSecaoNoExame({ ...e, secoes: depois }, secaoIndex, antigo, novo);
}

function formula(s: SecaoDraft[], campo: number, col: number, secao = 0) {
  return s[secao].campos[campo].colunas[col].formula;
}

describe("colunasReferenciaveis", () => {
  it("cita cada coluna com a seção", () => {
    expect(colunasReferenciaveis(secoes(), 0, 0, 2)).toEqual(["S > Peso", "S > Carga"]);
  });

  it("campo repetível enxerga as próprias colunas e as do exame", () => {
    expect(colunasReferenciaveis(secoes(), 0, 1, 1)).toEqual([
      "S > Peso",
      "S > Carga",
      "S > Geral",
      "S > Reps",
    ]);
  });

  it("não repete a referência que existe no exame e na entrada", () => {
    expect(colunasReferenciaveis(secoes(), 0, 2, 2)).toEqual([
      "S > Peso",
      "S > Carga",
      "S > Geral",
      "S > Reps",
    ]);
  });

  it("colunas homônimas de seções diferentes aparecem as duas", () => {
    expect(colunasReferenciaveis(duasSecoes(), 1, 0, 1)).toEqual([
      "Seção 1 > Valor",
      "Seção 1 > Dobro",
      "Seção 2 > Valor",
    ]);
  });

  it("seção ainda sem nome fica de fora", () => {
    const lista = duasSecoes();
    lista[0].nome = "  ";
    expect(colunasReferenciaveis(lista, 1, 0, 1)).toEqual(["Seção 2 > Valor"]);
  });
});

describe("chavesDeTabelaDisponiveis", () => {
  it("só Número/Calculado de campo não-repetível, com a seção", () => {
    expect(chavesDeTabelaDisponiveis(secoes())).toEqual(["S > Peso", "S > Carga", "S > Geral"]);
    expect(chavesDeTabelaDisponiveis(duasSecoes())).toEqual([
      "Seção 1 > Valor",
      "Seção 1 > Dobro",
      "Seção 2 > Valor",
      "Seção 2 > Soma",
    ]);
  });
});

describe("renomearColunaNoExame", () => {
  it("só a coluna da seção renomeada muda, mesmo com homônima em outra seção", () => {
    const r = renomearColuna(exame(duasSecoes()), { secaoIndex: 1, campoIndex: 0, colunaIndex: 0 }, "Nota");
    expect(formula(r.secoes, 0, 1, 0)).toBe("{Seção 1 > Valor} * 2");
    expect(formula(r.secoes, 0, 1, 1)).toBe("{Seção 1 > Valor} + {Seção 2 > Nota}");
  });

  it("coluna de campo repetível só renomeia no próprio campo", () => {
    const r = renomearColuna(exame(secoes()), { secaoIndex: 0, campoIndex: 1, colunaIndex: 0 }, "Repetições");
    expect(formula(r.secoes, 1, 1)).toBe("{S > Repetições} * {S > Peso}");
    expect(formula(r.secoes, 2, 2)).toBe("{S > Reps} * {S > Carga}");
  });

  it("coluna do exame renomeia em todo lugar, inclusive em campo repetível", () => {
    const r = renomearColuna(exame(secoes()), { secaoIndex: 0, campoIndex: 0, colunaIndex: 0 }, "Massa");
    expect(formula(r.secoes, 0, 2)).toBe("{S > Carga} * {S > Massa}");
    expect(formula(r.secoes, 1, 1)).toBe("{S > Reps} * {S > Massa}");
  });

  it("não renomeia em campo repetível da mesma seção que tem coluna própria com aquele nome", () => {
    const r = renomearColuna(exame(secoes()), { secaoIndex: 0, campoIndex: 0, colunaIndex: 1 }, "Peso total");
    expect(formula(r.secoes, 0, 2)).toBe("{S > Peso total} * {S > Peso}");
    expect(formula(r.secoes, 2, 2)).toBe("{S > Reps} * {S > Carga}");
  });

  it("propaga para variáveis e chaves de tabela", () => {
    const tabela: TabelaReferencia = {
      nome: "T",
      chaves: ["Idade", "Seção 2 > Valor", "Seção 1 > Valor"],
      saidas: ["X"],
      linhas: [],
    };
    const r = renomearColuna(
      exame(duasSecoes(), [{ nome: "V", formula: "{Seção 2 > Valor} + {Seção 1 > Valor}" }], [tabela]),
      { secaoIndex: 1, campoIndex: 0, colunaIndex: 0 },
      "Nota",
    );
    expect(r.variaveis[0].formula).toBe("{Seção 2 > Nota} + {Seção 1 > Valor}");
    expect(r.tabelas[0].chaves).toEqual(["Idade", "Seção 2 > Nota", "Seção 1 > Valor"]);
  });

  it("variável não acompanha se outra coluna da seção tem o título (pode ser dela)", () => {
    const variaveis = [{ nome: "V", formula: "SOMA({S > Peso}) + {S > Reps}" }];
    const r = renomearColuna(exame(secoes(), variaveis), { secaoIndex: 0, campoIndex: 1, colunaIndex: 0 }, "R");
    expect(r.variaveis[0].formula).toBe("SOMA({S > Peso}) + {S > Reps}");
    const r2 = renomearColuna(exame(secoes(), variaveis), { secaoIndex: 0, campoIndex: 0, colunaIndex: 0 }, "Massa");
    expect(r2.variaveis[0].formula).toBe("SOMA({S > Massa}) + {S > Reps}");
  });

  it("título igual ao antigo (só caixa) ou vazio não faz nada", () => {
    const e = exame(duasSecoes());
    expect(renomearColunaNoExame(e, { secaoIndex: 0, campoIndex: 0, colunaIndex: 0 }, "Valor", " ")).toBe(e);
  });
});

describe("renomearSecaoNoExame", () => {
  it("atualiza referências diretas, agregações, variáveis e tabelas", () => {
    const lista = secoes();
    lista[0].campos[0].colunas[2] = coluna("Geral", "CALCULADO", "SOMA({S > Reps}) + {S > Peso}");
    const tabela: TabelaReferencia = { nome: "T", chaves: ["Sexo", "S > Peso"], saidas: ["X"], linhas: [] };
    const r = renomearSecao(
      exame(lista, [{ nome: "V", formula: "MEDIA({S > Reps}) * {S > Carga}" }], [tabela]),
      0,
      "Medidas",
    );
    expect(formula(r.secoes, 0, 2)).toBe("SOMA({Medidas > Reps}) + {Medidas > Peso}");
    expect(formula(r.secoes, 1, 1)).toBe("{Medidas > Reps} * {Medidas > Peso}");
    expect(r.variaveis[0].formula).toBe("MEDIA({Medidas > Reps}) * {Medidas > Carga}");
    expect(r.tabelas[0].chaves).toEqual(["Sexo", "Medidas > Peso"]);
  });

  it("não mexe nas referências da outra seção", () => {
    const r = renomearSecao(exame(duasSecoes()), 0, "Primeira");
    expect(formula(r.secoes, 0, 1, 0)).toBe("{Primeira > Valor} * 2");
    expect(formula(r.secoes, 0, 1, 1)).toBe("{Primeira > Valor} + {Seção 2 > Valor}");
  });

  it("seção homônima que fica com o nome antigo: só as colunas exclusivas da renomeada mudam", () => {
    const lista = duasSecoes();
    lista[1].nome = "Seção 1";
    lista[1].campos[0].colunas[0] = coluna("Outro", "NUMERO");
    lista[1].campos[0].colunas[1] = coluna("Soma", "CALCULADO", "{Seção 1 > Valor} + {Seção 1 > Outro}");
    const r = renomearSecao(exame(lista), 0, "Nova");
    expect(formula(r.secoes, 0, 1, 1)).toBe("{Nova > Valor} + {Seção 1 > Outro}");
  });

  it("se as duas seções homônimas têm a coluna, a referência fica como está", () => {
    const lista = duasSecoes();
    lista[1].nome = "Seção 1";
    const r = renomearSecao(exame(lista), 0, "Nova");
    expect(formula(r.secoes, 0, 1, 0)).toBe("{Seção 1 > Valor} * 2");
  });
});

describe("renomearVariavelEmSecoes", () => {
  it("troca só o nome exato, nunca uma coluna com o mesmo título", () => {
    const lista = secoes();
    lista[0].campos[0].colunas[2] = coluna("Geral", "CALCULADO", "{Peso} + {S > Peso}");
    const r = renomearVariavelEmSecoes(lista, "Peso", "Fator");
    expect(formula(r, 0, 2)).toBe("{Fator} + {S > Peso}");
  });
});

describe("agregações no rascunho", () => {
  function comAgregacao(formula = "SOMA({S > Reps})"): SecaoDraft[] {
    const lista = secoes();
    lista[0].campos[0].colunas[2] = coluna("Geral", "CALCULADO", formula);
    return lista;
  }

  it("lista os alvos por seção e por coluna, incluindo campo repetível", () => {
    expect(alvosDeAgregacao(secoes())).toEqual([
      "S > Peso",
      "S > Carga",
      "S > Geral",
      "S > Reps",
      "S > Volume",
      "S > Total",
      "Peso",
      "Carga",
      "Geral",
      "Reps",
      "Volume",
      "Total",
    ]);
  });

  it("agregação acompanha a coluna de campo repetível fora do campo", () => {
    const r = renomearColuna(
      exame(comAgregacao("SOMA({S > Volume}) + SOMA({Volume})")),
      { secaoIndex: 0, campoIndex: 1, colunaIndex: 1 },
      "Vol",
    );
    expect(formula(r.secoes, 0, 2)).toBe("SOMA({S > Vol}) + SOMA({Vol})");
  });

  it("agregação não acompanha se outra coluna ainda tem o título antigo", () => {
    const r = renomearColuna(
      exame(comAgregacao("SOMA({S > Reps}) + SOMA({Reps})")),
      { secaoIndex: 0, campoIndex: 1, colunaIndex: 0 },
      "Repetições",
    );
    expect(formula(r.secoes, 0, 2)).toBe("SOMA({S > Reps}) + SOMA({Reps})");
    expect(formula(r.secoes, 1, 1)).toBe("{S > Repetições} * {S > Peso}");
  });

  it("agregação do exame não acompanha se a homônima está em outra seção; a da seção sim", () => {
    const lista = duasSecoes();
    lista[0].campos[0].colunas[1] = coluna(
      "Dobro",
      "CALCULADO",
      "SOMA({Valor}) + SOMA({Seção 1 > Valor})",
    );
    const r = renomearColuna(exame(lista), { secaoIndex: 0, campoIndex: 0, colunaIndex: 0 }, "Nota");
    expect(formula(r.secoes, 0, 1, 0)).toBe("SOMA({Valor}) + SOMA({Seção 1 > Nota})");
  });
});

describe("pressão arterial no rascunho", () => {
  const lista = (): SecaoDraft[] => [
    {
      nome: "SV",
      campos: [
        {
          nome: "",
          repetivel: false,
          identificarMembro: false,
          colunas: [
            coluna("PA", "PRESSAO_ARTERIAL"),
            coluna("Diferença", "CALCULADO", "{SV > PA.Sistólica} - {SV > PA.Diastólica}"),
          ],
        },
      ],
    },
  ];

  it("é oferecida como sistólica e diastólica", () => {
    expect(colunasReferenciaveis(lista(), 0, 0, 1)).toEqual(["SV > PA.Sistólica", "SV > PA.Diastólica"]);
    expect(chavesDeTabelaDisponiveis(lista())).toContain("SV > PA.Sistólica");
    expect(alvosDeAgregacao(lista())).toContain("PA.Diastólica");
  });

  it("renomear a coluna ou a seção acompanha nas fórmulas", () => {
    const r = renomearColuna(exame(lista()), { secaoIndex: 0, campoIndex: 0, colunaIndex: 0 }, "Pressão");
    expect(formula(r.secoes, 0, 1)).toBe("{SV > Pressão.Sistólica} - {SV > Pressão.Diastólica}");
    const s = renomearSecao(exame(lista()), 0, "Sinais");
    expect(formula(s.secoes, 0, 1)).toBe("{Sinais > PA.Sistólica} - {Sinais > PA.Diastólica}");
  });
});
