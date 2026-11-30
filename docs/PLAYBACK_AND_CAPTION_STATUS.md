# Playback and subtitle validation — 2026-11-30

The watch page retains all six player choices, login/VIP checks, existing captions
and saved learning data. HLS denial/missing-source responses stop the failed media,
discard its learning clock, and advance once through the existing candidate list.
Initial API and media startup waits have deadlines. The viewer can retry or use
“Өөр плеер”, including wrapping from the last player to the first. Native media
errors and source replacement cancel sentence loops and invalidate old time.

The learning panel explicitly distinguishes a connected movie clock from manual
sentence browsing. HTML5 playback uses actual media metadata and time events.
CineSrc synchronization requires valid messages from its bound frame and origin.
Other existing iframe selections do not expose a verified clock to this app;
their internal CC tracks cannot be retimed through the parent page.

Runtime evidence from authenticated checks on 2026-11-30: the current legacy HLS
resolver returned candidate URLs, but browser requests received HTTP 403 from the
upstream media host for both Spider-Man: Brand New Day and Inception. No movie
audio or playable film timeline was available to verify. A loaded VTT track or a
200 response from the source resolver is not evidence that the film plays.

The earlier asset audit checked 690 subtitle files and preserved 597,360 Mongolian
cue texts and durations through retiming. It did not establish provenance, film
identity, matching editions, translation accuracy or synchronization to movie audio.
Movie timing is now issued by the server; learner timing controls and old browser
offsets are not used. The current Brand New Day Mongolian cue fingerprint receives
the user's reported +62-second delay. English timing is unchanged. A changed or
already-corrected file cannot receive that correction again. Other titles do not
inherit this delay. This report is not an audio verification of the whole catalog.
Custom caption URLs always carry the provider-required .vtt extension, including
zero-offset tracks; Brand New Day uses a new revision URL to avoid an old cached file.

Browser recovery tests exercise the real HTML5/HLS libraries with original local
media and controlled failure responses. These are protocol and regression evidence,
not certification of third-party films. Real-film completion still requires a
working, authorized media source and matching, authorized EN/MN captions. Existing
proxies, credentials, DRM/access controls, cloud databases and payment settings are
not modified to work around the upstream denial.
