# Playback and subtitle validation — 2026-12-08

Үзэх хуудсанд CineSrc үндсэн, Binge нөөц гэсэн хоёр плеер байна. CineSrc-ийн
баримтжуулсан удирдлага, бодит цагийн мэдээллээр сайтын сонгосон MN/EN хадмалыг
видео дээр давхар харуулна. Сайтын «Бүтэн дэлгэц» товч хадмалыг хамт томруулна.
Гар утасны бүтэн дэлгэцийн API байхгүй үед дэлгэц дүүргэж харуулах горимтой.
Нөөц плеер сонгосон VTT файлыг өөрийн CC цэсээр ашиглана. Хадмалын хэл солиход
үндсэн плеерийн видео дахин ачаалахгүй. Киноны цагийг таамаглаж гүйлгэхгүй.
Алдаа эсвэл 45 секундэд медиа цаг ирэхгүй бол үндсэн плеерээс нөөц рүү нэг удаа
шилжинэ. Нөөцөөс дахин автоматаар тойрч шилжихгүй; хэрэглэгч сонгож болно.
Нэвтрэлт, VIP, өгөгдлийн сан, хадгалсан сургалтын ахицын логик хэвээр.

Хэсэгчилсэн эх хадмал дахь шалгасан богино өгүүлбэрүүдийг үнэгүй локал жагсаалтаар
нөхнө. Эх VTT файлуудыг дарж бичихгүй; cue-ийн дугаар, цаг, байгаа монгол мөрийг
хадгална. Тайлан: [caption-completions.json](audit/caption-completions.json).
Бусад хэлний бүх мөрийг англи гэж үзэхгүй. Туршсан M2M100 загварын MN үр дүн
чанарын шалгалтад тэнцээгүй тул түүний орчуулгыг хэрэглээгүй. Нөхөгдөөгүй мөр,
эх файлгүй кино/анги үлдсэн; бүх каталогийг бүрэн монгол хадмалтай гэж батлаагүй.

Доорх нь өмнөх хувилбаруудын шалгалтын хамрах хүрээ, түүхэн нотолгоо юм.
Өмнө нь байсан HLS плеерийн UI сонголтыг хассан; локал HTML5 сургалтын adapter
болон хамгаалалтын тестүүд үлдсэн.

The learning panel explicitly distinguishes a connected movie clock from manual
sentence browsing. HTML5 playback uses actual media metadata and time events.
CineSrc synchronization requires valid messages from its bound frame and origin.
Binge uses its documented origin/window-bound `bingeapi_player` event protocol
for duration, clock, confirmed seeks and replay. No undocumented getter or CC
timing command is sent. A shared observer starts with the movie player, so enabling
learning mid-film can reuse its already observed duration/time without reloading.
This state is kept only for the exact iframe in memory. Binge TV embeds keep episode selection in the site's
episode selector (`episodes=0`, `next=0`, `autonext=0`) so the embedded player cannot
silently change episodes while retaining the previous episode's EN/MN tracks.
Server changes, errors, document reloads and caption URL changes invalidate the
previous learning clock. Undocumented commands are not used to retime a third-party
player's internal CC tracks.
API reference: https://bingeapi.com/docs/ (checked 2026-12-01).
The Mongolian CC hint is shown only when a Mongolian caption URL was selected;
a title with no such file is not advertised as having working Mongolian CC.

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

## Catalog and live provider check — 2026-12-01

The effective catalog contains 801 films and 914 TV series. Of the films, 112 have
no default Mongolian cue file. The other 689 have some Mongolian cues, including
470 with detected or declared partial translations. These are local asset counts,
not proof of matching audio or accurate translation. `npm run audit:site` refreshes
the complete per-title inventory and CSV in `docs/audit/`.

An authenticated administrator browser checked Brand New Day and Inception on
all five iframe providers. None produced a playable video with duration/audio
metadata in this environment. Results included blocked embeds, a Cloudflare
challenge and a cross-origin script error inside SuperEmbed. The application's
watch grant was intercepted only inside the QA browser after real server-side
admin authentication, to avoid recording watch activity or awarding XP. Subtitle
responses and provider pages were real. No CAPTCHA, access denial or DRM control
was bypassed. This sample does not certify the rest of the catalog.

The Whiplash 1961 TV alias incorrectly pointed to the Whiplash 2014 film subtitle
file (different catalog media types and TMDB IDs). That alias is removed; the film,
series, routes and original film subtitle file remain. The inventory also reports
cross-identity subtitle aliases so this mistake is visible in future audits.

Full audio certification remains unavailable without playable, authorized media
for each title/episode and matching EN/MN captions. Neither a provider's supported
API nor a passing protocol fixture proves that its actual movie audio was checked.

The 2026-12-02 production dependency check also identified GHSA-37g9-w4hg-h9qr
in the database client's transitive `ws` dependency. The lockfile updates that
dependency from 8.21.3 to the patched 8.23.1 release, within the existing supported
version range. No database credentials or storage settings change.
Advisory: https://github.com/advisories/GHSA-37g9-w4hg-h9qr.
