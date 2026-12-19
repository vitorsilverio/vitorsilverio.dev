import { posicaoNaTrilha, resumoDaTrilha } from './trilha';
import type { CourseModule, Curso } from '../../data/course';

const modulos: readonly CourseModule[] = [
  {
    code: 'M0',
    name: 'Introdução',
    summary: '',
    lessons: [
      { code: 'M0.1', title: 'A', slug: 'a', status: 'published', blurb: '' },
      { code: 'M0.2', title: 'B', slug: 'b', status: 'published', blurb: '' },
    ],
  },
  {
    code: 'M1',
    name: 'Fundamentos',
    summary: '',
    lessons: [
      { code: 'M1.1', title: 'C', slug: 'c', status: 'published', blurb: '' },
      { code: 'M1.2', title: 'D', slug: 'd', status: 'planned', blurb: '' },
    ],
  },
];

const curso = (slug: string, mods: readonly CourseModule[]): Curso => ({
  slug,
  path: `/curso-${slug}`,
  titulo: slug,
  tituloCurto: slug,
  resumo: '',
  introHtml: '',
  seoDescricao: '',
  jsonLdDescricao: '',
  sobre: [],
  modulos: mods,
});

const outro = curso('outro', [
  {
    code: 'M0',
    name: 'Outro curso',
    summary: '',
    lessons: [
      { code: 'M0.1', title: 'X', slug: 'x', status: 'published', blurb: '' },
      { code: 'M0.2', title: 'Y', slug: 'y', status: 'planned', blurb: '' },
    ],
  },
]);

const cursos = [curso('arm', modulos), outro];

describe('trilha', () => {
  it('numera a lição na ordem da trilha e informa o módulo', () => {
    const p = posicaoNaTrilha('c', cursos);
    expect(p?.numero).toBe(3);
    expect(p?.total).toBe(4);
    expect(p?.modulo.code).toBe('M1');
  });

  it('aponta a próxima lição, mesmo em outro módulo', () => {
    const p = posicaoNaTrilha('b', cursos);
    expect(p?.proxima?.slug).toBe('c');
    expect(p?.moduloProxima?.code).toBe('M1');
  });

  it('a próxima pode ainda estar planejada', () => {
    expect(posicaoNaTrilha('c', cursos)?.proxima?.status).toBe('planned');
  });

  it('é indefinida para artigo fora da trilha ou lição não publicada', () => {
    expect(posicaoNaTrilha('boas-vindas', cursos)).toBeUndefined();
    expect(posicaoNaTrilha('d', cursos)).toBeUndefined();
    expect(posicaoNaTrilha(undefined, cursos)).toBeUndefined();
  });

  it('resume publicadas e total', () => {
    const r = resumoDaTrilha(cursos[0]);
    expect(r.publicadas).toBe(3);
    expect(r.total).toBe(4);
    expect(r.primeira?.slug).toBe('a');
  });

  it('acha a lição no curso certo e numera dentro dele', () => {
    const p = posicaoNaTrilha('x', cursos);
    expect(p?.curso.slug).toBe('outro');
    expect(p?.numero).toBe(1);
    expect(p?.total).toBe(2);
    expect(p?.proxima?.slug).toBe('y');
    expect(posicaoNaTrilha('c', cursos)?.curso.slug).toBe('arm');
  });

  it('resume cada curso separadamente', () => {
    expect(resumoDaTrilha(outro)).toMatchObject({ publicadas: 1, total: 2 });
  });
});
