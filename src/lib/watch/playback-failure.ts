export type PlaybackFailure = 'denied' | 'missing' | 'timeout' | 'unavailable';

export function playbackFailure(status?: number): PlaybackFailure {
  if (status === 401 || status === 403) return 'denied';
  if (status === 404 || status === 410) return 'missing';
  return 'unavailable';
}

export function playbackFailureMessage(failure: PlaybackFailure): string {
  switch (failure) {
    case 'denied':
      return 'Видео эх үүсвэр хандалтыг хаасан байна. Өөр тоглуулагч сонгоорой.';
    case 'missing':
      return 'Видео эх үүсвэр олдсонгүй. Өөр тоглуулагч сонгоорой.';
    case 'timeout':
      return 'Видео нээгдэх хугацаа хэтэрлээ. Дахин оролдох эсвэл өөр тоглуулагч сонгоорой.';
    default:
      return 'Видео ачаалсангүй. Дахин оролдох эсвэл өөр тоглуулагч сонгоорой.';
  }
}
