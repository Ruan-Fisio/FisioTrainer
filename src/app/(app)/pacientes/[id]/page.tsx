import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Calendar,
  ClipboardList,
  ClipboardPlus,
  Dumbbell,
  FilePlus2,
  FileText,
  Images,
  NotebookPen,
  Package,
  Pencil,
  Receipt,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { AvaliacoesList } from "@/components/exame-execucoes/avaliacoes-list";
import { EvolucoesList } from "@/components/evolucoes/evolucoes-list";
import { PacienteCobrancasList } from "@/components/cobrancas/paciente-cobrancas-list";
import { PlanoAtribuicoesList } from "@/components/plano-atribuicoes/plano-atribuicoes-list";
import { TableSkeleton } from "@/components/skeletons/table-skeleton";
import { getAvaliacoesByPaciente } from "@/actions/exame-execucoes";
import { getEvolucoesByPaciente } from "@/actions/evolucoes";
import { getCobrancasByPaciente } from "@/actions/cobrancas";
import { listPlanoAtribuicoesByPaciente } from "@/actions/plano-atribuicoes";
import {
  getConsumoPlanoPaciente,
  listAgendamentosServicoPaciente,
} from "@/actions/agendamentos";
import { listAllServicos } from "@/actions/servicos";
import {
  getGradeRecorrenteContexto,
  materializarGradesPaciente,
} from "@/actions/grade-recorrente";
import { PacienteAgendamentosTab } from "@/components/pacientes/paciente-agendamentos-tab";
import { HistoricoClinicoDialog } from "@/components/pacientes/historico-clinico-dialog";
import { AgendamentoAssistidoDialog } from "@/components/pacientes/agendamento-assistido-dialog";
import { CompartilharAcessoDialog } from "@/components/pacientes/compartilhar-acesso-dialog";
import { PacienteImagensTab } from "@/components/pacientes/paciente-imagens-tab";
import { listarSeriesImagensPaciente } from "@/actions/exame-imagens";
import { iaAnaliseDisponivel } from "@/lib/ia-config";
import { listarAnexosPaciente } from "@/actions/paciente-anexos";
import { PacienteTabs } from "@/components/pacientes/paciente-tabs";
import { PacienteDocumentosTab } from "@/components/pacientes/paciente-documentos-tab";
import { AvisoSemAssinatura } from "@/components/documentos/aviso-sem-assinatura";
import { listarDocumentosPaciente } from "@/actions/documentos-paciente";
import { formatarDataSemHora } from "@/lib/format";
import { formatarIdade, idadeEmAnos } from "@/lib/idade";
import { anoMesBrasilia } from "@/lib/datas-brasilia";
import { listTreinosPaciente } from "@/actions/treinos-paciente";
import { TreinosPacienteList } from "@/components/treinos/treinos-paciente-list";
import { AtribuirTreinoButton } from "@/components/treinos/atribuir-treino-button";

async function TreinosListLoader({ pacienteId }: { pacienteId: string }) {
  const treinos = await listTreinosPaciente(pacienteId);
  return <TreinosPacienteList treinos={treinos} pacienteId={pacienteId} />;
}

async function AvaliacoesListLoader({ pacienteId }: { pacienteId: string }) {
  const avaliacoes = await getAvaliacoesByPaciente(pacienteId);
  return <AvaliacoesList pacienteId={pacienteId} avaliacoes={avaliacoes} />;
}

async function ImagensLoader({ pacienteId }: { pacienteId: string }) {
  const series = await listarSeriesImagensPaciente(pacienteId);
  return <PacienteImagensTab series={series} iaDisponivel={iaAnaliseDisponivel()} />;
}

async function DocumentosLoader({ pacienteId }: { pacienteId: string }) {
  const documentos = await listarDocumentosPaciente(pacienteId);
  return (
    <div className="flex flex-col gap-4">
      <AvisoSemAssinatura />
      <PacienteDocumentosTab pacienteId={pacienteId} documentos={documentos} />
    </div>
  );
}

async function EvolucoesListLoader({ pacienteId }: { pacienteId: string }) {
  const evolucoes = await getEvolucoesByPaciente(pacienteId);
  return <EvolucoesList pacienteId={pacienteId} evolucoes={evolucoes} />;
}

async function AgendamentosTabLoader({ pacienteId }: { pacienteId: string }) {
  const { ano, mes } = anoMesBrasilia();
  await materializarGradesPaciente(pacienteId);
  const [resumo, gradeContexto, agendamentosServico, servicos] = await Promise.all([
    getConsumoPlanoPaciente(pacienteId, ano, mes),
    getGradeRecorrenteContexto(pacienteId),
    listAgendamentosServicoPaciente(pacienteId, ano, mes),
    listAllServicos(),
  ]);
  return (
    <PacienteAgendamentosTab
      pacienteId={pacienteId}
      resumoInicial={resumo}
      anoInicial={ano}
      mesInicial={mes}
      gradeContexto={gradeContexto}
      agendamentosServicoInicial={agendamentosServico}
      servicos={servicos}
    />
  );
}

async function PlanosLoader({ pacienteId }: { pacienteId: string }) {
  const [atribuicoes, paciente] = await Promise.all([
    listPlanoAtribuicoesByPaciente(pacienteId),
    prisma.paciente.findUnique({
      where: { id: pacienteId },
      select: { nome: true, contato: true, cpf: true },
    }),
  ]);
  return (
    <PlanoAtribuicoesList
      atribuicoes={atribuicoes}
      pacienteId={pacienteId}
      pacienteContrato={paciente ?? undefined}
    />
  );
}

async function FinanceiroLoader({
  pacienteId,
  pacienteNome,
  pacienteContato,
  destacarCobrancaId,
}: {
  pacienteId: string;
  pacienteNome: string;
  pacienteContato: string | null;
  destacarCobrancaId?: string;
}) {
  const session = await auth();
  const [atribuicoes, cobrancas, profissional] = await Promise.all([
    listPlanoAtribuicoesByPaciente(pacienteId),
    getCobrancasByPaciente(pacienteId),
    session?.user?.id
      ? prisma.user.findUnique({
          where: { id: session.user.id },
          select: { cpfCnpj: true },
        })
      : null,
  ]);

  return (
    <PacienteCobrancasList
      pacienteId={pacienteId}
      pacienteNome={pacienteNome}
      pacienteContato={pacienteContato}
      cobrancas={cobrancas}
      atribuicoes={atribuicoes}
      cnpjPix={profissional?.cpfCnpj ?? null}
      destacarId={destacarCobrancaId}
    />
  );
}

export default async function PacienteDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ cobranca?: string | string[] }>;
}) {
  const { id } = await params;
  const { cobranca } = await searchParams;
  const destacarCobrancaId = typeof cobranca === "string" ? cobranca : undefined;

  const paciente = await prisma.paciente.findUnique({ where: { id } });

  if (!paciente) notFound();

  const anexos = await listarAnexosPaciente(id).catch(() => []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{paciente.nome}</h1>
          <p className="text-sm text-muted-foreground">
            {[
              formatarIdade(idadeEmAnos(paciente.dataNascimento)),
              paciente.dataNascimento ? formatarDataSemHora(paciente.dataNascimento) : null,
              paciente.cpf,
              paciente.contato,
              paciente.endereco,
            ]
              .filter(Boolean)
              .join(" · ") || "Sem dados de contato cadastrados"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CompartilharAcessoDialog pacienteId={id} />
          <HistoricoClinicoDialog paciente={paciente} anexos={anexos} />
          <Button asChild variant="outline">
            <Link href={`/pacientes/${id}/editar`}>
              <Pencil />
              Editar
            </Link>
          </Button>
        </div>
      </div>

      <PacienteTabs
        defaultValue="avaliacoes"
        tabs={[
          {
            value: "avaliacoes",
            label: "Avaliações",
            icon: <ClipboardList />,
            action: (
              <Button asChild size="sm">
                <Link href={`/pacientes/${id}/exames/novo`}>
                  <ClipboardPlus />
                  Nova avaliação
                </Link>
              </Button>
            ),
            content: (
              <Suspense fallback={<TableSkeleton />}>
                <AvaliacoesListLoader pacienteId={id} />
              </Suspense>
            ),
          },
          {
            value: "imagens",
            label: "Imagens",
            icon: <Images />,
            content: (
              <Suspense fallback={<TableSkeleton />}>
                <ImagensLoader pacienteId={id} />
              </Suspense>
            ),
          },
          {
            value: "evolucoes",
            label: "Evoluções",
            icon: <Stethoscope />,
            action: (
              <Button asChild size="sm">
                <Link href={`/pacientes/${id}/evolucoes/novo`}>
                  <NotebookPen />
                  Nova evolução
                </Link>
              </Button>
            ),
            content: (
              <Suspense fallback={<TableSkeleton />}>
                <EvolucoesListLoader pacienteId={id} />
              </Suspense>
            ),
          },
          {
            value: "documentos",
            label: "Documentos",
            icon: <FileText />,
            action: (
              <Button asChild size="sm">
                <Link href={`/pacientes/${id}/documentos/novo`}>
                  <FilePlus2 />
                  Novo documento
                </Link>
              </Button>
            ),
            content: (
              <Suspense fallback={<TableSkeleton />}>
                <DocumentosLoader pacienteId={id} />
              </Suspense>
            ),
          },
          {
            value: "treinos",
            label: "Treinos",
            icon: <Dumbbell />,
            action: <AtribuirTreinoButton pacienteId={id} />,
            content: (
              <Suspense fallback={<TableSkeleton />}>
                <TreinosListLoader pacienteId={id} />
              </Suspense>
            ),
          },
          {
            value: "planos",
            label: "Planos",
            icon: <Package />,
            action: (
              <Button asChild size="sm">
                <Link href={`/pacientes/${id}/planos/novo`}>
                  <Package />
                  Atribuir plano
                </Link>
              </Button>
            ),
            content: (
              <Suspense fallback={<TableSkeleton />}>
                <PlanosLoader pacienteId={id} />
              </Suspense>
            ),
          },
          {
            value: "agendamentos",
            label: "Agendamentos",
            icon: <Calendar />,
            action: <AgendamentoAssistidoDialog pacienteId={id} />,
            content: (
              <Suspense fallback={<TableSkeleton />}>
                <AgendamentosTabLoader pacienteId={id} />
              </Suspense>
            ),
          },
          {
            value: "financeiro",
            label: "Financeiro",
            icon: <Wallet />,
            action: (
              <Button asChild size="sm" variant="outline">
                <Link href={`/pacientes/${id}/cobrancas/novo`}>
                  <Receipt />
                  Cobrança avulsa
                </Link>
              </Button>
            ),
            content: (
              <Suspense fallback={<TableSkeleton />}>
                <FinanceiroLoader
                  pacienteId={id}
                  pacienteNome={paciente.nome}
                  pacienteContato={paciente.contato}
                  destacarCobrancaId={destacarCobrancaId}
                />
              </Suspense>
            ),
          },
        ]}
      />
    </div>
  );
}
