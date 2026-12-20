// Mongolian display labels for catalog values that stay English in the data
// (filters and URLs keep the English value; only the label is translated).
const GENRES: Record<string, string> = {
  all: 'Бүгд',
  action: 'Тулаант',
  adventure: 'Адал явдалт',
  'sci-fi': 'Шинжлэх ухааны уран зөгнөлт',
  'science fiction': 'Шинжлэх ухааны уран зөгнөлт',
  comedy: 'Инээдмийн',
  family: 'Гэр бүлийн',
  fantasy: 'Уран зөгнөлт',
  horror: 'Аймшгийн',
  thriller: 'Триллер',
  drama: 'Драм',
  crime: 'Гэмт хэргийн',
  romance: 'Романтик',
  mystery: 'Нууцлаг',
  biography: 'Намтарчилсан',
  history: 'Түүхэн',
  historical: 'Түүхэн',
  animation: 'Хүүхэлдэйн',
  music: 'Хөгжмийн',
  musical: 'Мюзикл',
  sport: 'Спорт',
  sports: 'Спорт',
  medical: 'Эмнэлгийн',
  'dark comedy': 'Хар инээдэм',
  friendship: 'Нөхөрлөл',
  legal: 'Хуулийн',
  espionage: 'Тагнуулын',
  psychological: 'Сэтгэл зүйн',
  satire: 'Ёгтлол',
  melodrama: 'Мелодрам',
  political: 'Улс төрийн',
  youth: 'Залуучуудын',
  food: 'Хоолны',
  supernatural: 'Ер бусын',
  war: 'Дайны',
  tech: 'Технологийн',
  'coming-of-age': 'Өсвөр насны',
  zombie: 'Зомби',
  sageuk: 'Сагык (түүхэн)',
  corporate: 'Компанийн',
  workplace: 'Ажлын байрны',
  documentary: 'Баримтат',
  western: 'Вестерн',
  kids: 'Хүүхдийн',
  'tv movie': 'ТВ кино',
  'action & adventure': 'Тулаант',
  'sci-fi & fantasy': 'Шинжлэх ухааны уран зөгнөлт',
  'science-fiction': 'Шинжлэх ухааны уран зөгнөлт',
  'war & politics': 'Дайны',
  reality: 'Реалити шоу',
  soap: 'Олон ангит драм',
  talk: 'Ток шоу',
  travel: 'Аялал',
  anime: 'Аниме',
  bl: 'BL драм',
};

export function genreLabel(genre: string): string {
  return GENRES[genre.trim().toLowerCase()] ?? genre;
}

export function genreList(genres: string[] | undefined, count = 3): string {
  return (genres || []).slice(0, count).map(genreLabel).join(', ');
}

const LANGUAGES: Record<string, string> = {
  english: 'Англи хэлтэй',
  korean: 'Солонгос',
  spanish: 'Испани хэлтэй',
  japanese: 'Япон',
  italian: 'Итали',
  chinese: 'Хятад',
  french: 'Франц',
  hindi: 'Энэтхэг',
  russian: 'Орос',
  indonesian: 'Индонез',
  danish: 'Дани',
  norwegian: 'Норвеги',
  finnish: 'Финланд',
  portuguese: 'Португал',
  german: 'Герман',
  turkish: 'Турк',
  thai: 'Тайланд',
};

/** Catalog language as a Mongolian origin label ("Солонгос", "Англи хэлтэй"). */
export function languageLabel(language: string): string {
  return LANGUAGES[language.trim().toLowerCase()] ?? language;
}
