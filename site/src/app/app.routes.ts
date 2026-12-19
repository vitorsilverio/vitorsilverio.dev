import { Routes, UrlSegment, type UrlMatchResult } from '@angular/router';
import { tagPorSlug } from './data/tags';
import { cursos } from './data/cursos';

const postLoaders = {
  'boas-vindas': () =>
    import('./pages/article-detail/posts/boas-vindas').then((m) => m.ArticleBoasVindas),
  'angular-signals-na-pratica': () =>
    import('./pages/article-detail/posts/angular-signals-na-pratica').then(
      (m) => m.ArticleSignals,
    ),
  'hello-armbox': () =>
    import('./pages/article-detail/posts/hello-armbox').then(
      (m) => m.ArticleHelloArmbox,
    ),
  'ambiente-arm': () =>
    import('./pages/article-detail/posts/ambiente-arm').then(
      (m) => m.ArticleAmbienteArm,
    ),
  'fundamentos-arm': () =>
    import('./pages/article-detail/posts/fundamentos-arm').then((m) => m.ArticleFundamentosArm),
  'carga-e-armazenamento-arm': () =>
    import('./pages/article-detail/posts/carga-e-armazenamento-arm').then((m) => m.ArticleCargaEArmazenamentoArm),
  'gdb-no-armbox': () =>
    import('./pages/article-detail/posts/gdb-no-armbox').then((m) => m.ArticleGdbNoArmbox),
  'decodificando-instrucoes-arm-objdump': () =>
    import('./pages/article-detail/posts/decodificando-instrucoes-arm-objdump').then((m) => m.ArticleDecodificandoInstrucoesArmObjdump),
  'sub-rotinas-arm-bl-bx-pilha': () =>
    import('./pages/article-detail/posts/sub-rotinas-arm-bl-bx-pilha').then((m) => m.ArticleSubRotinasArmBlBxPilha),
  'flags-e-desvios-condicionais': () =>
    import('./pages/article-detail/posts/flags-e-desvios-condicionais').then((m) => m.ArticleFlagsEDesviosCondicionais),
  'thumb-e-thumb-2': () =>
    import('./pages/article-detail/posts/thumb-e-thumb-2').then((m) => m.ArticleThumbEThumb2),
  'instrucoes-condicionais-thumb': () =>
    import('./pages/article-detail/posts/instrucoes-condicionais-thumb').then((m) => m.ArticleInstrucoesCondicionaisThumb),
  'manipulacao-bits-thumb': () =>
    import('./pages/article-detail/posts/manipulacao-bits-thumb').then((m) => m.ArticleManipulacaoBitsThumb),
  'semihosting': () =>
    import('./pages/article-detail/posts/semihosting').then((m) => m.ArticleSemihosting),
  'por-que-emular-arm': () =>
    import('./pages/article-detail/posts/por-que-emular-arm').then((m) => m.ArticlePorQueEmularArm),
  'convencoes-assembly-arm': () =>
    import('./pages/article-detail/posts/convencoes-assembly-arm').then((m) => m.ArticleConvencoesAssemblyArm),
  'registradores-e-cpsr-arm': () =>
    import('./pages/article-detail/posts/registradores-e-cpsr-arm').then((m) => m.ArticleRegistradoresECpsrArm),
  'anatomia-instrucao-arm': () =>
    import('./pages/article-detail/posts/anatomia-instrucao-arm').then((m) => m.ArticleAnatomiaInstrucaoArm),
  'fetch-decode-execute-armcore': () =>
    import('./pages/article-detail/posts/fetch-decode-execute-armcore').then((m) => m.ArticleFetchDecodeExecuteArmcore),
  'do-c-ao-binario-arm': () =>
    import('./pages/article-detail/posts/do-c-ao-binario-arm').then((m) => m.ArticleDoCAoBinarioArm),
  'decodificando-thumb-a-mao': () =>
    import('./pages/article-detail/posts/decodificando-thumb-a-mao').then((m) => m.ArticleDecodificandoThumbAMao),
  'decoder-do-arm-jitter': () =>
    import('./pages/article-detail/posts/decoder-do-arm-jitter').then((m) => m.ArticleDecoderDoArmJitter),
  'primeiro-programa-assembly-arm': () =>
    import('./pages/article-detail/posts/primeiro-programa-assembly-arm').then((m) => m.ArticlePrimeiroProgramaAssemblyArm),
  'montar-e-ligar-arm': () =>
    import('./pages/article-detail/posts/montar-e-ligar-arm').then((m) => m.ArticleMontarELigarArm),
  'arm-jitter-api-java': () =>
    import('./pages/article-detail/posts/arm-jitter-api-java').then((m) => m.ArticleArmJitterApiJava),
  'ghidra-llm-binario-arm': () =>
    import('./pages/article-detail/posts/ghidra-llm-binario-arm').then((m) => m.ArticleGhidraLlmBinarioArm),
  'php2shell-anatomia-rce-php': () =>
    import('./pages/article-detail/posts/php2shell-anatomia-rce-php').then((m) => m.ArticlePhp2shellAnatomiaRcePhp),
  'emudhra-chaves-de-ca-um-byte': () =>
    import('./pages/article-detail/posts/emudhra-chaves-de-ca-um-byte').then((m) => m.ArticleEmudhraChavesDeCaUmByte),
  'dentro-do-emulador-o-core': () =>
    import('./pages/article-detail/posts/dentro-do-emulador-o-core').then((m) => m.ArticleDentroDoEmuladorOCore),
  'llms-exploits-emuladores-recomps': () =>
    import('./pages/article-detail/posts/llms-exploits-emuladores-recomps').then((m) => m.ArticleLlmsExploitsEmuladoresRecomps),
  'llms-sala-limpa-artcraft': () =>
    import('./pages/article-detail/posts/llms-sala-limpa-artcraft').then((m) => m.ArticleLlmsSalaLimpaArtcraft),
  'node2shell-brotli-node-python': () =>
    import('./pages/article-detail/posts/node2shell-brotli-node-python').then((m) => m.ArticleNode2shellBrotliNodePython),
  'python-jit-removido-pep-836': () =>
    import('./pages/article-detail/posts/python-jit-removido-pep-836').then((m) => m.ArticlePythonJitRemovidoPep836),
  'fuzzer-ou-llm-fuzzilli-bigsleep-v8': () =>
    import('./pages/article-detail/posts/fuzzer-ou-llm-fuzzilli-bigsleep-v8').then((m) => m.ArticleFuzzerOuLlmFuzzilliBigsleepV8),
  'revogacao-ocsp-crl-fora-do-ar': () =>
    import('./pages/article-detail/posts/revogacao-ocsp-crl-fora-do-ar').then((m) => m.ArticleRevogacaoOcspCrlForaDoAr),
  'memoria-e-mmio-no-emulador': () =>
    import('./pages/article-detail/posts/memoria-e-mmio-no-emulador').then((m) => m.ArticleMemoriaEMmioNoEmulador),
  'assinatura-pdf-pades-icp-brasil': () =>
    import('./pages/article-detail/posts/assinatura-pdf-pades-icp-brasil').then((m) => m.ArticleAssinaturaPdfPadesIcpBrasil),
  'qwenputer-cpu-risc-v-nos-pesos': () =>
    import('./pages/article-detail/posts/qwenputer-cpu-risc-v-nos-pesos').then((m) => m.ArticleQwenputerCpuRiscVNosPesos),
  'pdfsift-markdown-para-agentes-vibe-coding': () =>
    import('./pages/article-detail/posts/pdfsift-markdown-para-agentes-vibe-coding').then((m) => m.ArticlePdfsiftMarkdownParaAgentesVibeCoding),
  'o-que-e-norma-juridica': () =>
    import('./pages/article-detail/posts/o-que-e-norma-juridica').then((m) => m.ArticleOQueENormaJuridica),
} as const;

/** Casa /tags/<slug> só para tags que existem; qualquer outro slug cai no 404. */
export function tagMatcher(segments: UrlSegment[]): UrlMatchResult | null {
  if (segments.length !== 2 || segments[0].path !== 'tags') return null;
  const slug = segments[1].path;
  return tagPorSlug(slug) ? { consumed: segments, posParams: { slug: new UrlSegment(slug, {}) } } : null;
}

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
    title: 'Início · Vítor Silvério',
  },
  {
    path: 'projetos',
    loadComponent: () =>
      import('./pages/projects/projects').then((m) => m.Projects),
    title: 'Projetos · Vítor Silvério',
  },
  {
    path: 'curriculo',
    loadComponent: () => import('./pages/resume/resume').then((m) => m.Resume),
    title: 'Currículo · Vítor Silvério',
  },
  {
    path: 'privacidade',
    loadComponent: () => import('./pages/privacy/privacy').then((m) => m.Privacy),
    title: 'Política de privacidade · Vítor Silvério',
  },
  {
    path: 'cursos',
    loadComponent: () => import('./pages/courses/courses').then((m) => m.Courses),
    title: 'Cursos · Vítor Silvério',
  },
  // Uma rota por curso, no path do próprio curso (o ARM continua em /curso-arm).
  ...cursos.map((c) => ({
    path: c.path.slice(1),
    loadComponent: () => import('./pages/course/course').then((m) => m.Course),
    data: { curso: c.slug },
    title: `${c.tituloCurto} · Vítor Silvério`,
  })),
  {
    path: 'artigos',
    loadComponent: () =>
      import('./pages/article-detail/article-detail').then(
        (m) => m.ArticleDetail,
      ),
    title: 'Artigos · Vítor Silvério',
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/articles/articles').then((m) => m.Articles),
      },
      ...Object.entries(postLoaders).map(([slug, loader]) => ({
        path: slug,
        loadComponent: loader,
        data: { slug },
      })),
    ],
  },
  {
    path: 'tags',
    loadComponent: () => import('./pages/tag/tag-index').then((m) => m.TagIndex),
    title: 'Tags · Vítor Silvério',
  },
  {
    matcher: tagMatcher,
    loadComponent: () => import('./pages/tag/tag').then((m) => m.TagPage),
  },
  {
    path: '**',
    loadComponent: () =>
      import('./pages/not-found/not-found').then((m) => m.NotFound),
    title: 'Página não encontrada · Vítor Silvério',
  },
];
