'use client';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { teachingLesson, type WordLesson } from '@/lib/learning/teaching';
import { wordForm } from '@/lib/learning/word-form';

const responseSchema = z
  .object({
    word: z.string(),
    meaning: z.string().max(1000),
    tip: z.string(),
    example: z.string(),
    translation: z.string(),
    contextual: z.boolean(),
    source: z.enum(['authored', 'mymemory', 'wordnet']),
    baseWord: z.string().max(80).optional(),
    definition: z.string().max(2000).optional(),
  })
  .refine((lesson) => !!lesson.meaning || (lesson.source === 'wordnet' && !!lesson.definition));
export function useWordLesson(word: string, context: string, offset?: number) {
  const local = teachingLesson(word, context, offset);
  const [remote, setRemote] = useState<{
    word: string;
    lesson: WordLesson | null;
    error: string;
  } | null>(null);
  const [retry, setRetry] = useState(0);
  const form = wordForm(word, context, offset);
  const key = `${word}:${form}`;
  useEffect(() => {
    if (teachingLesson(word, context, offset)) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const query = new URLSearchParams({ word });
        if (form) query.set('form', form);
        const response = await fetch(`/api/learning/word?${query}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          if (!controller.signal.aborted)
            setRemote({
              word: key,
              lesson: null,
              error:
                response.status === 401
                  ? 'Нэвтэрч ороод энэ үгийн тайлбарыг үзээрэй.'
                  : response.status === 429
                    ? 'Олон үг дараалан нээлээ. Түр хүлээгээд дахин хайгаарай.'
                    : 'Энэ үгийн утгыг одоо татаж чадсангүй. Дахин хайж болно.',
            });
          return;
        }
        const lesson = responseSchema.parse(await response.json());
        if (lesson.word !== word) throw new Error('Тайлбар таарсангүй.');
        if (!controller.signal.aborted) setRemote({ word: key, lesson, error: '' });
      } catch {
        if (!controller.signal.aborted)
          setRemote({
            word: key,
            lesson: null,
            error: 'Тайлбарыг нээж чадсангүй. Дахин оролдоно уу.',
          });
      }
    })();
    return () => controller.abort();
  }, [word, context, offset, retry, form, key]);
  return {
    lesson: local ?? (remote?.word === key ? remote.lesson : null),
    loading: !local && remote?.word !== key,
    error: !local && remote?.word === key ? remote.error : '',
    retry: () => {
      setRemote(null);
      setRetry((value) => value + 1);
    },
  };
}
