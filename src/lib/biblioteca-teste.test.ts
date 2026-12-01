import { describe, expect, it } from "vitest";
import {
  agrupadorDuplicado,
  campoDefinicaoSchema,
  formatarResultado,
  formatarValorCadastro,
  grupoDoItem,
  MODELO_TESTES_ESPECIAIS,
  montarSchemaItem,
  normalizarResultado,
  numeroDoResultado,
  parseValorBiblioteca,
  serializarValorBiblioteca,
  type CampoBiblioteca,
} from "./biblioteca-teste";

function campo(parcial: Partial<CampoBiblioteca> & Pick<CampoBiblioteca, "id" | "tipo">): CampoBiblioteca {
  return {
    nome: parcial.id,
    escopo: "CADASTRO",
    obrigatorio: false,
    opcoes: [],
    unidade: null,
    escalaMin: null,
    escalaMax: null,
    agrupador: false,
    ...parcial,
  };
}

const regiao = campo({ id: "regiao", nome: "Região", tipo: "OPCOES", opcoes: ["Ombro", "Joelho"], obrigatorio: true, agrupador: true });
const descricao = campo({ id: "desc", nome: "Descrição", tipo: "TEXTO_LONGO" });
const peso = campo({ id: "peso", nome: "Carga", tipo: "NUMERO", unidade: "kg" });
const faixa = campo({ id: "faixa", nome: "Amplitude", tipo: "FAIXA_GRAUS" });
const imagem = campo({ id: "img", nome: "Imagem", tipo: "IMAGEM" });
const resultado = campo({ id: "res", nome: "Resultado", escopo: "RESULTADO", tipo: "OPCOES", opcoes: ["Positivo", "Negativo"] });
const escala = campo({ id: "esc", nome: "Dor", escopo: "RESULTADO", tipo: "ESCALA", escalaMin: 0, escalaMax: 10 });
const grau = campo({ id: "grau", nome: "Grau", escopo: "RESULTADO", tipo: "GRAU" });
const campos = [regiao, descricao, peso, faixa, imagem, resultado, escala, grau];

function erro(r: { success: boolean; error?: { issues: { message: string }[] } }) {
  return r.success ? null : r.error!.issues[0]?.message;
}

describe("campoDefinicaoSchema", () => {
  const base = { nome: "Campo", escopo: "CADASTRO", tipo: "TEXTO_CURTO", obrigatorio: false, opcoes: [], agrupador: false };

  it("limpa o que não se aplica ao tipo", () => {
    expect(campoDefinicaoSchema.parse({ ...base, unidade: "kg", opcoes: ["a", "b"], escalaMin: 0, escalaMax: 5 })).toMatchObject({
      opcoes: [],
      unidade: null,
      escalaMin: null,
      escalaMax: null,
    });
    expect(campoDefinicaoSchema.parse({ ...base, tipo: "NUMERO", unidade: " kg " }).unidade).toBe("kg");
  });

  it("opções: ao menos duas, sem repetição (ignorando vazias)", () => {
    expect(erro(campoDefinicaoSchema.safeParse({ ...base, tipo: "OPCOES", opcoes: ["A", ""] }))).toBe("Adicione ao menos duas opções");
    expect(erro(campoDefinicaoSchema.safeParse({ ...base, tipo: "OPCOES", opcoes: ["A", "a"] }))).toBe("Há opções repetidas");
    expect(campoDefinicaoSchema.parse({ ...base, tipo: "OPCOES", opcoes: ["A", "", "B"] }).opcoes).toEqual(["A", "B"]);
  });

  it("escala exige início < fim", () => {
    expect(erro(campoDefinicaoSchema.safeParse({ ...base, escopo: "RESULTADO", tipo: "ESCALA", escalaMin: "", escalaMax: "" }))).toBe(
      "Informe o início e o fim da escala",
    );
    expect(erro(campoDefinicaoSchema.safeParse({ ...base, escopo: "RESULTADO", tipo: "ESCALA", escalaMin: "10", escalaMax: "0" }))).toBe(
      "O fim da escala deve ser maior que o início",
    );
    expect(campoDefinicaoSchema.parse({ ...base, escopo: "RESULTADO", tipo: "ESCALA", escalaMin: "0", escalaMax: "10" })).toMatchObject({
      escalaMin: 0,
      escalaMax: 10,
    });
  });

  it("tipo precisa existir no escopo; agrupador só em opções de cadastro", () => {
    expect(erro(campoDefinicaoSchema.safeParse({ ...base, escopo: "RESULTADO", tipo: "IMAGEM" }))).toBe(
      '"Imagem" não está disponível para resultado na avaliação',
    );
    expect(erro(campoDefinicaoSchema.safeParse({ ...base, agrupador: true }))).toBe(
      "Só um campo de cadastro do tipo lista de opções pode agrupar os itens",
    );
  });

  it("os campos do modelo Testes Especiais são válidos", () => {
    for (const c of MODELO_TESTES_ESPECIAIS.campos) {
      expect(campoDefinicaoSchema.safeParse(c).success, c.nome).toBe(true);
    }
    expect(MODELO_TESTES_ESPECIAIS.campos.filter((c) => c.agrupador)).toHaveLength(1);
  });
});

describe("agrupadorDuplicado", () => {
  it("só um agrupador por biblioteca (editar o próprio não conta)", () => {
    const existentes = [{ id: "regiao", agrupador: true }, { id: "x", agrupador: false }];
    expect(agrupadorDuplicado(existentes, { agrupador: true })).toBe(true);
    expect(agrupadorDuplicado(existentes, { id: "regiao", agrupador: true })).toBe(false);
    expect(agrupadorDuplicado(existentes, { agrupador: false })).toBe(false);
  });
});

describe("montarSchemaItem", () => {
  const schema = montarSchemaItem(campos);

  it("valida e normaliza os valores de cadastro; ignora campos de resultado e vazios", () => {
    const r = schema.parse({
      nome: " Teste de Neer ",
      valores: {
        regiao: "Ombro",
        desc: "  Impacto subacromial ",
        peso: "2.5",
        faixa: { grauInicial: "0", grauIdealMin: "", grauIdealMax: "90" },
        img: { chave: "bibliotecas/b/x.jpg", nomeOriginal: "neer.jpg", mime: "image/jpeg" },
        res: "qualquer",
        vazio: "",
      },
    });
    expect(r).toEqual({
      nome: "Teste de Neer",
      valores: {
        regiao: "Ombro",
        desc: "Impacto subacromial",
        peso: 2.5,
        faixa: { grauInicial: 0, grauIdealMin: null, grauIdealMax: 90 },
        img: { chave: "bibliotecas/b/x.jpg", nomeOriginal: "neer.jpg", mime: "image/jpeg" },
        res: "qualquer",
        vazio: "",
      },
    });
  });

  it("preserva valor de campo removido (fora da lista)", () => {
    expect(schema.parse({ nome: "Teste", valores: { regiao: "Joelho", removido: "antigo" } }).valores.removido).toBe("antigo");
  });

  it("obrigatório, opção fora da lista, número e imagem inválidos", () => {
    expect(erro(schema.safeParse({ nome: "Teste", valores: {} }))).toBe("Região é obrigatório");
    expect(erro(schema.safeParse({ nome: "Teste", valores: { regiao: "Pé" } }))).toBe("Região: escolha uma das opções");
    expect(erro(schema.safeParse({ nome: "Teste", valores: { regiao: "Ombro", peso: "abc" } }))).toBe("Carga deve ser um número");
    expect(
      erro(schema.safeParse({ nome: "Teste", valores: { regiao: "Ombro", img: { chave: "k", nomeOriginal: "a.pdf", mime: "application/pdf" } } })),
    ).toBe("O arquivo precisa ser uma imagem");
    expect(erro(schema.safeParse({ nome: "T", valores: { regiao: "Ombro" } }))).toBe("Nome deve ter ao menos 2 caracteres");
  });
});

describe("grupoDoItem e formatarValorCadastro", () => {
  it("lê o grupo pelo campo agrupador", () => {
    expect(grupoDoItem(campos, { regiao: "Ombro" })).toBe("Ombro");
    expect(grupoDoItem(campos, {})).toBeNull();
    expect(grupoDoItem([descricao], { regiao: "Ombro" })).toBeNull();
  });

  it("formata número com unidade e faixa de graus; imagem não vira texto", () => {
    expect(formatarValorCadastro(peso, 2.5)).toBe("2.5 kg");
    expect(formatarValorCadastro(faixa, { grauInicial: 0, grauIdealMin: 30, grauIdealMax: 45 })).toBe("0° → 30°–45°");
    expect(formatarValorCadastro(imagem, { chave: "k" })).toBeNull();
    expect(formatarValorCadastro(descricao, "")).toBeNull();
  });
});

describe("valor da execução", () => {
  it("parse tolerante: JSON inválido, não-array e entradas sem item são ignorados", () => {
    expect(parseValorBiblioteca("")).toEqual([]);
    expect(parseValorBiblioteca("{oops")).toEqual([]);
    expect(parseValorBiblioteca('{"a":1}')).toEqual([]);
    expect(
      parseValorBiblioteca(
        JSON.stringify([{ itemId: "i1", nome: "Neer", grupo: "Ombro", resultados: { res: "Positivo", esc: 7 } }, { nome: "sem id" }, { itemId: "i2", nome: "Hawkins" }]),
      ),
    ).toEqual([
      { itemId: "i1", nome: "Neer", grupo: "Ombro", resultados: { res: "Positivo", esc: 7 } },
      { itemId: "i2", nome: "Hawkins", grupo: null, resultados: {} },
    ]);
  });

  it("serializa e volta igual; vazio vira string vazia", () => {
    const entradas = [{ itemId: "i1", nome: "Neer", grupo: "Ombro", resultados: { esc: 3 } }];
    expect(parseValorBiblioteca(serializarValorBiblioteca(entradas))).toEqual(entradas);
    expect(serializarValorBiblioteca([])).toBe("");
  });

  it("normaliza o que foi digitado por tipo", () => {
    expect(normalizarResultado(resultado, "Positivo")).toBe("Positivo");
    expect(normalizarResultado(resultado, "Talvez")).toBeNull();
    expect(normalizarResultado(escala, "7")).toBe(7);
    expect(normalizarResultado(escala, "11")).toBeNull();
    expect(normalizarResultado(escala, "2.5")).toBeNull();
    expect(normalizarResultado(grau, "42,5")).toBe(42.5);
    expect(normalizarResultado(grau, "")).toBeNull();
  });

  it("formata e extrai número para o gráfico", () => {
    expect(formatarResultado(escala, 7)).toBe("7/10");
    expect(formatarResultado(grau, 42.5)).toBe("42,5°");
    expect(formatarResultado(peso, 3)).toBe("3 kg");
    expect(formatarResultado(resultado, "Negativo")).toBe("Negativo");
    expect(formatarResultado(resultado, undefined)).toBeNull();
    expect(numeroDoResultado(escala, 7)).toBe(7);
    expect(numeroDoResultado(resultado, "Positivo")).toBeNull();
  });
});
