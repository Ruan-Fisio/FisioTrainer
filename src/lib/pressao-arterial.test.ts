import { describe, expect, it } from "vitest";
import {
  calcularColunas,
  calcularLinhasRepetiveis,
  avaliarCondicaoOpcao,
  chaveLinha,
  normalizarTitulo,
  validarFormulasDoExame,
  validarFormulasDoExameDetalhado,
  type ColunaCalculo,
} from "@/lib/exame-formula";
import {
  avisoPressao,
  formatarPressao,
  parsePressao,
  partesPressao,
  serializarPressao,
} from "@/lib/pressao-arterial";

const S = "{Sinais Vitais > Pressão arterial.Sistólica}";
const D = "{Sinais Vitais > Pressão arterial.Diastólica}";

/** As condições documentadas em docs/exames.md (Diretriz Brasileira de 2025). */
const CLASSIFICACAO = [
  { opcao: "Hipotensão", formula: `${S} < 90 && ${D} < 80 || ${D} < 60 && ${S} < 120` },
  { opcao: "Normotensão", formula: `${S} entre 90 e 119 && ${D} entre 60 e 79` },
  { opcao: "Pré-hipertensão", formula: `${S} entre 120 e 139 && ${D} < 90 || ${D} entre 80 e 89 && ${S} < 140` },
  { opcao: "Hipertensão estágio 1", formula: `${S} entre 140 e 159 && ${D} < 100 || ${D} entre 90 e 99 && ${S} < 160` },
  { opcao: "Hipertensão estágio 2", formula: `${S} entre 160 e 179 && ${D} < 110 || ${D} entre 100 e 109 && ${S} < 180` },
  { opcao: "Hipertensão estágio 3", formula: `${S} >= 180 || ${D} >= 110` },
];

function colunas(multiplaSelecao = false, repetivel = false): ColunaCalculo[] {
  const base = { repetivel, campoId: "c", secao: "Sinais Vitais" };
  return [
    { ...base, id: "pa", titulo: "Pressão arterial", tipo: "PRESSAO_ARTERIAL" },
    {
      ...base,
      id: "classe",
      titulo: "Classificação",
      tipo: "MULTIPLA_ESCOLHA",
      multiplaSelecao,
      opcoes: CLASSIFICACAO.map((c) => c.opcao),
      opcoesCondicionais: CLASSIFICACAO,
    },
  ];
}

function classificar(pa: string, multipla = false) {
  return calcularColunas(colunas(multipla), (id) => (id === "pa" ? pa : undefined))
    .opcoesAutomaticas.get("classe")!;
}

describe("valor da pressão arterial", () => {
  it("lê o formato gravado e o que era digitado em texto", () => {
    for (const bruto of ["120/80", "120x80", "120 X 80", "120 por 80", "120/80 mmHg"]) {
      expect(parsePressao(bruto)).toEqual({ sistolica: 120, diastolica: 80 });
    }
    expect(formatarPressao("143x84")).toBe("143/84");
    expect(formatarPressao("não aferida")).toBe("não aferida");
    expect(formatarPressao("")).toBe("");
  });

  it("guarda o preenchimento parcial e volta a vazio", () => {
    expect(serializarPressao({ sistolica: "120", diastolica: "" })).toBe("120/");
    expect(partesPressao("120/")).toEqual({ sistolica: "120", diastolica: "" });
    expect(partesPressao("/80")).toEqual({ sistolica: "", diastolica: "80" });
    expect(serializarPressao({ sistolica: "", diastolica: "" })).toBe("");
    expect(serializarPressao({ sistolica: "1a2", diastolica: "8" })).toBe("12/8");
  });

  it("incompleta, em cmHg ou invertida não vira número", () => {
    for (const bruto of ["", null, "120/", "/80", "12/8", "80/120", "abc"]) {
      expect(parsePressao(bruto)).toBeNull();
    }
    expect(avisoPressao("120/")).toBeNull();
    expect(avisoPressao("120/80")).toBeNull();
    expect(avisoPressao("12/8")).toContain("mmHg");
    expect(avisoPressao("80/120")).toContain("maior que a diastólica");
  });
});

describe("pressão arterial nas fórmulas", () => {
  it("classifica toda combinação como a tabela, com exatamente uma opção", () => {
    // Independente das fórmulas: maior categoria hipertensiva; sem ela, hipotensão.
    const nivel = (v: number, limites: number[]) => limites.filter((l) => v >= l).length;
    for (let s = 60; s <= 200; s++) {
      for (let d = 40; d <= 130; d++) {
        if (s <= d) continue;
        const n = Math.max(nivel(s, [120, 140, 160, 180]), nivel(d, [80, 90, 100, 110]));
        const esperada = CLASSIFICACAO[n > 0 ? n + 1 : s < 90 || d < 60 ? 0 : 1].opcao;
        const { selecionadas, erros } = classificar(`${s}/${d}`, true);
        if (selecionadas.length !== 1 || selecionadas[0] !== esperada || Object.keys(erros).length) {
          expect({ pa: `${s}/${d}`, selecionadas, erros }).toEqual({ pa: `${s}/${d}`, selecionadas: [esperada], erros: {} });
        }
      }
    }
  });

  it("incompleta pede a coluna uma vez só", () => {
    const { selecionadas, erros } = classificar("120/");
    expect(selecionadas).toEqual([]);
    expect(erros["Normotensão"]).toBe("Preencha Pressão arterial para calcular");
  });

  it("vale em calculada, agregação e sem acento", () => {
    const base = { repetivel: false, secao: "SV" };
    const { calculados } = calcularColunas(
      [
        { ...base, id: "pa", titulo: "PA", tipo: "PRESSAO_ARTERIAL" },
        { ...base, id: "pam", titulo: "PAM", tipo: "CALCULADO", formula: "({SV > PA.sistolica} + 2 * {SV > PA.Diastólica}) / 3" },
        { ...base, id: "max", titulo: "Máx", tipo: "CALCULADO", formula: "MAX({SV > PA.sistolica})" },
      ],
      (id) => (id === "pa" ? "120/90" : undefined),
    );
    expect(calculados.get("pam")).toEqual({ valor: 100 });
    expect(calculados.get("max")).toEqual({ valor: 120 });
  });

  it("em campo com múltiplas entradas, classifica cada entrada", () => {
    const valores: Record<number, string> = { 0: "110/70", 1: "185/95" };
    const cols = colunas(false, true);
    const ler = (id: string, linha: number) => (id === "pa" ? valores[linha] : undefined);
    const { valoresDoExame } = calcularColunas(cols, () => undefined);
    const { opcoesAutomaticas } = calcularLinhasRepetiveis(cols, () => [0, 1], ler, valoresDoExame);
    expect(opcoesAutomaticas.get(chaveLinha("classe", 0))?.selecionadas).toEqual(["Normotensão"]);
    expect(opcoesAutomaticas.get(chaveLinha("classe", 1))?.selecionadas).toEqual(["Hipertensão estágio 3"]);
  });

  it("valida, sugere a medida e aponta a coluna certa", () => {
    expect(validarFormulasDoExame(colunas())).toBeNull();
    const [pa] = colunas();
    const calculada = { ...pa, id: "x", titulo: "X", tipo: "CALCULADO", formula: "{Sinais Vitais > Pressão arterial} * 2" };
    const erro = validarFormulasDoExameDetalhado([pa, calculada]);
    expect(erro?.colunaIndex).toBe(1);
    expect(erro?.mensagem).toContain(`diga qual medida da pressão: ${S} ou ${D}`);
  });
});

describe("condição com || (OU)", () => {
  const avaliar = (formula: string, a: number, b: number) =>
    avaliarCondicaoOpcao(formula, new Map([[normalizarTitulo("A"), a], [normalizarTitulo("B"), b]]));

  it("basta uma alternativa, e && pesa mais", () => {
    expect(avaliar("{A} > 5 || {B} > 5", 1, 9)).toEqual({ valor: true });
    expect(avaliar("{A} > 5 || {B} > 5", 1, 1)).toEqual({ valor: false });
    expect(avaliar("{A} > 5 || {A} > 0 && {B} > 5", 9, 0)).toEqual({ valor: true });
    expect(avaliar("{A} > 5 && {B} > 5 || {A} == 1", 1, 0)).toEqual({ valor: true });
  });

  it("erro de sintaxe na segunda alternativa é barrado no cadastro", () => {
    const cols = (formula: string) => [
      { titulo: "A", tipo: "NUMERO", repetivel: false },
      { titulo: "M", tipo: "MULTIPLA_ESCOLHA", repetivel: false, opcoes: ["x"], opcoesCondicionais: [{ opcao: "x", formula }] },
    ];
    expect(validarFormulasDoExame(cols("{A} == 1 || {A} >"))).toContain("erro de sintaxe");
    expect(validarFormulasDoExame(cols("{A} == 1 || "))).toContain("erro de sintaxe");
    expect(validarFormulasDoExame(cols("{A} == 1 || {A} > 5"))).toBeNull();
  });
});
