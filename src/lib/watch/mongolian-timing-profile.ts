const profiles: Record<string, { fingerprint: string; delay: number }> = {
  'spider-man-brand-new-day': {
    fingerprint: '1acded9132625cf2fe2e9facb8065154c0e1e6d10a847794c310a8f279d84f58',
    delay: 62,
  },
};
export function mongolianTimingProfile(slug: string) {
  return Object.hasOwn(profiles, slug) ? profiles[slug] : undefined;
}
