import { describe, expect, it } from "vitest";
import {
  CAMPOS_AVALIACAO,
  CHAVES_CAMPOS_AVALIACAO,
  REGIOES_TESTE,
  camposResultadoDoTeste,
  classificarEva,
  mesmosCampos,
  normalizarCamposAvaliacao,
  sugerirCamposAvaliacao,
  normalizarVideoUrl,
  youtubeEmbedUrl,
  youtubeVideoId,
} from "./testes-especiais";
import { CATALOGO_TESTES_ESPECIAIS, catalogoTestesEspeciais } from "./testes-especiais-catalogo";
import { lerFormularioTesteEspecial, testeEspecialSchema } from "./validations/teste-especial";

describe("sugerirCamposAvaliacao", () => {
  it("dor e formigamento juntos", () => {
    expect(
      sugerirCamposAvaliacao({ interpretacao: "Dor ou formigamento nos braços indica compressão." }),
    ).toEqual(["dor", "formigamento"]);
  });

  it("dor no plural, maiúscula ou no meio da frase", () => {
    expect(sugerirCamposAvaliacao({ passos: ["Note qualquer alívio das DORES."] })).toEqual(["dor"]);
    expect(sugerirCamposAvaliacao({ passos: ["Observe qualquer dor no ombro."] })).toEqual(["dor"]);
  });

  it("não confunde dor com dorsal ou dorsiflexão; dormência é campo próprio", () => {
    expect(
      sugerirCamposAvaliacao({
        passos: ["Paciente em decúbito dorsal.", "Faça uma dorsiflexão do pé."],
        interpretacao: "Dormência nos dedos.",
      }),
    ).toEqual(["dormencia"]);
  });

  it("ignora acentos e procura na indicação, nos passos e na interpretação", () => {
    expect(sugerirCamposAvaliacao({ indicacao: "Avaliar a dor muscular." })).toEqual(["dor"]);
    expect(sugerirCamposAvaliacao({ passos: ["Observe sinais de apreensao."] })).toEqual(["apreensao"]);
    expect(sugerirCamposAvaliacao({ interpretacao: "Limitação ou restrição." })).toEqual(["limitacao"]);
  });

  it.each([
    ["Observe qualquer dor ou fraqueza.", ["dor", "fraqueza"]],
    ["Dor ou instabilidade medial.", ["dor", "instabilidade"]],
    ["Estalido ou crepitação.", ["estalido"]],
    ["Assimetria visível.", ["assimetria"]],
    ["Tontura, vertigem, náusea ou nistagmo.", ["tontura"]],
    ["Meça a distância entre as marcas.", ["medida"]],
    ["Levantar as pernas 5 a 10 centímetros do leito.", []],
  ])("%s → %o", (texto, esperado) => {
    expect(sugerirCamposAvaliacao({ passos: [texto] })).toEqual(esperado);
  });

  it("texto sem menção não sugere nada (só o Resultado)", () => {
    expect(sugerirCamposAvaliacao({ interpretacao: "Movimentação excessiva da tíbia." })).toEqual([]);
  });
});

describe("normalizarCamposAvaliacao / mesmosCampos", () => {
  it("descarta chave desconhecida, repetida e põe na ordem do catálogo", () => {
    expect(normalizarCamposAvaliacao(["medida", "xyz", "dor", "dor", "constructor"])).toEqual([
      "dor",
      "medida",
    ]);
  });

  it("compara sem depender da ordem", () => {
    expect(mesmosCampos(["formigamento", "dor"], ["dor", "formigamento"])).toBe(true);
    expect(mesmosCampos(["dor"], ["dor", "formigamento"])).toBe(false);
  });

  it("todo campo do catálogo tem rótulos preenchidos", () => {
    for (const chave of CHAVES_CAMPOS_AVALIACAO) {
      const def = CAMPOS_AVALIACAO[chave];
      expect(def.rotulo && def.pergunta && def.curto, chave).toBeTruthy();
    }
  });
});

describe("camposResultadoDoTeste", () => {
  it("sempre tem Resultado Positivo/Negativo/Inconclusivo", () => {
    expect(camposResultadoDoTeste([])).toEqual([
      { chave: "resultado", rotulo: "Resultado", tipo: "opcoes", opcoes: ["Positivo", "Negativo", "Inconclusivo"] },
    ]);
  });

  it("acrescenta os campos escolhidos na ordem do catálogo, com o tipo certo", () => {
    const campos = camposResultadoDoTeste(["medida", "formigamento", "dor", "desconhecido"]);
    expect(campos.map((c) => c.chave)).toEqual(["resultado", "dor", "formigamento", "medida"]);
    expect(campos[1]).toMatchObject({ rotulo: "Dor (EVA)", tipo: "eva", min: 0, max: 10 });
    expect(campos[2]).toMatchObject({ rotulo: "Houve formigamento?", tipo: "sim_nao" });
    expect(campos[3]).toMatchObject({ rotulo: "Medida", tipo: "numero", unidade: "cm" });
  });
});

describe("classificarEva", () => {
  it.each([
    [0, "Sem dor"],
    [1, "Dor leve"],
    [2, "Dor leve"],
    [3, "Dor moderada"],
    [7, "Dor moderada"],
    [8, "Dor intensa"],
    [10, "Dor intensa"],
  ])("%i → %s", (valor, rotulo) => {
    expect(classificarEva(valor)).toBe(rotulo);
  });
});

describe("vídeo do YouTube", () => {
  it("extrai o ID e monta o embed sem cookies", () => {
    const url = "https://www.youtube.com/watch?v=6UkWAWufp7E&ab_channel=Dr.JonasObadia";
    expect(youtubeVideoId(url)).toBe("6UkWAWufp7E");
    expect(youtubeEmbedUrl(url)).toBe("https://www.youtube-nocookie.com/embed/6UkWAWufp7E?rel=0");
    expect(youtubeVideoId("https://youtu.be/-eq_gIAPP-Y")).toBe("-eq_gIAPP-Y");
  });

  it("link vazio ou de outro site não tem vídeo", () => {
    expect(youtubeVideoId(null)).toBeNull();
    expect(youtubeVideoId("")).toBeNull();
    expect(youtubeEmbedUrl("https://vimeo.com/123")).toBeNull();
  });

  it("normaliza para watch?v= descartando parâmetros extras", () => {
    expect(normalizarVideoUrl(" https://youtu.be/abc12345678?t=10 ")).toBe(
      "https://www.youtube.com/watch?v=abc12345678",
    );
  });
});

describe("testeEspecialSchema", () => {
  const valido = {
    nome: "Teste de Exemplo",
    regiao: "Ombro",
    indicacao: "Diagnosticar algo.",
    passos: ["  Paciente sentado. ", "", "Observe."],
    interpretacao: "Dor sugere algo.",
    videoUrl: "https://www.youtube.com/watch?v=abc12345678&ab_channel=X",
    camposAvaliacao: ["formigamento", "dor"],
  };

  it("apara passos, descarta vazios, normaliza vídeo e ordena os campos", () => {
    const r = testeEspecialSchema.parse(valido);
    expect(r.passos).toEqual(["Paciente sentado.", "Observe."]);
    expect(r.videoUrl).toBe("https://www.youtube.com/watch?v=abc12345678");
    expect(r.camposAvaliacao).toEqual(["dor", "formigamento"]);
  });

  it("vídeo é opcional", () => {
    expect(testeEspecialSchema.parse({ ...valido, videoUrl: "" }).videoUrl).toBeNull();
    expect(testeEspecialSchema.parse({ ...valido, videoUrl: null }).videoUrl).toBeNull();
  });

  it.each([
    [{ videoUrl: "https://vimeo.com/1" }, "Informe um link de vídeo do YouTube."],
    [{ passos: ["", "  "] }, "Informe ao menos um passo do procedimento."],
    [{ regiao: "Nariz" }, "Selecione a região."],
    [{ nome: "A" }, "Nome deve ter ao menos 2 caracteres"],
    [{ indicacao: "" }, "Indicação é obrigatória."],
    [{ interpretacao: "  " }, "Interpretação é obrigatória."],
    [{ camposAvaliacao: ["dor", "inventado"] }, "Campo de avaliação inválido."],
  ])("rejeita %o", (parcial, mensagem) => {
    const r = testeEspecialSchema.safeParse({ ...valido, ...parcial });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe(mensagem);
  });

  it("lê os vários campos 'passos' do FormData na ordem", () => {
    const fd = new FormData();
    fd.set("nome", "Teste X");
    fd.set("regiao", "Joelho");
    fd.set("indicacao", "Indicação.");
    fd.append("passos", "Primeiro.");
    fd.append("passos", "Segundo.");
    fd.set("interpretacao", "Interpretação.");
    fd.append("camposAvaliacao", "medida");
    fd.append("camposAvaliacao", "formigamento");
    const r = lerFormularioTesteEspecial(fd);
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({
      passos: ["Primeiro.", "Segundo."],
      videoUrl: null,
      camposAvaliacao: ["formigamento", "medida"],
    });
  });
});

describe("catálogo do manual", () => {
  it("tem os 43 testes, com nomes únicos", () => {
    expect(CATALOGO_TESTES_ESPECIAIS).toHaveLength(43);
    const nomes = CATALOGO_TESTES_ESPECIAIS.map((t) => t.nome.toLowerCase());
    expect(new Set(nomes).size).toBe(nomes.length);
  });

  it("todo teste passa na validação da tela e tem vídeo do YouTube único", () => {
    const ids = new Set<string>();
    for (const teste of catalogoTestesEspeciais()) {
      const r = testeEspecialSchema.safeParse(teste);
      expect(r.success, teste.nome).toBe(true);
      const id = youtubeVideoId(teste.videoUrl);
      expect(id, teste.nome).not.toBeNull();
      ids.add(id!);
    }
    expect(ids.size).toBe(43);
  });

  it("cobre todas as regiões", () => {
    expect(new Set(CATALOGO_TESTES_ESPECIAIS.map((t) => t.regiao))).toEqual(new Set(REGIOES_TESTE));
  });

  it("sugere os campos pelo texto de cada teste", () => {
    const porNome = new Map(catalogoTestesEspeciais().map((t) => [t.nome, t.camposAvaliacao]));
    expect(porNome.get("Teste de Spurling")).toEqual(["dor", "formigamento"]);
    expect(porNome.get("Teste de Phalen")).toEqual(["formigamento", "dormencia"]);
    expect(porNome.get("Teste de Jobe (Empty Can Test)")).toEqual(["dor", "fraqueza"]);
    expect(porNome.get("Teste de Schober")).toEqual(["limitacao", "medida"]);
    expect(porNome.get("Teste de Dekley")).toEqual(["tontura"]);
    expect(porNome.get("Teste de Thomas")).toEqual([]);
    expect(porNome.get("Teste de Lachman")).toEqual([]);
  });

});
