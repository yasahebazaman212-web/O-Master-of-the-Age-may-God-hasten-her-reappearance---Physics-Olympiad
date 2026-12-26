import { DomainCurriculumView } from "@/components/curriculum/DomainCurriculumView";

export default async function LearnDomainPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const meta: Record<string, { title: string; subtitle: string }> = {
    mechanics: {
      title: "آموزش مکانیک کلاسیک",
      subtitle: "از کمیت‌ها، یکاها و بردارها تا قوانین نیوتن، سطح شیب‌دار، کار و انرژی، برخوردها، دوران، گرانش و نوسان.",
    },
    em: {
      title: "آموزش الکتریسیته و مغناطیس",
      subtitle: "بار الکتریکی، قانون کولن، گاوس، خازن، مدارهای کیرشهف، میدان مغناطیسی و القای الکترومغناطیسی.",
    },
    other: {
      title: "سایر مباحث فیزیک المپیادی",
      subtitle: "گرما و ترمودینامیک، امواج و صوت، نور و اپتیک هندسی و موجی و مبانی فیزیک نوین.",
    },
    math: {
      title: "آکادمی ریاضیات فیزیک",
      subtitle: "۱۰ فصل کامل ریاضیات موردنیاز فیزیک و المپیاد.",
    },
  };
  const current = meta[domain] ?? meta.mechanics;
  return (
    <DomainCurriculumView
      domainFilter={meta[domain] ? domain : undefined}
      pageTitle={current.title}
      pageSubtitle={current.subtitle}
    />
  );
}
