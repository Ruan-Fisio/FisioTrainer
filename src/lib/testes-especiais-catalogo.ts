/**
 * Catálogo inicial da Biblioteca de Testes Especiais (spec 010), extraído do
 * "Manual Ilustrado de Testes Ortopédicos e Neurológicos" (Physiopraxis), na ordem
 * do manual. Vídeo = link "Assista esse teste no YouTube" de cada teste.
 *
 * Carregado pelo seed e pelo botão "Importar testes do manual" (só cria os que
 * faltam, pelo nome — nunca sobrescreve um teste editado na tela).
 * Os campos da avaliação são sugeridos pelo texto (`sugerirCamposAvaliacao`) no
 * momento da importação — e podem ser corrigidos na tela depois.
 */
import {
  sugerirCamposAvaliacao,
  type CampoAvaliacaoChave,
  type RegiaoTeste,
} from "@/lib/testes-especiais";

export type TesteCatalogo = {
  nome: string;
  regiao: RegiaoTeste;
  indicacao: string;
  passos: string[];
  interpretacao: string;
  videoUrl: string;
};

const yt = (id: string) => `https://www.youtube.com/watch?v=${id}`;

export const CATALOGO_TESTES_ESPECIAIS: TesteCatalogo[] = [
  // ── Coluna Cervical ──────────────────────────────────────────────
  {
    nome: "Teste de Spurling",
    regiao: "Coluna Cervical",
    indicacao: "Diagnosticar radiculopatia cervical.",
    passos: [
      "Paciente sentado.",
      "Incline a cabeça do paciente para o lado afetado e aplique pressão para baixo na cabeça.",
      "Observe qualquer dor ou formigamento nos braços.",
    ],
    interpretacao: "Dor ou formigamento nos braços indica possível compressão radicular cervical.",
    videoUrl: yt("6UkWAWufp7E"),
  },
  {
    nome: "Teste de Compressão Cervical",
    regiao: "Coluna Cervical",
    indicacao: "Avaliar a presença de compressão neural ou radiculopatia cervical.",
    passos: [
      "Paciente sentado.",
      "Aplique pressão para baixo sobre a cabeça do paciente.",
      "Observe qualquer dor ou formigamento nos braços.",
    ],
    interpretacao: "Dor ou formigamento nos braços indica possível compressão radicular cervical.",
    videoUrl: yt("3hgAct-LWmM"),
  },
  {
    nome: "Teste de Distração Cervical",
    regiao: "Coluna Cervical",
    indicacao: "Aliviar sintomas de compressão neural cervical e confirmar radiculopatia.",
    passos: [
      "Paciente sentado ou em decúbito dorsal.",
      "Aplique uma tração suave para cima na cabeça do paciente.",
      "Note qualquer alívio da dor ou formigamento.",
    ],
    interpretacao: "Alívio da dor sugere compressão das raízes nervosas cervicais.",
    videoUrl: yt("xucXv596mpU"),
  },
  {
    nome: "Teste de Valsalva",
    regiao: "Coluna Cervical",
    indicacao: "Diagnosticar compressão medular ou radiculopatia cervical.",
    passos: [
      "Paciente sentado.",
      "Instrua o paciente a segurar a respiração e fazer força como se estivesse evacuando.",
      "Observe qualquer dor ou aumento dos sintomas.",
    ],
    interpretacao: "Dor ou formigamento nos braços indica possível compressão radicular cervical.",
    videoUrl: yt("OryIblMMI6Y"),
  },
  // ── Ombro ────────────────────────────────────────────────────────
  {
    nome: "Teste de Jobe (Empty Can Test)",
    regiao: "Ombro",
    indicacao: "Diagnosticar lesões no músculo supraespinhal.",
    passos: [
      "Paciente em pé, braços estendidos à frente, polegares apontando para baixo.",
      "Aplique resistência aos braços do paciente enquanto ele tenta levantar os braços.",
      "Observe qualquer dor ou fraqueza.",
    ],
    interpretacao: "Dor ou fraqueza sugere lesão do músculo supraespinhal.",
    videoUrl: yt("CZaQjLIxKO4"),
  },
  {
    nome: "Teste de Hawkins-Kennedy",
    regiao: "Ombro",
    indicacao: "Diagnosticar síndrome do impacto do ombro.",
    passos: [
      "Paciente sentado.",
      "Flexione o ombro e o cotovelo do paciente a 90 graus.",
      "Rotacione internamente o ombro, aplicando força.",
      "Note qualquer dor no ombro.",
    ],
    interpretacao: "Dor no ombro indica impacto subacromial.",
    videoUrl: yt("ADFRdlWjQlk"),
  },
  {
    nome: "Teste de Neer",
    regiao: "Ombro",
    indicacao: "Diagnosticar síndrome do impacto do ombro.",
    passos: [
      "Paciente sentado.",
      "Com o braço do paciente em posição neutra, eleve passivamente o braço acima da cabeça.",
      "Note qualquer dor no ombro.",
    ],
    interpretacao: "Dor no ombro sugere impacto subacromial.",
    videoUrl: yt("p1UFUVG45gc"),
  },
  {
    nome: "Teste de Apprehension",
    regiao: "Ombro",
    indicacao: "Diagnosticar instabilidade anterior do ombro.",
    passos: [
      "Paciente em decúbito dorsal ou sentado.",
      "Abduza e flexione o cotovelo do paciente a 90 graus.",
      "Rotacione externamente o ombro, observando sinais de apreensão ou dor.",
    ],
    interpretacao: "Apreensão ou dor indica possível instabilidade ou subluxação anterior do ombro.",
    videoUrl: yt("DqMFEeCwHLI"),
  },
  // ── Cotovelo ─────────────────────────────────────────────────────
  {
    nome: "Teste de Tinel",
    regiao: "Cotovelo",
    indicacao: "Diagnosticar irritação do nervo ulnar.",
    passos: [
      "Paciente sentado ou em pé.",
      "Percuta suavemente o nervo ulnar no cotovelo.",
      "Note qualquer sensação de formigamento ou dor.",
    ],
    interpretacao: "Formigamento ou dor indica irritação ou compressão do nervo ulnar.",
    videoUrl: yt("LaYRCeJrSrs"),
  },
  {
    nome: "Teste de Cozen",
    regiao: "Cotovelo",
    indicacao: "Diagnosticar epicondilite lateral (cotovelo de tenista).",
    passos: [
      "Paciente sentado com o cotovelo em flexão.",
      "Peça ao paciente para fazer um punho e estender o pulso contra resistência.",
      "Note qualquer dor sobre o epicôndilo lateral.",
    ],
    interpretacao: "Dor sobre o epicôndilo lateral sugere epicondilite lateral.",
    videoUrl: yt("p_mqcnXMIJY"),
  },
  {
    nome: "Teste de Mill",
    regiao: "Cotovelo",
    indicacao: "Diagnosticar epicondilite lateral.",
    passos: [
      "Paciente sentado.",
      "Flexione o pulso do paciente.",
      "Estenda o cotovelo e prona o antebraço do paciente.",
      "Note qualquer dor sobre o epicôndilo lateral.",
    ],
    interpretacao: "Dor sobre o epicôndilo lateral sugere epicondilite lateral.",
    videoUrl: yt("0viS_X4md2s"),
  },
  {
    nome: "Teste de Valgus Stress",
    regiao: "Cotovelo",
    indicacao: "Avaliar a integridade do ligamento colateral ulnar.",
    passos: [
      "Paciente sentado com o cotovelo em ligeira flexão.",
      "Aplique uma força em valgo no cotovelo do paciente.",
      "Note qualquer dor ou instabilidade medial.",
    ],
    interpretacao: "Dor ou instabilidade medial sugere lesão do ligamento colateral ulnar.",
    videoUrl: yt("Sc8yKqI-8ts"),
  },
  // ── Punho e Mão ──────────────────────────────────────────────────
  {
    nome: "Teste de Phalen",
    regiao: "Punho e Mão",
    indicacao: "Diagnosticar a síndrome do túnel do carpo.",
    passos: [
      "Paciente sentado ou em pé.",
      "Peça ao paciente para flexionar ambos os pulsos e mantê-los juntos por 60 segundos.",
      "Note qualquer dormência ou formigamento nos dedos.",
    ],
    interpretacao: "Dormência ou formigamento nos dedos sugere síndrome do túnel do carpo.",
    videoUrl: yt("SabWgZsIacY"),
  },
  {
    nome: "Teste de Finkelstein",
    regiao: "Punho e Mão",
    indicacao: "Diagnosticar a tenossinovite de De Quervain.",
    passos: [
      "Paciente sentado ou em pé.",
      "Peça ao paciente para fechar o punho com o polegar dentro dos dedos.",
      "Movimente o punho para baixo (desvio ulnar).",
      "Note qualquer dor na base do polegar.",
    ],
    interpretacao: "Dor na base do polegar indica tenossinovite de De Quervain.",
    videoUrl: yt("W5JEC_fJAlc"),
  },
  {
    nome: "Teste de Watson",
    regiao: "Punho e Mão",
    indicacao: "Diagnosticar instabilidade do escafoide.",
    passos: [
      "Paciente sentado.",
      "Segure o escafoide do paciente com uma mão e mova o punho de um lado para o outro.",
      "Note qualquer sensação de dor ou crepitação.",
    ],
    interpretacao: "Dor ou crepitação sugere instabilidade do escafoide.",
    videoUrl: yt("HjDnWQaZ_ic"),
  },
  {
    nome: "Teste de Tinel do Carpo",
    regiao: "Punho e Mão",
    indicacao: "Diagnosticar síndrome do túnel do carpo.",
    passos: [
      "Paciente sentado ou em pé.",
      "Percuta suavemente sobre o nervo mediano no punho.",
      "Note qualquer formigamento nos dedos.",
    ],
    // Texto do manual (repete a interpretação do Finkelstein) — revisar na tela.
    interpretacao: "Dor na base do polegar indica tenossinovite de De Quervain.",
    videoUrl: yt("rLq_RofBSpM"),
  },
  // ── Coluna Torácica ──────────────────────────────────────────────
  {
    nome: "Teste de Roos",
    regiao: "Coluna Torácica",
    indicacao: "Diagnosticar síndrome do desfiladeiro torácico.",
    passos: [
      "Paciente sentado.",
      "Peça ao paciente para elevar os braços a 90 graus, flexionar os cotovelos a 90 graus e abrir e fechar as mãos repetidamente por 3 minutos.",
      "Note qualquer sensação de dor, cansaço ou formigamento nos braços.",
    ],
    interpretacao: "Dor, cansaço ou formigamento nos braços sugere síndrome do desfiladeiro torácico.",
    videoUrl: yt("RrfMSO26HJY"),
  },
  {
    nome: "Teste de Adams",
    regiao: "Coluna Torácica",
    indicacao: "Diagnosticar escoliose.",
    passos: [
      "Paciente em pé.",
      "Peça ao paciente para se inclinar para frente com os braços estendidos e as mãos juntas.",
      "Observe a coluna vertebral de trás para detectar qualquer assimetria ou curvatura.",
    ],
    interpretacao: "Assimetria ou curvatura visível sugere escoliose.",
    videoUrl: yt("3Du0-7Y1bdk"),
  },
  {
    nome: "Teste de Flexão da Coluna Torácica",
    regiao: "Coluna Torácica",
    indicacao: "Avaliar a integridade da coluna torácica e presença de fraturas.",
    passos: [
      "Posicione o paciente em pé, com os pés alinhados e braços ao lado do corpo.",
      // Texto do manual (igual ao passo 2 do Phalen) — revisar na tela.
      "Peça ao paciente para flexionar ambos os pulsos e mantê-los juntos por 60 segundos.",
      "Observe a coluna torácica. Em uma flexão normal, deve haver uma leve cifose torácica (curvatura arredondada).",
      "Caso a coluna torácica fique reta ou quase reta durante o movimento, isso indica uma retificação torácica. Essa condição pode estar relacionada a rigidez articular ou encurtamento muscular.",
    ],
    interpretacao: "O paciente consegue realizar a flexão da coluna torácica sem dor ou restrição.",
    videoUrl: yt("3nTNMUvfZzM"),
  },
  {
    nome: "Teste de Percussão Torácica",
    regiao: "Coluna Torácica",
    indicacao: "Avaliar a integridade da coluna torácica e presença de fraturas.",
    passos: [
      "Paciente sentado ou em pé.",
      "Percuta suavemente as vértebras torácicas do paciente.",
      "Observe qualquer dor ou sensibilidade.",
    ],
    interpretacao: "Dor ou sensibilidade à percussão sugere possível fratura ou lesão vertebral.",
    videoUrl: yt("1xKuUv4MN8g"),
  },
  // ── Coluna Lombar ────────────────────────────────────────────────
  {
    nome: "Teste de Lasègue",
    regiao: "Coluna Lombar",
    indicacao: "Diagnosticar radiculopatia lombar ou hérnia de disco.",
    passos: [
      "Paciente em decúbito dorsal.",
      "Eleve a perna do paciente em extensão, mantendo o joelho reto.",
      "Note qualquer dor irradiada para a perna.",
    ],
    interpretacao: "Dor irradiada para a perna sugere compressão da raiz nervosa lombar.",
    videoUrl: yt("ACdp0aOdaKg"),
  },
  {
    nome: "Teste de Bragard",
    regiao: "Coluna Lombar",
    indicacao: "Confirmar radiculopatia lombar.",
    passos: [
      "Realize o teste de Lasègue até o ponto em que começa a dor.",
      "Baixe a perna ligeiramente e faça uma dorsiflexão do pé.",
      "Observe qualquer aumento na dor.",
    ],
    interpretacao: "Aumento da dor com a dorsiflexão sugere radiculopatia lombar.",
    videoUrl: yt("o-EPzoShyAQ"),
  },
  {
    nome: "Teste de Milgram",
    regiao: "Coluna Lombar",
    indicacao: "Avaliar a presença de lesão na região lombar ou problemas na musculatura abdominal.",
    passos: [
      "Paciente em decúbito dorsal (deitado de costas).",
      "Peça ao paciente para levantar as duas pernas cerca de 5 a 10 centímetros do leito, mantendo-as estendidas.",
      "Instrua o paciente a segurar as pernas levantadas por 30 segundos.",
    ],
    interpretacao:
      "Se o paciente sentir dor na região lombar ou se não conseguir sustentar as pernas, pode indicar patologia na região lombar, como hérnia de disco, ou fraqueza dos músculos abdominais.",
    videoUrl: yt("u16E4BXzA38"),
  },
  {
    nome: "Teste de Hoover",
    regiao: "Coluna Lombar",
    indicacao: "Avaliar a presença de uma fraqueza muscular verdadeira ou simulada na região lombar.",
    passos: [
      "Paciente em decúbito dorsal (deitado de costas).",
      "Coloque as mãos embaixo de cada calcanhar do paciente.",
      "Peça ao paciente para levantar uma das pernas, mantendo-a estendida, enquanto você avalia a pressão do calcanhar da outra perna na sua mão.",
    ],
    interpretacao:
      "Se o paciente tentar levantar a perna e você sentir pressão no calcanhar oposto, isso indica uma tentativa de esforço verdadeiro.",
    videoUrl: yt("osON63WSZ8k"),
  },
  {
    nome: "Teste de Schober",
    regiao: "Coluna Lombar",
    indicacao: "Avaliar a mobilidade da coluna lombar.",
    passos: [
      "Paciente em pé.",
      "Marque um ponto 5 cm acima da linha sacral e outro 10 cm abaixo.",
      "Peça ao paciente para flexionar para frente e meça a distância entre as marcas novamente.",
    ],
    interpretacao:
      "Aumento da distância entre as marcas sugere normalidade; uma redução significativa indica limitação na mobilidade lombar.",
    videoUrl: yt("2zYQrHydxj0"),
  },
  {
    nome: "Slump Test",
    regiao: "Coluna Lombar",
    indicacao:
      "Avaliação da tensão neural, especialmente do nervo ciático, e de problemas vertebrais como hérnia de disco ou estenose espinhal.",
    // O manual repete este mesmo texto nos passos 1, 2 e 3 — completar na tela.
    passos: ["O paciente senta com pernas pendentes, faz flexão da coluna torácica e lombar."],
    interpretacao:
      "Se houver dor ou sintomas neuropáticos durante o teste, é considerado positivo, indicando tensão neural.",
    videoUrl: yt("HFeLQCNNQ0M"),
  },
  // ── Quadril ──────────────────────────────────────────────────────
  {
    nome: "Teste de Thomas",
    regiao: "Quadril",
    indicacao: "Avaliar a flexibilidade do músculo iliopsoas e detectar encurtamento.",
    passos: [
      "Paciente em decúbito dorsal.",
      "Peça ao paciente para flexionar uma perna contra o peito e manter a outra estendida.",
      "Observe se a perna estendida se eleva do leito.",
    ],
    interpretacao: "Se a perna estendida se elevar, indica encurtamento do músculo iliopsoas.",
    videoUrl: yt("3l7MvNjE1LU"),
  },
  {
    nome: "Teste de FABER (Patrick)",
    regiao: "Quadril",
    indicacao: "Diagnosticar disfunção do quadril ou síndrome do piriforme.",
    passos: [
      "Paciente em decúbito dorsal.",
      "Coloque o pé do paciente sobre o joelho oposto e pressione suavemente o joelho para baixo.",
      "Observe qualquer dor ou limitação de movimento.",
    ],
    interpretacao: "Dor na região do quadril sugere disfunção do quadril ou síndrome do piriforme.",
    videoUrl: yt("3gv0NbtOQEU"),
  },
  {
    nome: "Teste de Trendelenburg",
    regiao: "Quadril",
    indicacao: "Avaliar a função do glúteo médio e detectar fraqueza.",
    passos: [
      "Paciente em pé.",
      "Peça ao paciente para levantar uma perna e ficar em um só pé.",
      "Observe a posição da pelve.",
    ],
    interpretacao:
      "Se a pelve inclinar para o lado oposto ao que está levantado, indica fraqueza do glúteo médio do lado oposto.",
    videoUrl: yt("awDcTzhLKXY"),
  },
  {
    nome: "Teste de Log Roll",
    regiao: "Quadril",
    indicacao: "Avaliar lesões do quadril, como fraturas ou disfunções do labrum.",
    passos: ["Paciente em decúbito dorsal, o examinador rola o quadril para dentro e para fora."],
    interpretacao: "Dor ou limitação sugere lesão no quadril.",
    videoUrl: yt("q7AItdcTVdw"),
  },
  // ── Joelho ───────────────────────────────────────────────────────
  {
    nome: "Teste de Lachman",
    regiao: "Joelho",
    indicacao: "Diagnosticar lesão do ligamento cruzado anterior (LCA).",
    passos: [
      "Paciente em decúbito dorsal com o joelho flexionado a 20-30 graus.",
      "Segure o fêmur com uma mão e a tíbia com a outra, e aplique uma força anterior na tíbia.",
      "Observe o grau de movimento da tíbia em relação ao fêmur.",
    ],
    interpretacao: "Movimentação excessiva da tíbia sugere lesão do LCA.",
    videoUrl: yt("XuvyZ9GKnjM"),
  },
  {
    nome: "Teste de McMurray",
    regiao: "Joelho",
    indicacao: "Diagnosticar lesão meniscal.",
    passos: [
      "Paciente em decúbito dorsal.",
      "Flexione o joelho e o quadril do paciente.",
      "Observe qualquer estalido ou dor.",
    ],
    interpretacao: "Estalido ou dor sugere lesão meniscal.",
    videoUrl: yt("trutAh0fb3g"),
  },
  {
    nome: "Teste de Valgus e Varus",
    regiao: "Joelho",
    indicacao: "Avaliar a integridade dos ligamentos colaterais medial e lateral.",
    passos: [
      "Paciente em decúbito dorsal com o joelho ligeiramente flexionado.",
      "Aplique uma força em valgo (para fora) e varo (para dentro) no joelho.",
      "Observe qualquer dor ou instabilidade.",
    ],
    interpretacao:
      "Dor ou instabilidade medial sugere lesão do ligamento colateral medial; dor ou instabilidade lateral sugere lesão do ligamento colateral lateral.",
    videoUrl: yt("OtoyMuxyRv0"),
  },
  {
    nome: "Teste de Apley",
    regiao: "Joelho",
    indicacao: "Diagnosticar lesão meniscal ou ligamentos.",
    // Texto do manual (descreve um teste de quadril) — revisar na tela.
    passos: [
      "Paciente em decúbito dorsal.",
      "Flexione o quadril do paciente a 90 graus, aduza e rotacione internamente a perna.",
      "Observe qualquer dor no quadril.",
    ],
    interpretacao: "Dor no quadril sugere impingement ou lesão labral.",
    videoUrl: yt("7ZBN7iza9i0"),
  },
  // ── Pé e Tornozelo ───────────────────────────────────────────────
  {
    nome: "Teste de Eversão e Inversão",
    regiao: "Pé e Tornozelo",
    indicacao: "Avaliar a integridade dos ligamentos do tornozelo.",
    passos: [
      "Paciente em decúbito dorsal ou sentado.",
      "Aplique forças de eversão e inversão no tornozelo.",
      "Observe qualquer dor ou instabilidade.",
    ],
    interpretacao: "Dor ou instabilidade sugere lesão dos ligamentos do tornozelo.",
    videoUrl: yt("S9ZOUhUOCVw"),
  },
  {
    nome: "Teste de Homan",
    regiao: "Pé e Tornozelo",
    indicacao: "Diagnosticar trombose venosa profunda.",
    passos: [
      "Paciente em decúbito dorsal.",
      "Dobre o tornozelo do paciente para cima.",
      "Observe qualquer dor na panturrilha.",
    ],
    interpretacao: "Dor na panturrilha sugere trombose venosa profunda.",
    videoUrl: yt("-eq_gIAPP-Y"),
  },
  {
    nome: "Teste de Tinel no Tornozelo",
    regiao: "Pé e Tornozelo",
    indicacao: "Diagnosticar compressão do nervo tibial posterior.",
    passos: [
      "Paciente em decúbito dorsal.",
      "Percuta suavemente sobre o nervo tibial posterior no tornozelo.",
      "Observe qualquer formigamento ou dor.",
    ],
    interpretacao: "Formigamento ou dor sugere compressão do nervo tibial posterior.",
    videoUrl: yt("xz3l21-qiNI"),
  },
  {
    nome: "Teste de Thompson",
    regiao: "Pé e Tornozelo",
    indicacao: "Diagnosticar ruptura do tendão de Aquiles.",
    passos: [
      "Paciente em decúbito ventral com os pés pendentes da mesa.",
      "Comprima suavemente o músculo da panturrilha.",
      "Observe qualquer movimento do pé.",
    ],
    interpretacao: "Ausência de movimento do pé sugere ruptura do tendão de Aquiles.",
    videoUrl: yt("BYbsCgIFiqA"),
  },
  // ── Mandíbula (ATM) ──────────────────────────────────────────────
  {
    nome: "Teste de Abertura e Fechamento da Boca",
    regiao: "Mandíbula (ATM)",
    indicacao: "Avaliar a amplitude de movimento da mandíbula.",
    passos: [
      "Paciente em posição sentada.",
      "Peça ao paciente para abrir a boca o máximo possível e depois fechar lentamente.",
      "Observe qualquer limitação de movimento ou dor durante o movimento.",
    ],
    interpretacao: "Limitação na abertura da boca ou dor durante o movimento sugere disfunção na ATM.",
    videoUrl: yt("9s5Huw9fY5g"),
  },
  {
    nome: "Teste de Lateralidade Mandibular",
    regiao: "Mandíbula (ATM)",
    indicacao: "Avaliar a função da mandíbula ao mover-se lateralmente.",
    passos: [
      "Paciente em posição sentada.",
      "Peça ao paciente para mover a mandíbula para a direita e para a esquerda o máximo possível.",
      "Observe qualquer assimetria ou dor durante o movimento.",
    ],
    interpretacao:
      "Assimetria ou dor durante o movimento lateral sugere disfunção na ATM ou nos músculos mastigatórios.",
    videoUrl: yt("C3303kAN0EA"),
  },
  {
    nome: "Teste de Palpação do Pterigoideo",
    regiao: "Mandíbula (ATM)",
    indicacao: "Avaliar a dor e tensão nos músculos pterigoideos.",
    passos: ["Palpe os músculos pterigoideos internos e externos enquanto o paciente morde."],
    interpretacao: "Dor ou sensibilidade indica disfunção muscular.",
    videoUrl: yt("O9saHtW9ifc"),
  },
  // ── Coluna Cervical (fim do manual) ──────────────────────────────
  {
    nome: "Teste de Dekley",
    regiao: "Coluna Cervical",
    indicacao:
      "Avaliar a circulação na artéria vertebral e identificar possíveis insuficiências vertebrobasilares, que podem causar tontura, vertigem ou outros sintomas neurológicos.",
    passos: [
      "Paciente em decúbito dorsal (deitado de costas) com a cabeça ligeiramente para fora da borda da mesa, sustentada pelo examinador.",
      "Peça ao paciente para estender e rotacionar a cabeça para um lado, mantendo a posição por cerca de 15 a 30 segundos.",
      "Observe se o paciente apresenta sinais de tontura, vertigem, náusea, nistagmo (movimento involuntário dos olhos) ou outros sintomas neurológicos. Repita o teste no lado oposto.",
    ],
    interpretacao:
      "Se o paciente apresentar tontura, vertigem, náusea ou nistagmo, isso pode indicar insuficiência na circulação vertebrobasilar.",
    videoUrl: yt("XizwTuhpQls"),
  },
  {
    nome: "Manobra de Epley",
    regiao: "Coluna Cervical",
    indicacao: "Tratamento da VPPB, reposicionando os cristais dos canais semicirculares do ouvido interno.",
    passos: [
      "Após a descida do paciente na maca utilizando a manobra de Dix-Hallpike, deve-se realizar a manobra de Epley para corrigir os cristais dos canais semicirculares posteriores na VPPB.",
      "O paciente começa sentado, com a cabeça girada 45° para o lado afetado.",
      "O examinador deita o paciente rapidamente com a cabeça pendente para trás e inclinada para o lado afetado, mantendo a posição por 30-60 segundos.",
      "O examinador gira lentamente a cabeça para o lado oposto e move o corpo do paciente para deitar-se de lado, aguardando mais 30 segundos antes de sentar o paciente.",
    ],
    interpretacao: "Redução ou resolução da vertigem ao reposicionar os cristais nos canais semicirculares.",
    videoUrl: yt("vWE7A9Sfu4k"),
  },
];

/** Catálogo pronto para gravar: texto + campos da avaliação sugeridos pelo texto. */
export function catalogoTestesEspeciais(): (TesteCatalogo & { camposAvaliacao: CampoAvaliacaoChave[] })[] {
  return CATALOGO_TESTES_ESPECIAIS.map((teste) => ({
    ...teste,
    camposAvaliacao: sugerirCamposAvaliacao(teste),
  }));
}
