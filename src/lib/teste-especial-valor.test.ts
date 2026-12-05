import { describe, expect, it } from "vitest";
import {
  itensResultadoTeste,
  parseTestesEspeciaisValor,
  resumoResultadoTeste,
  serializarTestesEspeciais,
  testesParaRetorno,
  textoTesteEspecial,
  type TesteEspecialEntry,
} from "@/lib/teste-especial-valor";
import { graficosDaSecao, montarComparativo } from "@/lib/relatorio-comparativo";

const neer: TesteEspecialEntry = {
  nome: "Teste de Neer",
  regiao: "Ombro",
  lado: "Direito",
  camposAvaliacao: ["dor", "formigamento"],
  resultado: { resultado: "Positivo", dor: 6, formigamento: false },
};

describe("parseTestesEspeciaisValor", () => {
  it("tolera vazio, JSON inválido e não-array", () => {
    expect(parseTestesEspeciaisValor("")).toEqual([]);
    expect(parseTestesEspeciaisValor("{")).toEqual([]);
    expect(parseTestesEspeciaisValor('{"nome":"x"}')).toEqual([]);
  });

  it("descarta item sem nome e normaliza campos ausentes ou de tipo errado", () => {
    const valor = JSON.stringify([
      { regiao: "Ombro" },
      { nome: "Phalen", camposAvaliacao: ["dor", 3], resultado: [1] },
      { nome: "Jobe", resultado: { resultado: "Negativo", x: { y: 1 } } },
    ]);
    expect(parseTestesEspeciaisValor(valor)).toEqual([
      { nome: "Phalen", regiao: undefined, lado: undefined, camposAvaliacao: ["dor"], resultado: {} },
      { nome: "Jobe", regiao: undefined, lado: undefined, camposAvaliacao: [], resultado: {} },
    ]);
  });

  it("roundtrip com serializarTestesEspeciais; lista vazia vira string vazia", () => {
    expect(parseTestesEspeciaisValor(serializarTestesEspeciais([neer]))).toEqual([neer]);
    expect(serializarTestesEspeciais([])).toBe("");
  });
});

describe("resultado do teste", () => {
  it("itens na ordem de camposResultadoDoTeste, com texto e número", () => {
    expect(itensResultadoTeste(neer)).toEqual([
      { chave: "resultado", rotulo: "Resultado", tipo: "opcoes", texto: "Positivo", numero: null, unidade: null },
      { chave: "dor", rotulo: "EVA", tipo: "eva", texto: "6 (Dor moderada)", numero: 6, unidade: null },
      { chave: "formigamento", rotulo: "Formigamento", tipo: "sim_nao", texto: "Não", numero: null, unidade: null },
    ]);
  });

  it("medida usa vírgula decimal e unidade; valor de tipo errado conta como vazio", () => {
    const entry: TesteEspecialEntry = {
      nome: "Schober",
      camposAvaliacao: ["medida", "dor"],
      resultado: { medida: 4.5, dor: "6" },
    };
    const itens = itensResultadoTeste(entry);
    expect(itens.find((i) => i.chave === "medida")?.texto).toBe("4,5 cm");
    expect(itens.find((i) => i.chave === "dor")?.texto).toBeNull();
  });

  it("resumo só com campos preenchidos e texto com lado", () => {
    expect(resumoResultadoTeste(neer)).toBe("Positivo · EVA: 6 (Dor moderada) · Formigamento: Não");
    expect(textoTesteEspecial({ ...neer, resultado: {} })).toBe("Teste de Neer (Direito)");
    expect(textoTesteEspecial({ ...neer, lado: undefined, resultado: { resultado: "Negativo" } })).toBe(
      "Teste de Neer: Negativo",
    );
  });

  it("retorno mantém testes e lados, com resultado em branco", () => {
    expect(testesParaRetorno([neer])).toEqual([{ ...neer, resultado: {} }]);
  });
});

describe("comparativo com coluna TESTE_ESPECIAL", () => {
  const exame = {
    secoes: [
      {
        id: "s1",
        nome: "Testes",
        campos: [
          {
            id: "c1",
            nome: "",
            repetivel: false,
            colunas: [
              {
                id: "te",
                titulo: "Testes do ombro",
                tipo: "TESTE_ESPECIAL",
                formatacao: null,
                valorIdeal: null,
                direcaoIdeal: null,
                opcoes: [],
                multiplaSelecao: false,
              },
            ],
          },
        ],
      },
    ],
  };
  const valor = (entries: TesteEspecialEntry[]) => [
    { colunaId: "te", linha: 0, valor: serializarTestesEspeciais(entries) },
  ];

  it("uma linha por campo do teste; EVA com progresso (menos dor = melhora)", () => {
    const secoes = montarComparativo(
      exame,
      valor([neer]),
      valor([{ ...neer, resultado: { resultado: "Negativo", dor: 2, formigamento: false } }]),
      [],
    );
    const linhas = secoes[0].linhas;
    expect(linhas.map((l) => l.rotulo)).toEqual([
      "Teste de Neer — Resultado",
      "Teste de Neer — EVA",
      "Teste de Neer — Formigamento",
    ]);
    expect(linhas[0]).toMatchObject({
      lado: "Direito",
      contexto: "Testes do ombro",
      avaliacaoValor: "Positivo",
      retornoValor: "Negativo",
      progresso: null,
      avaliacaoNumero: null,
    });
    expect(linhas[1]).toMatchObject({ avaliacaoNumero: 6, retornoNumero: 2, progresso: 4 });
  });

  it("casa teste por nome + lado; teste só no retorno aparece com avaliação vazia", () => {
    const esquerdo = { ...neer, lado: "Esquerdo", resultado: { resultado: "Negativo" } };
    const secoes = montarComparativo(exame, valor([neer]), valor([neer, esquerdo]), []);
    const resultado = secoes[0].linhas.filter((l) => l.rotulo.endsWith("Resultado"));
    expect(resultado.map((l) => [l.lado, l.avaliacaoValor, l.retornoValor])).toEqual([
      ["Esquerdo", null, "Negativo"],
      ["Direito", "Positivo", "Positivo"],
    ]);
  });

  it("gráfico só com EVA/medida e sem sufixo quando as unidades se misturam", () => {
    const comMedida = {
      ...neer,
      lado: undefined,
      camposAvaliacao: ["dor", "medida"],
      resultado: { dor: 5, medida: 3 },
    };
    const [secao] = montarComparativo(exame, valor([comMedida]), [], []);
    const [grafico] = graficosDaSecao(secao, 12);
    expect(grafico.itens.map((i) => i.rotulo)).toEqual([
      "Teste de Neer — EVA",
      "Teste de Neer — Medida (cm)",
    ]);
    expect(grafico.sufixo).toBe("");
  });
});
