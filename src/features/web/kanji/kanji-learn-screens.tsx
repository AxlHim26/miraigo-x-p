import { useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';

import { getStage } from '@/features/web/kanji/kanji-learning';
import { NotFoundStage } from '@/features/web/kanji/kanji-learn-ui';
import KanjiLessonView from '@/features/web/kanji/kanji-lesson-view';
import KanjiQuizView from '@/features/web/kanji/kanji-quiz-view';
import KanjiResultView from '@/features/web/kanji/kanji-result-view';
import KanjiStageView from '@/features/web/kanji/kanji-stage-view';

type Params = {
  level?: string;
  stage?: string;
  lesson?: string;
  correct?: string;
  total?: string;
  time?: string;
  wrong?: string;
};

function useStageParams() {
  const params = useLocalSearchParams<Params>();
  const stage = getStage(params.level, params.stage);
  const lesson = stage?.lessons.find((item) => item.index === Number(params.lesson));
  return { params, stage, lesson };
}

export function KanjiStageScreen() {
  const { stage } = useStageParams();
  if (!stage) return <NotFoundStage />;
  return (
    <>
      <Head><title>{`Hán tự ${stage.level.level} | Chặng ${stage.stage}`}</title></Head>
      <KanjiStageView stage={stage} />
    </>
  );
}

export function KanjiLessonScreen() {
  const { stage, lesson } = useStageParams();
  if (!stage || !lesson) return <NotFoundStage />;
  return (
    <>
      <Head><title>{`Hán tự ${stage.level.level} | Chặng ${stage.stage} · Bài ${lesson.index}`}</title></Head>
      <KanjiLessonView stage={stage} lesson={lesson} />
    </>
  );
}

export function KanjiQuizScreen() {
  const { params, stage, lesson } = useStageParams();
  if (!stage || (params.lesson && !lesson)) return <NotFoundStage />;
  const key = `${stage.level.id}-${stage.stage}-${lesson?.index ?? 'all'}`;
  return (
    <>
      <Head><title>{`Luyện tập | Chặng ${stage.stage}`}</title></Head>
      <KanjiQuizView key={key} stage={stage} {...(lesson ? { lesson } : {})} />
    </>
  );
}

export function KanjiResultScreen() {
  const { params, stage, lesson } = useStageParams();
  if (!stage) return <NotFoundStage />;
  const total = Math.max(0, Number(params.total) || 0);
  const correct = Math.min(total, Math.max(0, Number(params.correct) || 0));
  return (
    <>
      <Head><title>{`Kết quả | Chặng ${stage.stage}`}</title></Head>
      <KanjiResultView
        stage={stage}
        {...(lesson ? { lesson } : {})}
        correct={correct}
        total={total}
        seconds={Math.max(0, Number(params.time) || 0)}
        wrong={Array.from(params.wrong ?? '')}
      />
    </>
  );
}
